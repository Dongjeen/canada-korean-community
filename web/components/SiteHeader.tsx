import { Suspense } from "react";
import Link from "next/link";
import { UserMenu } from "@/components/UserMenu";
import { Logo } from "@/components/Logo";
import { RegionNav } from "@/components/RegionNav";

// 헤더: 윗줄(로고 + 검색·쪽지·내 정보)은 화면 위에 붙어 따라오고, 아랫줄 지역 메뉴는 같이 올라감
// (휴대폰에서 두 줄이 다 붙어 있으면 글 읽는 자리가 너무 좁아짐)
export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-frost bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
          <Link href="/" aria-label="단풍마당 홈">
            <Logo />
          </Link>
          <span className="flex-1" />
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
      <Suspense fallback={<div className="h-11 border-b border-frost bg-paper" />}>
        <RegionNav />
      </Suspense>
    </>
  );
}
