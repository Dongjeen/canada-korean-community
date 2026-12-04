"use client";

import { useEffect, useState } from "react";
import { timeAgo } from "@/lib/time";

// "32분 전"은 보는 시각마다 달라서, 미리 만들어 둔(캐시된) 화면에 넣을 수 없음.
// 브라우저에 화면이 뜬 뒤 현재 시각 기준으로 계산하고, 1분마다 갱신함.
export function TimeAgo({ iso }: { iso: string }) {
  const [text, setText] = useState("");

  useEffect(() => {
    const update = () => setText(timeAgo(iso));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [iso]);

  return (
    <time dateTime={iso} suppressHydrationWarning>
      {text}
    </time>
  );
}
