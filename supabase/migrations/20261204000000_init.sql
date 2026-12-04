-- =====================================================================
-- 캐나다 한인 커뮤니티 — 1단계 DB 스키마 (Supabase / PostgreSQL)
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run
-- 테이블 순서: profiles → blocks → posts → comments → likes → reports
-- =====================================================================

-- ---------- 0. 공통 타입 ----------
-- 게시판 종류를 enum으로 고정 (오타 'job' 같은 값이 들어오는 걸 DB가 막아줌)
create type public.board_type as enum
  ('jobs', 'market', 'rent', 'homestay', 'free', 'qna', 'life');

-- 지역 코드 검사 함수 (여러 테이블에서 재사용)
-- 준주(YT·NT·NU)는 'TERR' 하나로 저장
create function public.is_valid_prov(p text) returns boolean
language sql immutable as $$
  select p in ('AB','BC','ON','QC','MB','SK','NS','NB','NL','PE','TERR');
$$;

-- updated_at 자동 기록용 트리거 함수
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- ---------- 1. profiles : 회원 정보 ----------
-- auth.users(로그인 계정)는 Supabase가 관리, 여기는 '공개 프로필'
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  nickname   text not null unique check (char_length(nickname) between 2 and 20),
  home_prov  text check (home_prov is null or public.is_valid_prov(home_prov)),
  role       text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

-- 회원가입하면 profiles 행을 자동으로 만들어 줌
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nickname', 'user_' || substr(new.id::text, 1, 8))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 관리자인지 확인하는 함수 (정책 안에서 계속 씀)
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;

create policy "profiles: 누구나 조회"
  on public.profiles for select using (true);

create policy "profiles: 본인만 수정"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ★ 핵심: role 칼럼은 사용자가 못 바꾸게, 수정 가능한 칼럼만 열어둠
revoke insert, update on public.profiles from anon, authenticated;
grant update (nickname, home_prov) on public.profiles to authenticated;


-- ---------- 2. blocks : 사용자 차단 ----------
create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.blocks enable row level security;

create policy "blocks: 내 차단 목록만 조회"
  on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "blocks: 내가 차단 추가"
  on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "blocks: 내가 차단 해제"
  on public.blocks for delete to authenticated using (blocker_id = auth.uid());

revoke insert on public.blocks from anon, authenticated;
grant insert (blocked_id) on public.blocks to authenticated;


-- ---------- 3. posts : 게시글 ----------
create table public.posts (
  id         bigint generated always as identity primary key,
  prov       text not null check (public.is_valid_prov(prov)),
  board      public.board_type not null,
  title      text not null check (char_length(title) between 1 and 80),
  body       text not null check (char_length(body) between 1 and 2000),
  price      text check (price is null or char_length(price) <= 30),
  author_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  views      integer not null default 0,
  is_hidden  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- 피드 조회용 인덱스: "AB 지역 + 렌트 게시판 최신순" / "AB 지역 전체 최신순"
create index posts_prov_board_created_idx on public.posts (prov, board, created_at desc);
create index posts_prov_created_idx       on public.posts (prov, created_at desc);

create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

alter table public.posts enable row level security;

create policy "posts: 숨김·차단 제외 조회"
  on public.posts for select using (
    (not is_hidden or author_id = auth.uid() or public.is_admin())
    and not exists (
      select 1 from public.blocks b
      where b.blocker_id = auth.uid() and b.blocked_id = posts.author_id
    )
  );

create policy "posts: 로그인한 사람이 본인 이름으로만 작성"
  on public.posts for insert to authenticated with check (author_id = auth.uid());

create policy "posts: 본인 글만 수정"
  on public.posts for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy "posts: 본인 또는 관리자만 삭제"
  on public.posts for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

-- ★ 사용자가 직접 넣을 수 있는 칼럼만 허용 (views, is_hidden, author_id 조작 차단)
revoke insert, update on public.posts from anon, authenticated;
grant insert (prov, board, title, body, price) on public.posts to authenticated;
grant update (title, body, price)              on public.posts to authenticated;


-- ---------- 4. comments : 댓글 ----------
create table public.comments (
  id         bigint generated always as identity primary key,
  post_id    bigint not null references public.posts(id) on delete cascade,
  author_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 300),
  is_hidden  boolean not null default false,
  created_at timestamptz not null default now()
);

create index comments_post_created_idx on public.comments (post_id, created_at);

alter table public.comments enable row level security;

create policy "comments: 숨김·차단 제외 조회"
  on public.comments for select using (
    (not is_hidden or author_id = auth.uid() or public.is_admin())
    and not exists (
      select 1 from public.blocks b
      where b.blocker_id = auth.uid() and b.blocked_id = comments.author_id
    )
  );

create policy "comments: 본인 이름으로만 작성"
  on public.comments for insert to authenticated with check (author_id = auth.uid());

create policy "comments: 본인 또는 관리자만 삭제"
  on public.comments for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

revoke insert, update on public.comments from anon, authenticated;
grant insert (post_id, body) on public.comments to authenticated;


-- ---------- 5. likes : 좋아요 ----------
create table public.likes (
  post_id    bigint not null references public.posts(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)   -- 한 사람이 한 글에 좋아요 1번만
);

alter table public.likes enable row level security;

create policy "likes: 누구나 조회"
  on public.likes for select using (true);
create policy "likes: 본인 좋아요 추가"
  on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes: 본인 좋아요 취소"
  on public.likes for delete to authenticated using (user_id = auth.uid());

revoke insert, update on public.likes from anon, authenticated;
grant insert (post_id) on public.likes to authenticated;


-- ---------- 6. reports : 신고 ----------
create table public.reports (
  id          bigint generated always as identity primary key,
  target_type text not null check (target_type in ('post','comment')),
  target_id   bigint not null,
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reason      text not null check (char_length(reason) between 1 and 300),
  status      text not null default 'open' check (status in ('open','resolved','rejected')),
  created_at  timestamptz not null default now(),
  unique (target_type, target_id, reporter_id)   -- 같은 사람이 같은 글 중복 신고 불가
);

alter table public.reports enable row level security;

create policy "reports: 로그인한 사람은 신고 가능"
  on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "reports: 관리자만 조회"
  on public.reports for select to authenticated using (public.is_admin());
create policy "reports: 관리자만 처리"
  on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke insert, update on public.reports from anon, authenticated;
grant insert (target_type, target_id, reason) on public.reports to authenticated;
grant update (status) on public.reports to authenticated;


-- ---------- 7. 함수 (RPC) ----------
-- 조회수 +1 : 남의 글은 update 권한이 없으니, 이 함수만 '열쇠'로 열어줌
create function public.increment_views(p_post_id bigint) returns void
language sql security definer set search_path = '' as $$
  update public.posts set views = views + 1
  where id = p_post_id and not is_hidden;
$$;

-- 관리자 전용: 글/댓글 숨기기·복구
create function public.set_hidden(p_type text, p_id bigint, p_hidden boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  if p_type = 'post' then
    update public.posts set is_hidden = p_hidden where id = p_id;
  elsif p_type = 'comment' then
    update public.comments set is_hidden = p_hidden where id = p_id;
  else
    raise exception 'unknown type: %', p_type;
  end if;
end;
$$;

-- ---------- 끝 ----------
-- 내 계정을 관리자로 만들기 (가입 후 SQL Editor에서 한 번만, 이메일은 본인 것으로):
-- update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'me@example.com');
