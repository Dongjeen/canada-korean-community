import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { findArea, isBoardId } from "@/lib/constants";
import { WriteForm } from "@/components/WriteForm";
import { loginHref } from "@/lib/next-path";

type Params = Promise<{ prov: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// /ab/write?board=rent → 앨버타에 글쓰기 (렌트 게시판 선택된 상태)
export default function WritePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6 sm:pt-5">
      <div className="max-w-3xl -mx-4 bg-paper px-4 py-4 sm:mx-0 sm:rounded-xl sm:px-6 sm:py-5">
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <WriteContent params={params} searchParams={searchParams} />
      </Suspense>
      </div>
    </main>
  );
}

async function WriteContent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { prov: slug } = await params;
  const { board } = await searchParams;

  const prov = findArea(slug); // all이면 글쓰기 화면에서 지역을 고름
  if (!prov) notFound();

  // 글쓰기는 로그인한 사람만
  const defaultBoard = typeof board === "string" && isBoardId(board) ? board : "free";

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    redirect(loginHref(`/${prov.slug}/write${typeof board === "string" && isBoardId(board) ? `?board=${board}` : ""}`));
  }

  return (
    <>
      <Link href={`/${prov.slug}`} className="text-[14px] text-fog hover:text-slate">
        {prov.name} 게시판
      </Link>
      <h1 className="mb-6 mt-2 border-b border-slate pb-4 text-[22px] font-semibold">글쓰기</h1>
      <WriteForm provSlug={prov.slug} defaultBoard={defaultBoard} />
    </>
  );
}
