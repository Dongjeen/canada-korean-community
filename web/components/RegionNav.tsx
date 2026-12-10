"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PROVINCES, provinceByCode } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";

// 헤더 아래 지역 메뉴: 홈 · 전체 · 11개 지역. 지금 보고 있는 곳은 진한 글자 + 아래 줄(지역 색).
// 지역 이름 앞의 작은 점은 홈 타일과 같은 지역 색 → 어디서나 지역을 색으로 알아볼 수 있게.
// 휴대폰에서는 옆으로 밀어서 봄.
// 로그인했으면 "내 지역"(정했으면 그 지역 바로가기, 안 정했으면 "내 지역 정하기")을 맨 앞쪽에 둠.
// 홈에 따로 있던 지역 상자와 기능이 겹쳐서 지역 고르기는 여기 한 곳으로 모음.
// 내 지역은 브라우저에서 한 번만 읽음 (헤더는 페이지를 옮겨도 다시 그려지지 않으므로 서버 부담 없음)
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

type Mine = { state: "none" } | { state: "unset" } | { state: "set"; code: string };

function useMyRegion(): Mine {
  const [mine, setMine] = useState<Mine>({ state: "none" });
  useEffect(() => {
    const supabase = createClient();
    const load = async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) return setMine({ state: "none" });
      const { data: p } = await supabase.from("profiles").select("home_prov").eq("id", uid).maybeSingle();
      setMine(p?.home_prov ? { state: "set", code: p.home_prov } : { state: "unset" });
    };
    void load();
    const onChange = () => void load(); // 설정에서 내 지역을 바꾸면 다시 읽음
    window.addEventListener("home-prov:changed", onChange);
    const { data: sub } = supabase.auth.onAuthStateChange(() => void load());
    return () => {
      window.removeEventListener("home-prov:changed", onChange);
      sub.subscription.unsubscribe();
    };
  }, []);
  return mine;
}

export function RegionNav() {
  const pathname = usePathname();
  const mine = useMyRegion();
  const myProv = mine.state === "set" ? provinceByCode(mine.code) : undefined;
  return (
    <nav aria-label="지역" className="border-b border-frost bg-paper">
      <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden">
        {myProv && (
          <li className="flex shrink-0 items-center pr-1">
            <Link
              href={`/${myProv.slug}`}
              className="rounded-md px-2.5 py-1 text-[13.5px] font-medium"
              style={{ backgroundColor: myProv.bg, color: myProv.acc }}
            >
              내 지역 {myProv.short}
            </Link>
          </li>
        )}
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
        {mine.state === "unset" && (
          <li className="flex shrink-0 items-center">
            <Link href="/me?tab=settings" className="px-2.5 text-[13.5px] text-fog underline underline-offset-4 hover:text-slate">
              내 지역 정하기
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
