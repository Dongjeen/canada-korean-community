"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { startConversation } from "@/app/messages/actions";

// 글쓴이 닉네임을 누르면 작은 메뉴: "쪽지 보내기" (카페처럼). 내 글이면 "내 정보".
// 로그인 안 했으면 쪽지 보내기 → 로그인 화면 → 이 글로 돌아옴 (서버 액션이 처리)
export function AuthorMenu({ nickname, authorId, postId }: { nickname: string; authorId: string; postId: number }) {
  const [open, setOpen] = useState(false);
  const [mine, setMine] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    // 내 글인지: 브라우저에 저장된 로그인 정보로 확인 (서버에 묻지 않음)
    void createClient()
      .auth.getSession()
      .then(({ data }) => setMine(data.session?.user.id === authorId));
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open, authorId]);

  return (
    <span ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-md font-medium text-slate underline-offset-4 hover:underline"
      >
        {nickname}
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-fog" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <span role="menu" className="absolute left-0 top-full z-20 mt-1.5 block min-w-40 overflow-hidden rounded-lg border border-line bg-paper py-1 text-[14px] text-slate shadow-[0_6px_20px_rgba(36,38,43,0.12)]">
          {mine ? (
            <Link role="menuitem" href="/me" className="block px-3.5 py-2 hover:bg-snow">
              내 정보
            </Link>
          ) : (
            <form action={startConversation.bind(null, postId)}>
              <button role="menuitem" type="submit" className="flex w-full items-center gap-2 px-3.5 py-2 text-left hover:bg-snow">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 5.5h16v11H9l-5 3.5v-14.5Z" />
                </svg>
                쪽지 보내기
              </button>
            </form>
          )}
        </span>
      )}
    </span>
  );
}
