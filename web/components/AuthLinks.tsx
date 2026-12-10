"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { loginHref } from "@/lib/next-path";

// 지금 보고 있는 주소 (예: /ab/write?board=rent)
function useCurrentPath() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  return query ? `${pathname}?${query}` : pathname;
}

// 로그인 링크: 로그인 뒤 지금 보던 곳으로 돌아오도록 ?next=를 붙임
export function LoginLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const current = useCurrentPath();
  const href = current.startsWith("/login") ? "/login" : loginHref(current);
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

// 로그아웃 폼에 "지금 보던 곳"을 같이 보냄
export function CurrentPathInput() {
  const current = useCurrentPath();
  return <input type="hidden" name="next" value={current} />;
}
