"use client";

import { useActionState } from "react";
import { createPost, type FormState } from "@/app/post/actions";
import { BOARDS } from "@/lib/constants";

export function WriteForm({ provSlug, defaultBoard }: { provSlug: string; defaultBoard: string }) {
  const [state, action, pending] = useActionState(createPost, { error: null } as FormState);
  const field = "w-full rounded-2xl border border-gray-300 px-4 py-3 text-base";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="prov" value={provSlug} />

      <label className="block">
        <span className="mb-1 block text-sm font-bold text-gray-700">게시판</span>
        <select name="board" defaultValue={defaultBoard} className={field}>
          {BOARDS.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold text-gray-700">제목</span>
        <input name="title" required maxLength={80} placeholder="제목을 입력하세요" className={field} />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold text-gray-700">가격 (선택)</span>
        <input name="price" maxLength={30} placeholder="예: $380, $1,650/월, 무료나눔" className={field} />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold text-gray-700">내용</span>
        <textarea name="body" required maxLength={2000} rows={8} placeholder="내용을 입력하세요" className={field} />
      </label>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-black py-3 font-bold text-white disabled:opacity-50"
      >
        {pending ? "올리는 중..." : "올리기"}
      </button>
    </form>
  );
}
