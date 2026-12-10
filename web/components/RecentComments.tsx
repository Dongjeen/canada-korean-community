import Link from "next/link";
import { ProvCode } from "@/components/ProvCode";
import type { RecentComment } from "@/lib/queries";
import { MoreLink, Panel } from "@/components/Panel";

// 최근 댓글 상자 (게시판별 상자와 같은 모양). 댓글 내용 + 어느 글인지
export function RecentComments({ comments }: { comments: RecentComment[] }) {
  return (
    <Panel aria-label="최근 댓글" className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-frost px-4 py-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-snow text-slate">
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
            <path d="M5 5h14v10H10l-4 4v-4H5z" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 className="flex-1 text-[15px] font-semibold">최근 댓글</h2>
        <MoreLink href="/comments" label="최근 댓글 더보기" />
      </div>
      {comments.length === 0 ? (
        <p className="px-4 py-6 text-center text-[13.5px] text-mist">아직 댓글이 없어요.</p>
      ) : (
        <ul className="px-4 py-1">
          {comments.map((c) => {
            return (
              <li key={c.id} data-author={c.author_id}>
                <Link href={c.post ? `/post/${c.post.id}` : "#"} className="block py-1.5 hover:text-fog">
                  <span className="block truncate text-[14.5px]">{c.body}</span>
                  <span className="flex min-w-0 gap-2 text-[12.5px] text-mist">
                    {c.post && <ProvCode code={c.post.prov} className="text-[12px]" />}
                    <span className="truncate">{c.post?.title}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
