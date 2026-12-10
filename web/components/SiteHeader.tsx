import { Suspense } from "react";
import Link from "next/link";
import { UserMenu } from "@/components/UserMenu";
import { Logo } from "@/components/Logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-t-[3px] border-b border-t-maple border-b-frost bg-paper">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" aria-label="단풍마당 홈">
          <Logo />
        </Link>
        <span className="flex-1" />
        {/* 검색은 오른쪽 버튼 (게시판 안에서는 목록 위 검색칸) */}
        {/* 버튼마다 테두리를 둘러서 제목·글자와 구분되게 (앱 헤더와 같은 모양) */}
        <Link href="/search" aria-label="검색" className="flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg border border-line text-slate hover:bg-snow sm:px-3">
          <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
          <span className="hidden text-[14px] font-medium sm:inline">검색</span>
        </Link>
        <Suspense fallback={<span className="h-9 w-16" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
