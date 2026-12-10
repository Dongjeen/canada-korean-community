"use client";

import { useRouter } from "next/navigation";
import { canGoBackInSite } from "@/components/NavHistory";

// 이전 화면으로. 다른 사이트나 카톡 링크로 바로 들어왔으면 fallback(게시판)으로.
export function BackButton({ fallback, label = "목록" }: { fallback: string; label?: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => (canGoBackInSite() ? router.back() : router.push(fallback))}
      className="inline-flex items-center gap-1 text-[14px] text-fog hover:text-slate"
    >
      <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
        <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </button>
  );
}
