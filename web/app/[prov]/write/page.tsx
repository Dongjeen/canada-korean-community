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
    <main className="mx-auto max-w-md px-4 py-6">
      <Suspense fallback={<p className="py-10 text-center text-gray-400">불러오는 중...</p>}>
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
      <Link href={`/${prov.slug}`} className="text-sm text-gray-500">← {prov.name} 게시판</Link>
      <h1 className="mb-5 mt-3 text-2xl font-black">글쓰기 · {prov.name}</h1>
      <WriteForm provSlug={prov.slug} defaultBoard={defaultBoard} />
    </>
  );
}
