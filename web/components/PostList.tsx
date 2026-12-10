import Link from "next/link";
import { BoardTag } from "@/components/BoardTag";
import type { PostRow } from "@/lib/queries";
import { TimeAgo } from "@/components/TimeAgo";
import { NewBadge } from "@/components/NewBadge";
import { ProvCode } from "@/components/ProvCode";
import { LiveViewCount, LiveViewsProvider } from "@/components/LiveViews";

type Item = PostRow & { prov?: string };

// 가격이 의미 있는 게시판 (이 게시판 목록에서만 가격 칸을 보여 줌)
export const PRICE_BOARDS = ["market", "rent", "homestay"];

// PC 표의 칸 너비. 가격 칸은 가격 게시판에서만
const COLS = "lg:grid-cols-[1fr_110px_76px_52px_56px]";
const COLS_PRICE = "lg:grid-cols-[1fr_100px_110px_76px_52px_56px]";

// 글 목록. PC에서는 표(제목·[가격]·글쓴이·날짜·좋아요·조회), 휴대폰에서는 두 줄짜리 목록.
// 제목 줄에는 지역 약자·게시판 태그·제목·N·댓글 수만 두어 제목이 넉넉하게 보이게 함
export function PostList({
  posts,
  showBoard,
  showProv = false,
  showPrice = false,
}: {
  posts: Item[];
  showBoard: boolean;
  showProv?: boolean;
  showPrice?: boolean;
}) {
  const cols = showPrice ? COLS_PRICE : COLS;
  return (
    <div>
      {/* 표 머리: PC에서만 */}
      <div className={`hidden border-b border-frost bg-snow px-4 py-2 text-[13px] text-fog lg:grid ${cols}`}>
        <span>제목</span>
        {showPrice && <span className="text-right pr-4">가격</span>}
        <span>글쓴이</span>
        <span>날짜</span>
        <span className="text-right">좋아요</span>
        <span className="text-right">조회</span>
      </div>

      <LiveViewsProvider ids={posts.map((p) => p.id)}>
        <ul>
          {posts.map((p) => (
            <PostItem key={p.id} post={p} showBoard={showBoard} showProv={showProv} showPrice={showPrice} cols={cols} />
          ))}
        </ul>
      </LiveViewsProvider>
    </div>
  );
}

function PostItem({
  post: p,
  showBoard,
  showProv,
  showPrice,
  cols,
}: {
  post: Item;
  showBoard: boolean;
  showProv: boolean;
  showPrice: boolean;
  cols: string;
}) {
  const commentCount = p.comments[0]?.count ?? 0;
  const likeCount = p.likes?.[0]?.count ?? 0; // 댓글 수는 제목 옆 빨간 숫자, 좋아요는 메타 줄(PC는 표 칸)
  const nickname = p.author?.nickname ?? "알 수 없음";
  const price = showPrice && p.price ? p.price : null;

  return (
    <li data-author={p.author_id} className="border-b border-frost last:border-b-0">
      <Link href={`/post/${p.id}`} className={`block px-4 py-2.5 hover:bg-snow lg:grid lg:items-center ${cols}`}>
        {/* 제목 줄 */}
        <span className="flex min-w-0 items-center gap-1.5">
          {showProv && p.prov && <ProvCode code={p.prov} />}
          {showBoard && <BoardTag board={p.board} />}
          <span className="truncate text-[15px]">{p.title}</span>
          {commentCount > 0 && <span className="ml-0.5 shrink-0 text-[13px] font-semibold text-maple">{commentCount}</span>}
          <NewBadge iso={p.created_at} />
        </span>

        {/* PC: 가격 칸 */}
        {showPrice && <span className="hidden pr-4 text-right text-[14px] font-semibold lg:block">{price ?? ""}</span>}

        {/* 휴대폰: 둘째 줄(가격이 있으면 맨 앞) / PC: 표 칸 */}
        {/* 글쓴이는 진한 회색, 좋아요·조회는 휴대폰에서 글자 대신 작은 그림 + 숫자 (앱과 같음) */}
        <span className="mt-1 flex items-center gap-3 text-[13px] text-mist lg:contents">
          {price && <span className="font-semibold text-slate lg:hidden">{price}</span>}
          <span className="max-w-36 truncate font-medium text-fog lg:max-w-none lg:text-[14px] lg:font-normal">{nickname}</span>
          <span className="lg:text-[13px]">
            <TimeAgo iso={p.created_at} />
          </span>
          {/* 좋아요: 휴대폰은 1 이상일 때만, PC는 표 칸이라 항상 */}
          <span aria-label={`좋아요 ${likeCount}`} className={`items-center gap-[3px] lg:block lg:text-right lg:text-[13px] ${likeCount > 0 ? "flex" : "hidden"}`}>
            <HeartIcon />
            {likeCount}
          </span>
          <span aria-label="조회" className="flex items-center gap-[3px] lg:block lg:text-right lg:text-[13px]">
            <EyeIcon />
            <LiveViewCount id={p.id} initial={p.views} />
          </span>
        </span>
      </Link>
    </li>
  );
}

// 휴대폰 목록의 좋아요·조회 그림 (PC는 표 머리에 "좋아요" "조회" 글자가 있어 숨김)
function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[13px] w-[13px] lg:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[14px] w-[14px] lg:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}
