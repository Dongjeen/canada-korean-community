"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

// 브라우저에서 글을 실제로 열었을 때만 조회수 +1
export function ViewCounter({ postId }: { postId: number }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return; // 개발 모드에서 두 번 실행되는 것 방지
    sent.current = true;

    // Supabase 쿼리는 await 또는 .then()을 붙여야 실제로 전송됨
    createClient()
      .rpc("increment_views", { p_post_id: postId })
      .then(({ error }) => {
        if (error) console.error("조회수 증가 실패:", error.message);
      });
  }, [postId]);

  return null;
}
