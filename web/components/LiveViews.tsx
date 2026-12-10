"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

// 목록의 조회수를 "지금 숫자"로 보여 주기.
// 목록 화면은 미리 만들어 둔(캐시된) 것이라 조회수가 옛날 숫자일 수 있고, 뒤로 가기로 돌아오면
// 브라우저가 보던 화면을 그대로 다시 씀. 그래서 화면이 보일 때마다 보이는 글들의 조회수만 DB에서 새로 받아 바꿔 끼움.
const LiveViewsContext = createContext<Record<number, number>>({});

export function LiveViewsProvider({ ids, children }: { ids: number[]; children: ReactNode }) {
  const [views, setViews] = useState<Record<number, number>>({});
  const key = ids.join(",");

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const load = () =>
      createClient()
        .from("posts")
        .select("id, views")
        .in("id", key.split(",").map(Number))
        .then(({ data }) => {
          if (!cancelled && data) setViews(Object.fromEntries(data.map((r) => [r.id as number, r.views as number])));
        });
    load();
    // 다른 탭에 갔다가 돌아왔을 때도 새로
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key]);

  return <LiveViewsContext.Provider value={views}>{children}</LiveViewsContext.Provider>;
}

export function LiveViewCount({ id, initial }: { id: number; initial: number }) {
  const views = useContext(LiveViewsContext);
  return <>{(views[id] ?? initial).toLocaleString()}</>;
}
