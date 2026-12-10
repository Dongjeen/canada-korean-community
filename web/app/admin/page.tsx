import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TimeAgo } from "@/components/TimeAgo";
import { ConfirmButton } from "@/components/ConfirmButton";
import { closeReports, hideTarget, unhideTarget } from "./actions";

type ReportRow = {
  id: number;
  target_type: "post" | "comment" | "message";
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
  link: string | null; // 쪽지는 대화방을 관리자에게 열지 않으므로 링크 없음
};

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6 sm:pt-5">
      <div className="max-w-3xl -mx-4 bg-paper px-4 py-4 sm:mx-0 sm:rounded-xl sm:px-6 sm:py-5">
      <Link href="/me" className="text-[14px] font-semibold text-fog hover:text-slate">내 정보로</Link>
      <h1 className="mt-1 text-[22px] font-semibold">신고 처리</h1>
      <p className="mb-6 mt-1 text-[14px] text-fog">같은 글·댓글에 들어온 신고는 하나로 묶어서 보여 줘요.</p>
      <Suspense fallback={<div className="h-48 rounded-lg border border-line " aria-busy="true" />}>
        <AdminContent />
      </Suspense>
      </div>
    </main>
  );
}

async function AdminContent() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect("/login?next=%2Fadmin");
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
  const messageIds = [...new Set(reports.filter((r) => r.target_type === "message").map((r) => r.target_id))];

  // 쪽지는 신고된 것만 관리자에게 보임 (RLS)
  const [postsRes, commentsRes, messagesRes] = await Promise.all([
    postIds.length
      ? supabase.from("posts").select("id, title, body, is_hidden, author:profiles!posts_author_id_fkey(nickname)").in("id", postIds)
      : Promise.resolve({ data: [] }),
    commentIds.length
      ? supabase.from("comments").select("id, body, is_hidden, post_id, author:profiles!comments_author_id_fkey(nickname)").in("id", commentIds)
      : Promise.resolve({ data: [] }),
    messageIds.length
      ? supabase.from("messages").select("id, body, is_hidden, sender:profiles!messages_sender_id_fkey(nickname)").in("id", messageIds)
      : Promise.resolve({ data: [] }),
  ]);

  const targets = new Map<string, Target>();
  for (const p of (postsRes.data ?? []) as unknown as { id: number; title: string; body: string; is_hidden: boolean; author: { nickname: string } | null }[]) {
    targets.set(`post:${p.id}`, { title: p.title, body: p.body, isHidden: p.is_hidden, author: p.author?.nickname ?? "?", link: `/post/${p.id}` });
  }
  for (const c of (commentsRes.data ?? []) as unknown as { id: number; body: string; is_hidden: boolean; post_id: number; author: { nickname: string } | null }[]) {
    targets.set(`comment:${c.id}`, { title: "댓글", body: c.body, isHidden: c.is_hidden, author: c.author?.nickname ?? "?", link: `/post/${c.post_id}` });
  }

  for (const m of (messagesRes.data ?? []) as unknown as { id: number; body: string; is_hidden: boolean; sender: { nickname: string } | null }[]) {
    targets.set(`message:${m.id}`, { title: "쪽지", body: m.body, isHidden: m.is_hidden, author: m.sender?.nickname ?? "?", link: null });
  }

  // 3) 대상별로 신고 묶기
  const groups = new Map<string, ReportRow[]>();
  for (const r of reports) {
    const key = `${r.target_type}:${r.target_id}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  if (groups.size === 0) {
    return <p className="rounded-lg border border-dashed border-line py-14 text-center text-fog">처리할 신고가 없어요.</p>;
  }

  return (
    <ul className="space-y-4">
      {[...groups.entries()].map(([key, list]) => {
        const [type, idStr] = key.split(":") as ["post" | "comment" | "message", string];
        const targetId = Number(idStr);
        const t = targets.get(key);

        return (
          <li key={key} className="rounded-lg border border-line p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-[13px] font-medium">
              <span className="rounded-full bg-maple px-2.5 py-1 text-white">신고 {list.length}건</span>
              <span className="text-fog">{type === "post" ? "글" : type === "comment" ? "댓글" : "쪽지"}</span>
              <span className="text-fog">작성자 {t?.author ?? "?"}</span>
              {t?.isHidden && <span className="rounded-full bg-slate px-2.5 py-1 text-white">숨김 상태</span>}
            </div>

            {t?.link ? (
              <Link href={t.link} className="block rounded-lg bg-snow p-4 hover:bg-frost/50">
                <p className="font-medium">{t.title}</p>
                <p className="mt-0.5 line-clamp-3 text-[14px] text-fog">{t.body}</p>
              </Link>
            ) : t ? (
              <div className="rounded-lg bg-snow p-4">
                <p className="font-medium">{t.title}</p>
                <p className="mt-0.5 whitespace-pre-wrap text-[14px] text-fog">{t.body}</p>
              </div>
            ) : (
              <p className="rounded-lg bg-snow p-4 text-[14px] text-fog">이미 삭제된 대상이에요.</p>
            )}

            <ul className="mt-3 space-y-1 text-[14px]">
              {list.map((r) => (
                <li key={r.id}>
                  <span className="font-medium">{r.reason}</span>
                  <span className="ml-2 text-[13px] text-fog">{r.reporter?.nickname ?? "?"}</span>
                  <span className="ml-2 text-[13px] text-fog"><TimeAgo iso={r.created_at} /></span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex gap-2">
              {t && !t.isHidden && (
                <form action={hideTarget.bind(null, type, targetId)} className="flex-1">
                  <ConfirmButton message="이 내용을 숨길까요?" className="w-full rounded-full bg-maple py-2.5 text-[14px] font-medium text-white hover:bg-maple-dark">
                    숨기기
                  </ConfirmButton>
                </form>
              )}
              {t?.isHidden && (
                <form action={unhideTarget.bind(null, type, targetId)} className="flex-1">
                  <button type="submit" className="w-full rounded-full border border-line py-2.5 text-[14px] font-semibold hover:border-slate">
                    숨김 해제
                  </button>
                </form>
              )}
              <form action={closeReports.bind(null, type, targetId, t?.isHidden ? "resolved" : "rejected")} className="flex-1">
                <button type="submit" className="w-full rounded-full border border-line py-2.5 text-[14px] font-semibold hover:border-slate">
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
