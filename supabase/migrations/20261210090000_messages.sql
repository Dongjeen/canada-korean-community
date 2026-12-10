-- =====================================================================
-- 쪽지 (당근처럼 글에서 시작하는 1:1 대화)
--  - 대화는 글을 보고 "쪽지 보내기"를 눌러야만 시작 (아무에게나 보낼 수 없음 → 스팸 줄이기)
--  - 대화와 쪽지는 두 사람만 볼 수 있음 (RLS)
--  - 쓰기는 테이블에 직접 못 하고, 아래 함수(RPC)로만 함: 차단·횟수 제한·길이 검사를 DB가 지킴
--  - 신고된 쪽지만 관리자가 볼 수 있음
-- 에러 코드 (앱·웹은 메시지가 아니라 코드로 구분):
--   MS001 차단 관계  MS002 너무 자주 보냄  MS003 내 글  MS004 없음·권한 없음  MS005 상대가 나간 대화
-- =====================================================================

-- ---------- 1. conversations : 대화방 ----------
create table public.conversations (
  id              bigint generated always as identity primary key,
  post_id         bigint references public.posts(id) on delete set null,
  post_title      text not null,                    -- 글이 지워져도 무슨 글 대화였는지 보이게 복사해 둠
  starter_id      uuid not null references public.profiles(id) on delete cascade,  -- 쪽지를 먼저 보낸 사람
  owner_id        uuid not null references public.profiles(id) on delete cascade,  -- 글쓴이
  last_message_at timestamptz not null default now(),
  last_sender_id  uuid references public.profiles(id) on delete set null,
  last_body       text not null default '',          -- 목록에 보여 줄 마지막 쪽지 앞부분
  starter_read_at timestamptz,
  owner_read_at   timestamptz,
  starter_left_at timestamptz,                       -- 나가기 하면 목록에서 사라지고 더 못 보냄
  owner_left_at   timestamptz,
  created_at      timestamptz not null default now(),
  check (starter_id <> owner_id),
  unique (post_id, starter_id)                       -- 같은 글로는 대화방 하나
);

create index conversations_starter_idx on public.conversations (starter_id, last_message_at desc);
create index conversations_owner_idx on public.conversations (owner_id, last_message_at desc);
create index conversations_starter_created_idx on public.conversations (starter_id, created_at);

alter table public.conversations enable row level security;

create policy "conversations: 대화한 두 사람만 조회"
  on public.conversations for select to authenticated
  using ((select auth.uid()) in (starter_id, owner_id));

revoke insert, update, delete on public.conversations from anon, authenticated;


-- ---------- 2. messages : 쪽지 ----------
create table public.messages (
  id              bigint generated always as identity primary key,
  conversation_id bigint not null references public.conversations(id) on delete cascade,
  sender_id       uuid not null references public.profiles(id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 1000),
  is_hidden       boolean not null default false,    -- 신고 처리로 관리자가 숨긴 쪽지
  created_at      timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id, id);
create index messages_sender_created_idx on public.messages (sender_id, created_at);

alter table public.messages enable row level security;

create policy "messages: 두 사람과 신고 처리 관리자만 조회"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and (select auth.uid()) in (c.starter_id, c.owner_id)
    )
    or (
      public.is_admin()
      and exists (select 1 from public.reports r where r.target_type = 'message' and r.target_id = messages.id)
    )
  );

revoke insert, update, delete on public.messages from anon, authenticated;


-- ---------- 3. 함수 (RPC) ----------

-- 두 사람 사이에 차단이 있는지 (어느 쪽이든)
create function public.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;
revoke execute on function public.is_blocked_between(uuid, uuid) from public, anon, authenticated;

