"use client";

import { useRouter } from "next/navigation";

// 이전 화면(전체/게시판 등)으로 돌아가기. 기록이 없으면 fallback 주소로.
export function BackButton({ fallback, label }: { fallback: string; label: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
      className="inline-flex items-center gap-1 text-sm font-semibold text-fog hover:text-slate"
    >
      <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
        <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </button>
  );
}
