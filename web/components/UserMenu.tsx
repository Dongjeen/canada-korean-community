import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";

export async function UserMenu() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) {
    return (
      <Link href="/login" className="rounded-md px-3 py-1.5 text-[15px] font-medium text-fog hover:bg-snow hover:text-slate">
        로그인
      </Link>
    );
  }

  // 닉네임은 회원가입 때 출입증(토큰)에 같이 넣어 뒀으므로 DB를 다시 묻지 않음
  const nickname = (claims.user_metadata?.nickname as string | undefined) ?? "회원";

  return (
    <form action={logout} className="flex items-center text-[15px]">
      <Link href="/me" className="rounded-md px-3 py-1.5 font-medium hover:bg-snow">
        {nickname}
      </Link>
      <button type="submit" className="rounded-md px-3 py-1.5 text-fog hover:bg-snow hover:text-slate">
        로그아웃
      </button>
    </form>
  );
}
