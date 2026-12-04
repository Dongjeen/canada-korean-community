import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";

export async function UserMenu() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) {
    return (
      <Link href="/login" className="rounded-full bg-slate px-4 py-2 text-sm font-bold text-white hover:bg-slate/85">
        로그인
      </Link>
    );
  }

  // 닉네임은 회원가입 때 출입증(토큰)에 같이 넣어 뒀으므로 DB를 다시 묻지 않음
  const nickname = (claims.user_metadata?.nickname as string | undefined) ?? "회원";

  return (
    <form action={logout} className="flex items-center gap-1">
      <Link href="/me" className="rounded-full px-3 py-2 text-sm font-bold hover:bg-snow">
        {nickname}님
      </Link>
      <button type="submit" className="rounded-full px-3 py-2 text-sm text-fog hover:bg-snow hover:text-slate">
        로그아웃
      </button>
    </form>
  );
}
