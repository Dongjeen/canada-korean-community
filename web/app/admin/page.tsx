import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { ConfirmButton } from "@/components/ConfirmButton";
import { closeReports, hideTarget, unhideTarget } from "./actions";

type ReportRow = {
  id: number;
  target_type: "post" | "comment";
  target_id: number;
  reason: string;
  created_at: string;
  reporter: { nickname: string } | null;
};

type Target = {
  title: string;
  body: string;
  isHidden: boolean;
  author: string;
  link: string;
};

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <Link href="/me" className="text-sm text-gray-500">← 내 정보</Link>
      <h1 className="mb-1 mt-3 text-2xl font-black">신고 처리</h1>
      <p className="mb-5 text-sm text-gray-500">같은 글·댓글에 들어온 신고는 하나로 묶어서 보여 줘요.</p>
      <Suspense fallback={<p className="py-10 text-center text-gray-400">불러오는 중...</p>}>
        <AdminContent />
      </Suspense>
    </main>
  );
}

async function AdminContent() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) redirect("/");

  // 1) 처리 안 된 신고
  const { data } = await supabase
    .from("reports")
    .select("id, target_type, target_id, reason, created_at, reporter:profiles!reports_reporter_id_fkey(nickname)")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(200);
  const reports = (data ?? []) as unknown as ReportRow[];

  // 2) 신고 대상(글·댓글)을 한 번에 조회 — 관리자는 숨긴 것도 RLS상 볼 수 있음
  const postIds = [...new Set(reports.filter((r) => r.target_type === "post").map((r) => r.target_id))];
  const commentIds = [...new Set(reports.filter((r) => r.target_type === "comment").map((r) => r.target_id))];

  const [postsRes, commentsRes] = await Promise.all([
    postIds.length
      ? supabase.from("posts").select("id, title, body, is_hidden, author:profiles!posts_author_id_fkey(nickname)").in("id", postIds)
      : Promise.resolve({ data: [] }),
    commentIds.length
      ? supabase.from("comments").select("id, body, is_hidden, post_id, author:profiles!comments_author_id_fkey(nickname)").in("id", commentIds)
      : Promise.resolve({ data: [] }),
  ]);

  const targets = new Map<string, Target>();
  for (const p of (postsRes.data ?? []) as unknown as { id: number; title: string; body: string; is_hidden: boolean; author: { nickname: string } | null }[]) {
    targets.set(`post:${p.id}`, { title: p.title, body: p.body, isHidden: p.is_hidden, author: p.author?.nickname ?? "?", link: `/post/${p.id}` });
  }
  for (const c of (commentsRes.data ?? []) as unknown as { id: number; body: string; is_hidden: boolean; post_id: number; author: { nickname: string } | null }[]) {
    targets.set(`comment:${c.id}`, { title: "댓글", body: c.body, isHidden: c.is_hidden, author: c.author?.nickname ?? "?", link: `/post/${c.post_id}` });
  }

  // 3) 대상별로 신고 묶기
  const groups = new Map<string, ReportRow[]>();
  for (const r of reports) {
    const key = `${r.target_type}:${r.target_id}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  if (groups.size === 0) {
    return <p className="rounded-2xl border border-dashed border-gray-300 py-12 text-center text-gray-500">처리할 신고가 없어요.</p>;
  }

  return (
    <ul className="space-y-4">
      {[...groups.entries()].map(([key, list]) => {
        const [type, idStr] = key.split(":") as ["post" | "comment", string];
        const targetId = Number(idStr);
        const t = targets.get(key);

        return (
          <li key={key} className="rounded-2xl border border-gray-200 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-red-600 px-2 py-1 text-white">신고 {list.length}건</span>
              <span className="text-gray-500">{type === "post" ? "글" : "댓글"} · 작성자 {t?.author ?? "?"}</span>
              {t?.isHidden && <span className="rounded-full bg-gray-800 px-2 py-1 text-white">숨김 상태</span>}
            </div>

            {t ? (
              <Link href={t.link} className="block rounded-xl bg-gray-50 p-3">
                <p className="font-bold">{t.title}</p>
                <p className="line-clamp-3 text-sm text-gray-600">{t.body}</p>
              </Link>
            ) : (
              <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-500">이미 삭제된 대상이에요.</p>
            )}

            <ul className="mt-3 space-y-1 text-sm">
              {list.map((r) => (
                <li key={r.id} className="text-gray-700">
                  <span className="font-bold">{r.reason}</span>
                  <span className="text-gray-400"> — {r.reporter?.nickname ?? "?"} · {timeAgo(r.created_at)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex gap-2">
              {t && !t.isHidden && (
                <form action={hideTarget.bind(null, type, targetId)} className="flex-1">
                  <ConfirmButton message="이 내용을 숨길까요?" className="w-full rounded-full bg-red-600 py-2 text-sm font-bold text-white">
                    숨기기
                  </ConfirmButton>
                </form>
              )}
              {t?.isHidden && (
                <form action={unhideTarget.bind(null, type, targetId)} className="flex-1">
                  <button type="submit" className="w-full rounded-full border border-gray-300 py-2 text-sm">
                    숨김 해제
                  </button>
                </form>
              )}
              <form action={closeReports.bind(null, type, targetId, t?.isHidden ? "resolved" : "rejected")} className="flex-1">
                <button type="submit" className="w-full rounded-full border border-gray-300 py-2 text-sm">
                  {t?.isHidden ? "처리 완료" : "문제없음 (반려)"}
                </button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
