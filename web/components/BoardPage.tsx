import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBoardData, type PostRow } from "@/lib/queries";
import { BlockedStyle } from "@/components/BlockedStyle";
import { BOARDS, boardName, findProvince, isBoardId } from "@/lib/constants";
import { TimeAgo } from "@/components/TimeAgo";

type Params = Promise<{ prov: string; board?: string }>;


// 지역·게시판 목록은 빌드할 때 미리 만들어 두는(캐시된) 데이터라 Suspense 없이 바로 그림.
// 로딩 뼈대를 거치지 않으니 클릭하면 새 목록이 바로 보임.
export async function BoardPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
      <BoardContent params={params} />
    </div>
  );
}

async function BoardContent({ params }: { params: Params }) {
  const { prov: slug, board: boardParam } = await params;

  // 1) URL 검사: 없는 지역이나 게시판이면 404
  const prov = findProvince(slug);
  if (!prov) notFound();
  const board = boardParam ?? "all";
  if (board !== "all" && !isBoardId(board)) notFound();

  // 캐시된 목록 (모든 방문자 공통). 글이 바뀌면 서버 액션이 캐시를 비움
  const { posts, counts, total } = await getBoardData(prov.code, board);

  const current = board === "all" ? { name: "전체 글", desc: "모든 게시판의 최신 글" } : BOARDS.find((b) => b.id === board)!;
  const writeHref = `/${prov.slug}/write${board === "all" ? "" : `?board=${board}`}`;

  return (
    <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-10">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>
      {/* 왼쪽: 지역 정보 + 게시판 메뉴 (모바일에서는 위쪽 가로 스크롤) */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Link href="/" className="text-sm font-semibold text-fog hover:text-slate">
          지역 바꾸기
        </Link>
        <p className="mt-1 text-2xl font-extrabold tracking-tight">{prov.name}</p>
        <p className="text-sm text-fog">{prov.cities}</p>

        <nav
          aria-label="게시판"
          className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:mt-7 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0"
        >
          <BoardLink href={`/${prov.slug}`} active={board === "all"} label="전체" count={total} />
          {BOARDS.map((b) => (
            <BoardLink key={b.id} href={`/${prov.slug}/${b.id}`} active={board === b.id} label={b.name} count={counts[b.id] ?? 0} />
          ))}
        </nav>
      </aside>

      {/* 오른쪽: 글 목록 */}
      <section className="mt-6 lg:mt-0">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{current.name}</h1>
            <p className="text-sm text-fog">{current.desc}</p>
          </div>
          <Link href={writeHref} className="shrink-0 rounded-full bg-maple px-5 py-2.5 text-sm font-bold text-white hover:bg-maple-dark">
            글쓰기
          </Link>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-frost bg-paper px-6 py-14 text-center">
            <p className="font-bold">아직 글이 없어요</p>
            <p className="mt-1 text-sm text-fog">{prov.name}의 첫 글을 올려 보세요.</p>
          </div>
        ) : (
          <ul className="divide-y divide-frost overflow-hidden rounded-2xl border border-frost bg-paper">
            {posts.map((p) => (
              <PostItem key={p.id} post={p} showBoard={board === "all"} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PostItem({ post: p, showBoard }: { post: PostRow; showBoard: boolean }) {
  const commentCount = p.comments[0]?.count ?? 0;
  const likeCount = p.likes[0]?.count ?? 0;

  return (
    <li data-author={p.author_id}>
      <Link href={`/post/${p.id}`} className="flex items-start gap-4 px-5 py-4 hover:bg-snow/70 sm:px-6">
        <div className="min-w-0 flex-1">
          {showBoard && <p className="mb-0.5 text-xs font-bold text-spruce">{boardName(p.board)}</p>}
          <p className="flex items-baseline text-[17px] font-bold leading-snug">
            <span className="truncate">{p.title}</span>
            {commentCount > 0 && <span className="ml-1.5 shrink-0 text-sm font-extrabold text-maple">{commentCount}</span>}
          </p>
          <p className="mt-1 line-clamp-1 text-sm text-fog">{p.body}</p>
          <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-fog">
            <span className="font-semibold text-slate/80">{p.author?.nickname ?? "알 수 없음"}</span>
            <TimeAgo iso={p.created_at} />
            <span>조회 {p.views.toLocaleString()}</span>
            {likeCount > 0 && <span>좋아요 {likeCount}</span>}
          </p>
        </div>
        {p.price && <span className="mt-5 shrink-0 text-[15px] font-extrabold">{p.price}</span>}
      </Link>
    </li>
  );
}

function BoardLink({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex flex-none items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold lg:justify-between lg:rounded-lg lg:border-0 lg:px-3 ${
        active
          ? "border-slate bg-slate text-white lg:bg-paper lg:font-bold lg:text-slate lg:shadow-[inset_3px_0_0_var(--color-maple)]"
          : "border-frost bg-paper text-slate/80 hover:text-slate lg:bg-transparent lg:hover:bg-paper"
      }`}
    >
      <span>{label}</span>
      <span className={`text-xs ${active ? "text-white/70 lg:text-fog" : "text-fog"}`}>{count}</span>
    </Link>
  );
}
