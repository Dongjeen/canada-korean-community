"use client";

import { useActionState } from "react";
import { addComment, type FormState } from "@/app/post/actions";

export function CommentForm({ postId }: { postId: number }) {
  const [state, action, pending] = useActionState(addComment.bind(null, postId), { error: null } as FormState);

  return (
    <form action={action} className="mt-5">
      <div className="flex gap-2">
        <label htmlFor="comment-body" className="sr-only">댓글</label>
        <input
          id="comment-body"
          name="body"
          placeholder="댓글을 남겨 보세요"
          required
          maxLength={300}
          className="min-w-0 flex-1 rounded-xl border border-frost bg-paper px-4 py-3 focus:border-slate focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-slate px-5 font-bold text-white hover:bg-slate/85 disabled:opacity-50"
        >
          {pending ? "등록 중" : "등록"}
        </button>
      </div>
      {state.error && <p className="mt-2 text-sm text-maple">{state.error}</p>}
    </form>
  );
}
