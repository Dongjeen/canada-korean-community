import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { unblockUser } from "@/app/post/actions";

type BlockRow = {
  blocked_id: string;
  created_at: string;
  blocked: { nickname: string } | null;
};

export default function MePage() {
  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <Link href="/" className="text-sm text-gray-500">← 홈으로</Link>
      <h1 className="mb-5 mt-3 text-2xl font-black">내 정보</h1>
      <Suspense fallback={<p className="py-10 text-center text-gray-400">불러오는 중...</p>}>
        <MeContent />
      </Suspense>
    </main>
  );
}

async function MeContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");

  const [blocksRes, adminRes] = await Promise.all([
    supabase
      .from("blocks")
      .select("blocked_id, created_at, blocked:profiles!blocks_blocked_id_fkey(nickname)")
      .order("created_at", { ascending: false }),
    supabase.rpc("is_admin"),
  ]);

  const blocks = (blocksRes.data ?? []) as unknown as BlockRow[];
  const isAdmin = adminRes.data === true;

  return (
    <>
      <p className="text-sm text-gray-600">
        <span className="font-bold text-gray-900">{(claims.user_metadata?.nickname as string) ?? "회원"}</span>
        {" · "}
        {claims.email}
      </p>

      {isAdmin && (
        <Link href="/admin" className="mt-4 block rounded-2xl bg-black px-4 py-3 text-center font-bold text-white">
          관리자 페이지 · 신고 처리
        </Link>
      )}

      <h2 className="mb-2 mt-8 font-bold">차단한 사용자 {blocks.length}</h2>
      <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200">
        {blocks.length === 0 && <li className="px-4 py-6 text-center text-sm text-gray-500">차단한 사용자가 없어요.</li>}
        {blocks.map((b) => (
          <li key={b.blocked_id} className="flex items-center px-4 py-3">
            <span className="flex-1 text-sm font-bold">{b.blocked?.nickname ?? "알 수 없음"}</span>
            <form action={unblockUser.bind(null, b.blocked_id)}>
              <button type="submit" className="rounded-full border border-gray-300 px-3 py-1 text-xs">
                차단 해제
              </button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
