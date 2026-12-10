"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { provinceByCode } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";

// 지역 메뉴에서 지금 보고 있는 곳에 aria-current="page"를 붙임 → CSS가 진한 글자 + 밑줄로 보여 줌.
// 서버가 그린 메뉴를 다시 그리지 않고 표시만 바꾸므로, 페이지가 뜨자마자 이동해도
// 서버·브라우저 화면이 달라서 나는 React 에러(#418)가 생기지 않음.
export function NavCurrent() {
  const pathname = usePathname();
  useEffect(() => {
    document.querySelectorAll<HTMLAnchorElement>('nav[aria-label="지역"] a[data-match]').forEach((a) => {
      const href = a.getAttribute("href") ?? "";
      const on = a.dataset.match === "exact" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }, [pathname]);
  return null;
}

type Mine = { state: "none" } | { state: "unset" } | { state: "set"; code: string };

// 로그인했으면 내 지역을 한 번 읽음. 메뉴 앞(바로가기)과 끝(정하기) 두 곳이 같이 쓰므로 한 번만 묻도록 나눠 씀
let shared: Promise<Mine> | null = null;
function readMine(): Promise<Mine> {
  shared ??= (async () => {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return { state: "none" } as Mine;
    const { data: p } = await supabase.from("profiles").select("home_prov").eq("id", uid).maybeSingle();
    return (p?.home_prov ? { state: "set", code: p.home_prov } : { state: "unset" }) as Mine;
  })();
  return shared;
}

// "내 지역 BC" 바로가기(메뉴 맨 앞) 또는 "내 지역 정하기"(메뉴 맨 끝)
export function MyRegionLink({ place }: { place: "start" | "end" }) {
  const [mine, setMine] = useState<Mine>({ state: "none" });

  useEffect(() => {
    let alive = true;
    const load = () => void readMine().then((m) => alive && setMine(m));
    const reload = () => {
      shared = null; // 설정에서 바꾸거나 로그인·로그아웃하면 다시 읽음
      load();
    };
    load();
    window.addEventListener("home-prov:changed", reload);
    const { data: sub } = createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") reload();
    });
    return () => {
      alive = false;
      window.removeEventListener("home-prov:changed", reload);
      sub.subscription.unsubscribe();
    };
  }, []);

  if (place === "start" && mine.state === "set") {
    const prov = provinceByCode(mine.code);
    if (!prov) return null;
    return (
      <li className="flex shrink-0 items-center pr-1">
        <Link href={`/${prov.slug}`} title={prov.name} className="rounded-md px-2.5 py-1 text-[13.5px] font-medium" style={{ backgroundColor: prov.bg, color: prov.acc }}>
          내 지역 {prov.abbr}
        </Link>
      </li>
    );
  }
  if (place === "end" && mine.state === "unset") {
    return (
      <li className="flex shrink-0 items-center">
        <Link href="/me?tab=settings" className="px-2.5 text-[13.5px] text-fog underline underline-offset-4 hover:text-slate">
          내 지역 정하기
        </Link>
      </li>
    );
  }
  return null;
}