-- 글에서 "쪽지 보내기": 이미 대화방이 있으면 그 번호, 없으면 새로 만듦
create function public.start_conversation(p_post_id bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_author uuid;
  v_title text;
  v_id bigint;
begin
  if me is null then
    raise exception 'login required' using errcode = 'MS004';
  end if;

  select author_id, title into v_author, v_title
  from public.posts where id = p_post_id and not is_hidden;
  if v_author is null then
    raise exception 'post not found' using errcode = 'MS004';
  end if;
  if v_author = me then
    raise exception 'own post' using errcode = 'MS003';
  end if;
  if public.is_blocked_between(me, v_author) then
    raise exception 'blocked' using errcode = 'MS001';
  end if;

  select id into v_id from public.conversations where post_id = p_post_id and starter_id = me;
  if v_id is not null then
    update public.conversations set starter_left_at = null where id = v_id;
    return v_id;
  end if;

  -- 새 대화는 1시간에 20개까지
  if (select count(*) from public.conversations
      where starter_id = me and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too many conversations' using errcode = 'MS002';
  end if;

  insert into public.conversations (post_id, post_title, starter_id, owner_id, starter_read_at)
  values (p_post_id, v_title, me, v_author, now())
  returning id into v_id;
  return v_id;
end;
$$;

-- 쪽지 보내기
create function public.send_message(p_conversation_id bigint, p_body text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c public.conversations;
  other uuid;
  v_body text := btrim(coalesce(p_body, ''));
  v_id bigint;
begin
  select * into c from public.conversations where id = p_conversation_id;
  if c.id is null or me is null or me not in (c.starter_id, c.owner_id) then
    raise exception 'conversation not found' using errcode = 'MS004';
  end if;

  other := case when me = c.starter_id then c.owner_id else c.starter_id end;
  if public.is_blocked_between(me, other) then
    raise exception 'blocked' using errcode = 'MS001';
  end if;
  if (me = c.starter_id and c.owner_left_at is not null) or (me = c.owner_id and c.starter_left_at is not null) then
    raise exception 'other left' using errcode = 'MS005';
  end if;
  if char_length(v_body) not between 1 and 1000 then
    raise exception 'body length' using errcode = '23514';
  end if;

  -- 1분에 10개까지
  if (select count(*) from public.messages
      where sender_id = me and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'too many messages' using errcode = 'MS002';
  end if;

  insert into public.messages (conversation_id, sender_id, body)
  values (c.id, me, v_body)
  returning id into v_id;

  update public.conversations set
    last_message_at = now(),
    last_sender_id = me,
    last_body = left(v_body, 80),
    starter_read_at = case when me = starter_id then now() else starter_read_at end,
    owner_read_at   = case when me = owner_id then now() else owner_read_at end,
    starter_left_at = case when me = starter_id then null else starter_left_at end,
    owner_left_at   = case when me = owner_id then null else owner_left_at end
  where id = c.id;

  return v_id;
end;
$$;

-- 대화방을 열면 "읽음"
create function public.mark_conversation_read(p_conversation_id bigint) returns void
language sql security definer set search_path = '' as $$
  update public.conversations set
    starter_read_at = case when auth.uid() = starter_id then now() else starter_read_at end,
    owner_read_at   = case when auth.uid() = owner_id then now() else owner_read_at end
  where id = p_conversation_id and auth.uid() in (starter_id, owner_id);
$$;

-- 대화방 나가기 (내 목록에서 사라지고, 상대도 더 보낼 수 없음)
create function public.leave_conversation(p_conversation_id bigint) returns void
language sql security definer set search_path = '' as $$
  update public.conversations set
    starter_left_at = case when auth.uid() = starter_id then now() else starter_left_at end,
    owner_left_at   = case when auth.uid() = owner_id then now() else owner_left_at end
  where id = p_conversation_id and auth.uid() in (starter_id, owner_id);
$$;

-- 안 읽은 대화방 수 (헤더 숫자)
create function public.unread_conversation_count() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.conversations c
  where (
      (c.starter_id = auth.uid() and c.starter_left_at is null
        and (c.starter_read_at is null or c.last_message_at > c.starter_read_at))
   or (c.owner_id = auth.uid() and c.owner_left_at is null
        and (c.owner_read_at is null or c.last_message_at > c.owner_read_at))
  )
  and c.last_sender_id is distinct from auth.uid()
  and c.last_sender_id is not null;
$$;

revoke execute on function public.start_conversation(bigint) from public, anon;
revoke execute on function public.send_message(bigint, text) from public, anon;
revoke execute on function public.mark_conversation_read(bigint) from public, anon;
revoke execute on function public.leave_conversation(bigint) from public, anon;
revoke execute on function public.unread_conversation_count() from public, anon;
grant execute on function public.start_conversation(bigint) to authenticated;
grant execute on function public.send_message(bigint, text) to authenticated;
grant execute on function public.mark_conversation_read(bigint) to authenticated;
grant execute on function public.leave_conversation(bigint) to authenticated;
grant execute on function public.unread_conversation_count() to authenticated;


-- ---------- 4. 신고: 쪽지도 신고할 수 있게 ----------
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('post', 'comment', 'message'));

-- 쪽지 신고는 그 쪽지를 볼 수 있는 사람(대화한 두 사람)만
drop policy "reports: 로그인한 사람은 신고 가능" on public.reports;
create policy "reports: 로그인한 사람은 신고 가능"
  on public.reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and (
      target_type <> 'message'
      or exists (
        select 1 from public.messages m
        join public.conversations c on c.id = m.conversation_id
        where m.id = target_id and (select auth.uid()) in (c.starter_id, c.owner_id)
      )
    )
  );

-- 관리자 숨기기에 쪽지 추가
create or replace function public.set_hidden(p_type text, p_id bigint, p_hidden boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  if p_type = 'post' then
    update public.posts set is_hidden = p_hidden where id = p_id;
  elsif p_type = 'comment' then
    update public.comments set is_hidden = p_hidden where id = p_id;
  elsif p_type = 'message' then
    update public.messages set is_hidden = p_hidden where id = p_id;
  else
    raise exception 'unknown type: %', p_type;
  end if;
end;
$$;
