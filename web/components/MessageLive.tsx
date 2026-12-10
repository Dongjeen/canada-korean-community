"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { sendMessage, type SendState } from "@/app/messages/actions";

// 대화방이 열려 있는 동안: 읽음 표시, 5초마다 새 쪽지 확인, 새 쪽지가 오면 맨 아래로.
// 화면을 그릴 때 DB를 바꾸지 않으려고(링크 미리 받기 때문) 읽음 표시는 브라우저에서 함.
export function MessageLive({ conversationId, count }: { conversationId: number; count: number }) {
  const router = useRouter();

  useEffect(() => {
    window.scrollTo({ top: document.body.scrollHeight });
    // 읽음 기록이 DB에 저장된 "다음에" 헤더 숫자를 다시 세야 함.
    // (예전에는 저장을 기다리지 않고 바로 세서, 답장을 보내야만 숫자가 사라졌음)
    void createClient()
      .rpc("mark_conversation_read", { p_conversation_id: conversationId })
      .then(() => window.dispatchEvent(new Event("messages:read")));
  }, [conversationId, count]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);

  return null;
}

export function MessageForm({ conversationId }: { conversationId: number }) {
  const [state, action, pending] = useActionState(sendMessage.bind(null, conversationId), { error: null } as SendState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action}>
      <div className="flex items-end gap-2">
        <textarea
          name="body"
          required
          maxLength={1000}
          rows={2}
          placeholder="쪽지 내용"
          aria-label="쪽지 내용"
          onKeyDown={(e) => {
            // PC에서 Enter = 보내기, Shift+Enter = 줄바꿈 (한글 입력 중에는 보내지 않음)
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          className="min-h-11 flex-1 resize-none rounded-lg border border-line px-3.5 py-2.5 text-[15px] placeholder:text-mist focus:border-slate focus:outline-none"
        />
        <button type="submit" disabled={pending} className="h-11 shrink-0 rounded-lg bg-maple px-4 text-[15px] font-medium text-white hover:bg-maple-dark disabled:opacity-60">
          {pending ? "보내는 중" : "보내기"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="mt-2 text-[13px] text-maple">
          {state.error}
        </p>
      )}
    </form>
  );
}

// 쪽지함: 뒤로 가기로 돌아오면 브라우저가 예전 목록(읽기 전 "N")을 다시 보여 주므로, 열릴 때마다 새로 받음
export function InboxRefresh() {
  const router = useRouter();
  useEffect(() => {
    router.refresh();
  }, [router]);
  return null;
}
