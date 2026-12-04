import { Suspense } from "react";
import Link from "next/link";
import { MapleLeaf } from "@/components/MapleLeaf";
import { UserMenu } from "@/components/UserMenu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-frost bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <MapleLeaf className="h-7 w-7 text-maple" />
          <span className="text-[17px] font-extrabold tracking-tight">캐나다 한인 커뮤니티</span>
        </Link>
        <span className="flex-1" />
        <Suspense fallback={<span className="h-9 w-16" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
