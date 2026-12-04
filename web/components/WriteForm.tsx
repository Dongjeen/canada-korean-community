"use client";

import { useActionState } from "react";
import { createPost, type FormState } from "@/app/post/actions";
import { BOARDS } from "@/lib/constants";

const field = "w-full rounded-xl border border-frost bg-paper px-4 py-3 text-base focus:border-slate focus:outline-none";

export function WriteForm({ provSlug, defaultBoard }: { provSlug: string; defaultBoard: string }) {
  const [state, action, pending] = useActionState(createPost, { error: null } as FormState);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="prov" value={provSlug} />

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">게시판</span>
          <select name="board" defaultValue={defaultBoard} className={field}>
            {BOARDS.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">
            가격 <span className="font-normal text-fog">(선택)</span>
          </span>
          <input name="price" maxLength={30} placeholder="$380, $1,650/월, 무료나눔" className={field} />
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">제목</span>
        <input name="title" required maxLength={80} className={field} />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">내용</span>
        <textarea name="body" required maxLength={2000} rows={10} className={`${field} leading-7`} />
      </label>

      {state.error && <p className="text-sm text-maple">{state.error}</p>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-maple px-8 py-3 font-bold text-white hover:bg-maple-dark disabled:opacity-50"
        >
          {pending ? "올리는 중" : "글 올리기"}
        </button>
      </div>
    </form>
  );
}
