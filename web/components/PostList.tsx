import Link from "next/link";
import { provinceByCode } from "@/lib/constants";
import { BoardTag } from "@/components/BoardTag";
import type { PostRow } from "@/lib/queries";
import { TimeAgo } from "@/components/TimeAgo";

type Item = PostRow & { prov?: string };

// 글 목록. PC에서는 표(제목·글쓴이·날짜·조회), 휴대폰에서는 두 줄짜리 목록.
export function PostList({
  posts,
  showBoard,
  showProv = false,
  tagColor,
}: {
  posts: Item[];
  showBoard: boolean;
  showProv?: boolean;
  tagColor?: { color: string; tint: string }; // 지역 안에서는 태그를 지역 색 하나로
}) {
  return (
    <div className="border-t border-slate">
      {/* 표 머리: PC에서만 */}
      <div className="hidden grid-cols-[1fr_110px_76px_56px] border-b border-frost bg-snow px-3 py-2 text-[13px] text-fog lg:grid">
        <span>제목</span>
        <span>글쓴이</span>
        <span>날짜</span>
        <span className="text-right">조회</span>
      </div>

      <ul>
        {posts.map((p) => (
          <PostItem key={p.id} post={p} showBoard={showBoard} showProv={showProv} tagColor={tagColor} />
        ))}
      </ul>
    </div>
  );
}

function PostItem({
  post: p,
  showBoard,
  showProv,
  tagColor,
}: {
  post: Item;
  showBoard: boolean;
  showProv: boolean;
  tagColor?: { color: string; tint: string };
}) {
  const commentCount = p.comments[0]?.count ?? 0;
  const prov = showProv && p.prov ? provinceByCode(p.prov) : undefined;
  const nickname = p.author?.nickname ?? "알 수 없음";

  return (
    <li data-author={p.author_id} className="border-b border-frost">
      <Link
        href={`/post/${p.id}`}
        className="block px-3 py-2.5 hover:bg-snow lg:grid lg:grid-cols-[1fr_110px_76px_56px] lg:items-center lg:py-2.5"
      >
        {/* 제목 줄 */}
        <span className="flex min-w-0 items-center gap-1.5">
          {prov && (
            <span className="shrink-0 text-[13px] font-medium" style={{ color: prov.acc }}>
              {prov.short}
            </span>
          )}
          {showBoard && <BoardTag board={p.board} color={tagColor?.color} tint={tagColor?.tint} />}
          <span className="truncate text-[15px]">{p.title}</span>
          {commentCount > 0 && <span className="shrink-0 text-[13px] font-semibold text-maple">{commentCount}</span>}
          {p.price && <span className="ml-auto shrink-0 pl-3 text-[14px] font-semibold lg:pr-4">{p.price}</span>}
        </span>

        {/* 휴대폰: 둘째 줄 / PC: 표 칸 */}
        <span className="mt-0.5 flex gap-2.5 text-[13px] text-mist lg:contents">
          <span className="truncate lg:text-[14px] lg:text-fog">{nickname}</span>
          <span className="lg:text-[13px]">
            <TimeAgo iso={p.created_at} />
          </span>
          <span className="lg:text-right lg:text-[13px]">
            <span className="lg:hidden">조회 </span>
            {p.views.toLocaleString()}
          </span>
        </span>
      </Link>
    </li>
  );
}
