import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";
import { CurrentPathInput, LoginLink } from "@/components/AuthLinks";
import { MessagesLink } from "@/components/MessagesLink";

export async function UserMenu() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) {
    return (
      <Suspense fallback={<span className="flex h-9 items-center rounded-lg border border-line px-3 text-[14px] font-medium">로그인</span>}>
        <LoginLink className="flex h-9 items-center rounded-lg border border-line px-3 text-[14px] font-medium text-slate hover:bg-snow">
          로그인
        </LoginLink>
      </Suspense>
    );
  }

  // 닉네임은 회원가입 때 출입증(토큰)에 같이 넣어 뒀으므로 DB를 다시 묻지 않음
  const nickname = (claims.user_metadata?.nickname as string | undefined) ?? "회원";

  return (
    <form action={logout} className="flex items-center gap-2 text-[14px]">
      <Suspense fallback={null}>
        <CurrentPathInput />
      </Suspense>
      <MessagesLink />
      {/* 동그란 첫 글자 + 닉네임 = 내 정보 버튼 */}
      <Link href="/me" aria-label={`내 정보 ${nickname}`} className="flex h-9 max-w-40 items-center gap-1.5 rounded-lg border border-line pr-2.5 pl-1 font-medium hover:bg-snow">
        <span aria-hidden="true" className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-snow text-[13px] font-semibold text-fog">
          {nickname.slice(0, 1).toUpperCase()}
        </span>
        <span className="truncate">{nickname}</span>
      </Link>
      <button type="submit" className="hidden h-9 rounded-lg px-2.5 text-fog hover:bg-snow hover:text-slate sm:block">
        로그아웃
      </button>
    </form>
  );
}
