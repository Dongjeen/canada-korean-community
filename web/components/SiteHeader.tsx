import { Suspense } from "react";
import Link from "next/link";
import { MapleLeaf } from "@/components/MapleLeaf";
import { UserMenu } from "@/components/UserMenu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-t-[3px] border-b border-t-maple border-b-frost bg-paper">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <MapleLeaf className="h-5 w-5 text-maple" />
          <span className="text-[17px] font-semibold">캐나다 한인</span>
        </Link>
        <span className="flex-1" />
        <Suspense fallback={<span className="h-8 w-14" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
