"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// 이 사이트 안에서 몇 번 이동했는지 셈. 0이면 링크로 바로 들어온 것이라 "뒤로"가 사이트 밖으로 나갈 수 있음.
let moves = -1;
export function canGoBackInSite() {
  return moves > 0;
}

export function NavHistory() {
  const pathname = usePathname();
  useEffect(() => {
    moves += 1;
  }, [pathname]);
  return null;
}
