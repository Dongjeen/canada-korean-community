"use client";

import { useRouter } from "next/navigation";

// 이전 화면(전체/게시판/검색 등)으로 돌아가기.
// 링크로 바로 들어와서 이전 기록이 없으면 fallback 주소로 이동.
export function BackButton({ fallback, label }: { fallback: string; label: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
      className="text-sm text-gray-500"
    >
      ← {label}
    </button>
  );
}
