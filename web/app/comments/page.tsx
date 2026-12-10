import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getRecentComments } from "@/lib/queries";
import { Panel, PanelHead } from "@/components/Panel";
import { ProvCode } from "@/components/ProvCode";
import { TimeAgo } from "@/components/TimeAgo";
import { BlockedStyle } from "@/components/BlockedStyle";

export const metadata: Metadata = { title: "최근 댓글", alternates: { canonical: "/comments" } };

// 홈 "최근 댓글" 상자의 더보기: 캐나다 전체에서 최근 달린 댓글 50개 (모두에게 같음 → 캐시)
export default async function CommentsPage() {
  const comments = await getRecentComments(50);
  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6 sm:pt-5">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>
      <div className="max-w-3xl">
        <Panel className="overflow-hidden">
          <PanelHead title="최근 댓글" />
          {comments.length === 0 ? (
            <p className="py-14 text-center text-[15px] text-fog">아직 댓글이 없어요.</p>
          ) : (
            <ul>
              {comments.map((c) => (
                <li key={c.id} data-author={c.author_id} className="border-b border-frost last:border-b-0">
                  <Link href={c.post ? `/post/${c.post.id}` : "#"} className="block px-4 py-3 hover:bg-snow">
                    <span className="block text-[15px] leading-relaxed">{c.body}</span>
                    <span className="mt-1 flex min-w-0 items-center gap-3 text-[13px] text-mist">
                      <span className="shrink-0 font-medium text-fog">{c.author?.nickname ?? "알 수 없음"}</span>
                      <span className="shrink-0">
                        <TimeAgo iso={c.created_at} />
                      </span>
                      {c.post && <ProvCode code={c.post.prov} className="shrink-0 text-[12px]" />}
                      <span className="truncate">{c.post?.title}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </main>
  );
}
