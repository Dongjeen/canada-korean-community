import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// 로그인과 상관없는 "모두에게 똑같은" 데이터를 읽을 때 쓰는 클라이언트.
// 쿠키를 읽지 않으므로 "use cache" 안에서 쓸 수 있음. 권한은 비로그인(anon) 기준으로 RLS가 적용됨.
export function createPublicClient() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
