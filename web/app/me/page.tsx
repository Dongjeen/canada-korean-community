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
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6 sm:pt-5">
      <div className="max-w-2xl -mx-4 bg-paper px-4 py-4 sm:mx-0 sm:rounded-xl sm:px-6 sm:py-5">
      <h1 className="mb-5 text-[22px] font-semibold">내 정보</h1>
      <Suspense fallback={<div className="h-48 rounded-lg border border-frost " aria-busy="true" />}>
        <MeContent />
      </Suspense>
      </div>
    </main>
  );
}

async function MeContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login?next=%2Fme");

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
      <div className="rounded-lg border border-frost px-5 py-5 sm:px-6">
        <p className="text-lg font-semibold">{(claims.user_metadata?.nickname as string) ?? "회원"}</p>
        <p className="text-[14px] text-fog">{claims.email}</p>
        {isAdmin && (
          <Link href="/admin" className="mt-4 inline-block rounded-full bg-slate px-4 py-2 text-[14px] font-medium text-white hover:bg-slate/85">
            신고 처리하기
          </Link>
        )}
      </div>

      <h2 className="mb-2 mt-8 font-semibold">
        차단한 사용자 <span className="text-fog">{blocks.length}</span>
      </h2>
      <ul className="divide-y divide-frost overflow-hidden rounded-lg border border-frost ">
        {blocks.length === 0 && <li className="px-5 py-8 text-center text-[14px] text-fog">차단한 사용자가 없어요.</li>}
        {blocks.map((b) => (
          <li key={b.blocked_id} className="flex items-center px-5 py-3.5">
            <span className="flex-1 font-semibold">{b.blocked?.nickname ?? "알 수 없음"}</span>
            <form action={unblockUser.bind(null, b.blocked_id)}>
              <button type="submit" className="rounded-full border border-frost px-3 py-1.5 text-[13px] font-semibold hover:border-slate">
                차단 해제
              </button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
