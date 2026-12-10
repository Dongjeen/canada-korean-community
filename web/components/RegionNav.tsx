import { Suspense } from "react";
import Link from "next/link";
import { PROVINCES } from "@/lib/constants";
import { MyRegionLink, NavCurrent } from "@/components/RegionNavClient";

// 헤더 아래 지역 메뉴: 홈 · 전체 글 · 11개 지역(영어 약자, 한글 이름은 마우스를 올리면·화면 낭독기에서).
// 지역 앞의 작은 점은 지역 색. 휴대폰에서는 옆으로 밀어서 봄.
// 메뉴는 서버가 처음부터 그려 둠 (첫 화면에서 메뉴 줄이 비지 않고, 검색엔진도 링크를 봄).
// 지금 위치 밑줄과 "내 지역"은 사람·주소마다 달라서 브라우저에서 붙임 (RegionNavClient.tsx).
// 홈에 따로 있던 지역 상자와 기능이 겹쳐서 지역 고르기는 여기 한 곳으로 모음.
const ITEMS = [
  { href: "/", name: "홈", full: "홈", color: null as string | null, match: "exact" },
  { href: "/all", name: "전체 글", full: "캐나다 전체 글", color: null, match: "prefix" },
  ...PROVINCES.map((pr) => ({ href: `/${pr.slug}`, name: pr.abbr, full: pr.name, color: pr.acc, match: "prefix" })),
];

export function RegionNav() {
  return (
    <nav aria-label="지역" className="border-b border-frost bg-paper">
      <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden">
        <MyRegionLink place="start" />
        {ITEMS.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              data-match={item.match}
              aria-label={item.full}
              title={item.full}
              className="group relative flex h-11 items-center gap-1.5 px-2.5 text-[14.5px] text-fog hover:text-slate aria-[current=page]:font-medium aria-[current=page]:text-slate"
            >
              {item.color && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />}
              {item.name}
              <span
                aria-hidden="true"
                className="absolute inset-x-2 bottom-0 hidden h-[2.5px] rounded-full group-aria-[current=page]:block"
                style={{ backgroundColor: item.color ?? "var(--color-slate)" }}
              />
            </Link>
          </li>
        ))}
        <MyRegionLink place="end" />
      </ul>
      <Suspense fallback={null}>
        <NavCurrent />
      </Suspense>
    </nav>
  );
}
