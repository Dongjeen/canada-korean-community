"use client";

import { useActionState } from "react";
import { addComment, type FormState } from "@/app/post/actions";

export function CommentForm({ postId }: { postId: number }) {
  const [state, action, pending] = useActionState(
    addComment.bind(null, postId),
    { error: null } as FormState
  );

  return (
    <form action={action} className="mt-4">
      <div className="flex gap-2">
        <input
          name="body"
          placeholder="댓글을 입력하세요"
          required
          maxLength={300}
          className="min-w-0 flex-1 rounded-full border border-gray-300 px-4 py-3"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-black px-5 font-bold text-white disabled:opacity-50"
        >
          {pending ? "..." : "등록"}
        </button>
      </div>
      {state.error && <p className="mt-2 text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
