"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// 같은 글에 아주 짧은 간격으로 두 번 보내는 것 방지 (개발 모드의 이중 실행 대비)
const lastSentAt = new Map<number, number>();

// 글을 열 때마다 조회수 +1, 그리고 DB가 돌려준 최신 숫자를 바로 보여 줌
export function ViewCount({ postId, initial }: { postId: number; initial: number }) {
  const [views, setViews] = useState(initial);

  useEffect(() => {
    const now = Date.now();
    if (now - (lastSentAt.get(postId) ?? 0) < 1500) return;
    lastSentAt.set(postId, now);

    createClient()
      .rpc("increment_views", { p_post_id: postId })
      .then(({ data, error }) => {
        if (error) console.error("조회수 증가 실패:", error.message);
        else if (typeof data === "number") setViews(data);
      });
  }, [postId]);

  return <span>조회 {views.toLocaleString()}</span>;
}
