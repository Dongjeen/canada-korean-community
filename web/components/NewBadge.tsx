"use client";

import { useEffect, useState } from "react";

// 24시간 안에 올라온 글에 붙는 "N" 표시.
// 지금 시각이 필요해서 캐시된 화면에는 넣을 수 없고, 브라우저에서 계산 (TimeAgo와 같은 방식)
export function NewBadge({ iso }: { iso: string }) {
  const [isNew, setIsNew] = useState(false);
  useEffect(() => {
    const check = () => setIsNew(Date.now() - new Date(iso).getTime() < 24 * 60 * 60 * 1000);
    check();
    const timer = setInterval(check, 60_000);
    return () => clearInterval(timer);
  }, [iso]);
  if (!isNew) return null;
  return (
    <span aria-label="새 글" className="shrink-0 rounded-sm bg-maple px-1 text-[10.5px] font-semibold leading-4 text-white">
      N
    </span>
  );
}
