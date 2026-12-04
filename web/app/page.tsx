import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">캐나다 한인 커뮤니티</h1>
      <Suspense fallback={<p className="mt-4 text-gray-500">DB 확인 중...</p>}>
        <DbStatus />
      </Suspense>
    </main>
  );
}

async function DbStatus() {
  const supabase = await createClient();

  const { count, error } = await supabase
    .from("posts")
    .select("*", { count: "exact", head: true });

  if (error) {
    return <p className="mt-4 text-red-600">연결 실패: {error.message}</p>;
  }
  return <p className="mt-4 text-green-700">DB 연결 성공 — 게시글 {count}개</p>;
}