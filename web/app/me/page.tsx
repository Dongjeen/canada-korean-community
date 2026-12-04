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
    <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-10">
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight">내 정보</h1>
      <Suspense fallback={<div className="h-48 rounded-2xl border border-frost bg-paper" aria-busy="true" />}>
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
      <div className="rounded-2xl border border-frost bg-paper px-5 py-5 sm:px-6">
        <p className="text-lg font-extrabold">{(claims.user_metadata?.nickname as string) ?? "회원"}</p>
        <p className="text-sm text-fog">{claims.email}</p>
        {isAdmin && (
          <Link href="/admin" className="mt-4 inline-block rounded-full bg-slate px-4 py-2 text-sm font-bold text-white hover:bg-slate/85">
            신고 처리하기
          </Link>
        )}
      </div>

      <h2 className="mb-2 mt-8 font-extrabold">
        차단한 사용자 <span className="text-fog">{blocks.length}</span>
      </h2>
      <ul className="divide-y divide-frost overflow-hidden rounded-2xl border border-frost bg-paper">
        {blocks.length === 0 && <li className="px-5 py-8 text-center text-sm text-fog">차단한 사용자가 없어요.</li>}
        {blocks.map((b) => (
          <li key={b.blocked_id} className="flex items-center px-5 py-3.5">
            <span className="flex-1 font-semibold">{b.blocked?.nickname ?? "알 수 없음"}</span>
            <form action={unblockUser.bind(null, b.blocked_id)}>
              <button type="submit" className="rounded-full border border-frost px-3 py-1.5 text-xs font-semibold hover:border-slate">
                차단 해제
              </button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
