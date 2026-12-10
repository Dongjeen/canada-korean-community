"use client";

import { useActionState } from "react";
import { addComment, type FormState } from "@/app/post/actions";

export function CommentForm({ postId }: { postId: number }) {
  const [state, action, pending] = useActionState(addComment.bind(null, postId), { error: null } as FormState);

  return (
    <form action={action} className="mt-4">
      <label htmlFor="comment-body" className="sr-only">댓글</label>
      <div className="flex gap-2">
        <input
          id="comment-body"
          name="body"
          placeholder="댓글을 입력하세요"
          required
          maxLength={300}
          className="h-11 min-w-0 flex-1 rounded-lg border border-frost px-3.5 text-[15px] placeholder:text-mist focus:border-slate focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-lg bg-slate px-5 text-[15px] font-medium text-white hover:bg-slate/85 disabled:opacity-50"
        >
          {pending ? "등록 중" : "등록"}
        </button>
      </div>
      {state.error && <p className="mt-2 text-[14px] text-maple">{state.error}</p>}
    </form>
  );
}
