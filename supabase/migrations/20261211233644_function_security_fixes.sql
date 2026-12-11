-- Supabase 보안 경고(Security Advisor) 정리
-- 기존 마이그레이션은 건드리지 않고 새 파일로 추가합니다.

-- 1) 트리거 전용 함수: API(/rest/v1/rpc)로 부를 이유가 없으므로 실행 권한을 회수합니다.
--    트리거·이벤트 트리거는 실행 권한과 상관없이 계속 동작합니다.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- rls_auto_enable은 Supabase가 만든 함수라 로컬 DB에는 없을 수 있어 있을 때만 처리합니다.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

-- 2) 관리자 숨기기: 로그인한 사용자만 부를 수 있게 하고, 관리자 확인은 함수 안에서 그대로 합니다.
revoke execute on function public.set_hidden(text, bigint, boolean) from public, anon;
grant execute on function public.set_hidden(text, bigint, boolean) to authenticated;

-- 3) is_admin: profiles는 누구나 읽을 수 있으므로(SELECT 정책 true) SECURITY DEFINER가 필요 없습니다.
--    posts·comments 조회 정책이 로그인 안 한 사용자(anon)에게도 is_admin()을 부르므로
--    실행 권한은 그대로 두고, 함수만 호출한 사람 권한으로 돌게 바꿉니다.
--    주의: 나중에 profiles 조회를 막으면 이 함수도 같이 고쳐야 합니다.
alter function public.is_admin() security invoker;

-- 4) search_path 고정 (다른 스키마의 같은 이름 함수로 바꿔치기 되는 것 방지)
alter function public.is_valid_prov(text) set search_path = '';
alter function public.touch_updated_at() set search_path = '';

-- increment_views는 로그인 안 한 방문자의 조회수도 올려야 해서 anon 실행을 그대로 둡니다(의도된 경고).
-- start_conversation 등 쪽지 함수와 set_hidden은 로그인 사용자용이라 authenticated 경고는 의도된 것입니다.
