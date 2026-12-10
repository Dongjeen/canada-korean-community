"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { LatestPost, PostRow } from "@/lib/queries";
import { PostList } from "@/components/PostList";

// 게시판 목록 + 정렬·기간 필터 + 페이지 번호.
// 글은 서버에서 최신 300개까지 받아 두고(캐시), 고르기·나누기는 브라우저에서 바로 함 → 누르자마자 바뀜.
// 상태는 주소(?sort=views&period=week&page=2)에 남겨서 뒤로 가기·링크 공유가 그대로 됨.
export const PAGE_SIZE = 20;

const SORTS = [
  { id: "latest", name: "최신순" },
  { id: "views", name: "조회순" },
  { id: "comments", name: "댓글순" },
  { id: "likes", name: "좋아요순" },
] as const;
const PERIODS = [
  { id: "all", name: "전체 기간", days: 0 },
  { id: "day", name: "오늘", days: 1 },
  { id: "week", name: "1주일", days: 7 },
  { id: "month", name: "1개월", days: 30 },
] as const;

type Item = PostRow | LatestPost;

export function BoardList({
  posts,
  showBoard,
  showPrice = false,
  showProv = false,
  searchHref,
}: {
  posts: Item[];
  showBoard: boolean;
  showProv?: boolean; // 캐나다 전체 목록에서 지역 약자(AB·BC…)를 보여 줌
  showPrice?: boolean;
  searchHref: string; // 이 게시판에서 검색할 때 보낼 /search?... 주소 (q 앞부분)
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [now] = useState(() => Date.now()); // 기간 필터 기준 시각 (화면을 처음 그린 때)

  const sort = SORTS.some((s) => s.id === params.get("sort")) ? params.get("sort")! : "latest";
  const period = PERIODS.find((p) => p.id === params.get("period")) ?? PERIODS[0];

  // 1) 기간 2) 정렬
  let list = period.days ? posts.filter((p) => now - new Date(p.created_at).getTime() < period.days * 86_400_000) : [...posts];
  const count = (p: Item, key: "comments" | "likes") => p[key]?.[0]?.count ?? 0;
  if (sort === "views") list.sort((a, b) => b.views - a.views);
  if (sort === "comments") list.sort((a, b) => count(b, "comments") - count(a, "comments"));
  if (sort === "likes") list.sort((a, b) => count(b, "likes") - count(a, "likes"));

  // 3) 페이지 나누기
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number(params.get("page")) || 1));
  list = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // 주소의 ?값만 바꿔서 이동 (페이지를 바꾸면 목록 맨 위로, 필터를 바꾸면 1쪽으로)
  function hrefWith(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === "" || (k === "sort" && v === "latest") || (k === "period" && v === "all") || (k === "page" && v === "1")) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div id="list">
      <div className="flex flex-wrap items-center gap-2 border-b border-frost px-4 py-2.5">
        <div role="radiogroup" aria-label="정렬" className="flex rounded-lg bg-canvas p-0.5">
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={sort === s.id}
              onClick={() => router.replace(hrefWith({ sort: s.id, page: null }), { scroll: false })}
              className={`rounded-md px-2.5 py-1 text-[13.5px] ${sort === s.id ? "bg-paper font-medium text-slate shadow-[0_0_0_1px_var(--color-line)]" : "text-fog hover:text-slate"}`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <select
          aria-label="기간"
          value={period.id}
          onChange={(e) => router.replace(hrefWith({ period: e.target.value, page: null }), { scroll: false })}
          className="h-8 rounded-lg border border-line bg-paper px-2 text-[13.5px] text-slate"
        >
          {PERIODS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <form action="/search" role="search" className="w-full sm:ml-auto sm:w-auto">
          {Array.from(new URLSearchParams(searchHref.split("?")[1] ?? "")).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <input
            name="q"
            placeholder="이 게시판에서 검색"
            aria-label="이 게시판에서 검색"
            maxLength={40}
            className="h-9 w-full rounded-lg border border-line bg-paper px-2.5 text-[14px] outline-none placeholder:text-mist focus:border-slate sm:h-8 sm:w-44 sm:text-[13.5px]"
          />
        </form>
      </div>

      {list.length === 0 ? (
        <p className="py-12 text-center text-[15px] text-fog">조건에 맞는 글이 없어요.</p>
      ) : (
        <PostList posts={list} showBoard={showBoard} showProv={showProv} showPrice={showPrice} />
      )}

      {pages > 1 && <Pager page={page} pages={pages} hrefFor={(n) => hrefWith({ page: String(n) })} />}
    </div>
  );
}

// 페이지 번호: 한 번에 5개씩 (1~5, 6~10 ...). 이전/다음은 묶음 단위로 이동
export function Pager({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (n: number) => string }) {
  const start = Math.floor((page - 1) / 5) * 5 + 1;
  const end = Math.min(pages, start + 4);
  const nums = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const btn = "flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-[14px]";
  return (
    <nav aria-label="페이지" className="flex items-center justify-center gap-1 border-t border-frost px-4 py-3">
      {start > 1 ? (
        <Link href={hrefFor(start - 1)} className={`${btn} font-medium text-slate hover:bg-snow`}>
          이전
        </Link>
      ) : (
        <span aria-disabled="true" className={`${btn} cursor-default text-mist`}>이전</span>
      )}
      {nums.map((n) => (
        <Link
          key={n}
          href={hrefFor(n)}
          aria-current={n === page ? "page" : undefined}
          className={`${btn} ${n === page ? "bg-slate font-semibold text-white" : "text-slate hover:bg-snow"}`}
        >
          {n}
        </Link>
      ))}
      {end < pages ? (
        <Link href={hrefFor(end + 1)} className={`${btn} font-medium text-slate hover:bg-snow`}>
          다음
        </Link>
      ) : (
        <span aria-disabled="true" className={`${btn} cursor-default text-mist`}>다음</span>
      )}
    </nav>
  );
}
