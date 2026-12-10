import Link from "next/link";
import type { LatestPost } from "@/lib/queries";
import { BoardIcon } from "@/components/BoardIcon";
import { NewBadge } from "@/components/NewBadge";
import { ProvCode } from "@/components/ProvCode";
import { PRICE_BOARDS } from "@/components/PostList";
import { MoreLink, Panel } from "@/components/Panel";

// 홈의 게시판별 최신 글 상자 (헤이코리안 같은 포털형). 제목 앞에 지역 이름, 뒤에 댓글 수
export function BoardBox({ board, posts }: { board: { id: string; name: string; color: string; tint: string }; posts: LatestPost[] }) {
  return (
    <Panel aria-label={`${board.name} 최신 글`} className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-frost px-4 py-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-md" style={{ backgroundColor: board.tint, color: board.color }}>
          <BoardIcon id={board.id} className="h-[18px] w-[18px]" />
        </span>
        <h2 className="flex-1 text-[15px] font-semibold">{board.name}</h2>
        <MoreLink href={`/all/${board.id}`} label={`${board.name} 더보기`} />
      </div>
      {posts.length === 0 ? (
        <p className="px-4 py-6 text-center text-[13.5px] text-mist">아직 글이 없어요.</p>
      ) : (
        <ul className="px-4 py-1">
          {posts.map((p) => {
            const comments = p.comments[0]?.count ?? 0;
            return (
              <li key={p.id} data-author={p.author_id}>
                <Link href={`/post/${p.id}`} className="flex items-center gap-2 py-1.5 text-[14.5px] hover:text-fog">
                  <ProvCode code={p.prov} />
                  <span className="truncate">{p.title}</span>
                  {comments > 0 && <span className="shrink-0 text-[12.5px] font-semibold text-maple">{comments}</span>}
                  <NewBadge iso={p.created_at} />
                  {PRICE_BOARDS.includes(board.id) && p.price && (
                    <span className="ml-auto shrink-0 pl-2 text-[13px] font-semibold">{p.price}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
