import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { findProvince, isBoardId } from "@/lib/constants";
import { WriteForm } from "@/components/WriteForm";

type Params = Promise<{ prov: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// /ab/write?board=rent → 앨버타에 글쓰기 (렌트 게시판 선택된 상태)
export default function WritePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
      <Suspense fallback={<div className="h-96 rounded-2xl border border-frost bg-paper" aria-busy="true" />}>
        <WriteContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function WriteContent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { prov: slug } = await params;
  const { board } = await searchParams;

  const prov = findProvince(slug);
  if (!prov) notFound();

  // 글쓰기는 로그인한 사람만
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");

  const defaultBoard = typeof board === "string" && isBoardId(board) ? board : "free";

  return (
    <>
      <Link href={`/${prov.slug}`} className="text-sm font-semibold text-fog hover:text-slate">
        {prov.name} 게시판으로
      </Link>
      <div className="mt-4 rounded-2xl border border-frost bg-paper px-5 py-7 sm:px-10 sm:py-10">
        <h1 className="mb-7 text-2xl font-extrabold tracking-tight">{prov.name}에 글쓰기</h1>
        <WriteForm provSlug={prov.slug} defaultBoard={defaultBoard} />
      </div>
    </>
  );
}
