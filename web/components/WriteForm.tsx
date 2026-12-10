"use client";

import { useActionState } from "react";
import { createPost, type FormState } from "@/app/post/actions";
import { BOARDS, PROVINCES } from "@/lib/constants";

const field = "w-full rounded-lg border border-line px-3.5 text-[16px] placeholder:text-mist focus:border-slate focus:outline-none";

export function WriteForm({ provSlug, defaultBoard }: { provSlug: string; defaultBoard: string }) {
  const [state, action, pending] = useActionState(createPost, { error: null } as FormState);

  return (
    <form action={action} className="space-y-5">
      {/* 캐나다 전체(/all)에서 글쓰기를 누르면 지역을 고르게 함 */}
      {provSlug === "all" ? (
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-medium">지역</span>
          <select name="prov" required defaultValue="" className={`${field} h-12 bg-paper`}>
            <option value="" disabled>
              지역 선택
            </option>
            {PROVINCES.map((p) => (
              <option key={p.slug} value={p.slug}>{p.name}</option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="prov" value={provSlug} />
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-medium">게시판</span>
          <select name="board" defaultValue={defaultBoard} className={`${field} h-12 bg-paper`}>
            {BOARDS.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-medium">
            가격 <span className="font-normal text-mist">선택</span>
          </span>
          <input name="price" maxLength={30} placeholder="$380, $1,650/월, 무료나눔" className={`${field} h-12`} />
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[14px] font-medium">제목</span>
        <input name="title" required maxLength={80} className={`${field} h-12`} />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[14px] font-medium">내용</span>
        <textarea name="body" required maxLength={2000} rows={12} className={`${field} py-3 leading-7`} />
      </label>

      {state.error && <p className="text-[14px] text-maple">{state.error}</p>}

      <div className="flex justify-end border-t border-frost pt-5">
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-md bg-maple px-6 text-[15px] font-medium text-white hover:bg-maple-dark disabled:opacity-50"
        >
          {pending ? "올리는 중" : "글 올리기"}
        </button>
      </div>
    </form>
  );
}
