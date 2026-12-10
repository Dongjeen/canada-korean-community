"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PROVINCES } from "@/lib/constants";

// 헤더 아래 지역 메뉴: 홈 · 전체 · 11개 지역. 지금 보고 있는 곳은 진한 글자 + 아래 줄(지역 색).
// 지역 이름 앞의 작은 점은 홈 타일과 같은 지역 색 → 어디서나 지역을 색으로 알아볼 수 있게.
// 휴대폰에서는 옆으로 밀어서 봄.
const ITEMS = [
  { href: "/", name: "홈", color: null as string | null, match: (p: string) => p === "/" },
  { href: "/all", name: "전체 글", color: null, match: (p: string) => p === "/all" || p.startsWith("/all/") },
  ...PROVINCES.map((pr) => ({
    href: `/${pr.slug}`,
    name: pr.short,
    color: pr.acc,
    match: (p: string) => p === `/${pr.slug}` || p.startsWith(`/${pr.slug}/`),
  })),
];

export function RegionNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="지역" className="border-b border-frost bg-paper">
      <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden">
        {ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-11 items-center gap-1.5 px-2.5 text-[14.5px] ${active ? "font-medium text-slate" : "text-fog hover:text-slate"}`}
              >
                {item.color && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />}
                {item.name}
                {active && (
                  <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full" style={{ backgroundColor: item.color ?? "var(--color-slate)" }} />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
