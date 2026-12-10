"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// 헤더의 쪽지 버튼 + 안 읽은 대화 수.
// 서버에서 세면 모든 페이지가 DB를 한 번 더 기다리므로, 화면이 뜬 뒤 브라우저에서 셈.
export function MessagesLink() {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      createClient()
        .rpc("unread_conversation_count")
        .then(({ data }) => {
          if (alive && typeof data === "number") setUnread(data);
        });
    load();
    const onFocus = () => document.visibilityState === "visible" && load();
    window.addEventListener("messages:read", load);
    document.addEventListener("visibilitychange", onFocus);
    const timer = setInterval(onFocus, 60_000);
    return () => {
      alive = false;
      window.removeEventListener("messages:read", load);
      document.removeEventListener("visibilitychange", onFocus);
      clearInterval(timer);
    };
  }, [pathname]);

  return (
    <Link
      href="/messages"
      aria-label={unread > 0 ? `쪽지함, 안 읽은 대화 ${unread}개` : "쪽지함"}
      className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-line text-slate hover:bg-snow sm:w-auto sm:gap-1.5 sm:px-3"
    >
      <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5.5h16v11H9l-5 3.5v-14.5Z" />
      </svg>
      <span className="hidden text-[14px] font-medium sm:inline">쪽지</span>
      {unread > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-maple px-1 text-[11px] font-semibold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
