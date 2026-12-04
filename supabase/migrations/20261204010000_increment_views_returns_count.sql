-- 조회수 +1 후, 바뀐 조회수를 돌려주도록 변경
-- (반환 타입이 void → integer로 바뀌므로 replace가 안 되고, 지운 뒤 다시 만들어야 함)
drop function if exists public.increment_views(bigint);

create function public.increment_views(p_post_id bigint) returns integer
language sql security definer set search_path = '' as $$
  update public.posts set views = views + 1
  where id = p_post_id and not is_hidden
  returning views;
$$;

grant execute on function public.increment_views(bigint) to anon, authenticated;
