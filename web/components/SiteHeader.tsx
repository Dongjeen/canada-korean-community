import { Suspense } from "react";
import Link from "next/link";
import { MapleLeaf } from "@/components/MapleLeaf";
import { UserMenu } from "@/components/UserMenu";
import { SearchBox } from "@/components/SearchBox";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-t-[3px] border-b border-t-maple border-b-frost bg-paper">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <MapleLeaf className="h-5 w-5 text-maple" />
          <span className="text-[17px] font-semibold">캐나다 한인</span>
        </Link>
        {/* PC: 가운데 검색칸 / 휴대폰: 돋보기 버튼 */}
        <SearchBox className="mx-auto hidden w-full max-w-sm sm:block" />
        <span className="flex-1 sm:hidden" />
        <Link href="/search" aria-label="검색" className="rounded-md p-2 text-fog hover:bg-snow hover:text-slate sm:hidden">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
        </Link>
        <Suspense fallback={<span className="h-8 w-14" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
