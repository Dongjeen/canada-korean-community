import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BOARDS, boardName, findProvince, isBoardId } from "@/lib/constants";
import { timeAgo } from "@/lib/time";

type Params = Promise<{ prov: string; board?: string }>;

type PostRow = {
  id: number;
  board: string;
  title: string;
  body: string;
  price: string | null;
  views: number;
  created_at: string;
  author: { nickname: string } | null;
  likes: { count: number }[];
  comments: { count: number }[];
};

// 정적인 틀은 바로 그리고, DB가 필요한 부분만 Suspense로 스트리밍
export function BoardPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
      <Suspense fallback={<FeedSkeleton />}>
        <BoardContent params={params} />
      </Suspense>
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

  const supabase = await createClient();

  // 2) 글 목록 (작성자 닉네임, 좋아요·댓글 수를 한 번에)
  let postsQuery = supabase
    .from("posts")
    .select(
      "id, board, title, body, price, views, created_at, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)"
    )
    .eq("prov", prov.code)
    .order("created_at", { ascending: false })
    .limit(50);
  if (board !== "all") postsQuery = postsQuery.eq("board", board);

  // 3) 게시판별 글 개수 (board 칼럼만)
  const countsQuery = supabase.from("posts").select("board").eq("prov", prov.code);

  const [postsResult, countsResult] = await Promise.all([postsQuery, countsQuery]);

  const posts = (postsResult.data ?? []) as unknown as PostRow[];
  const counts: Record<string, number> = {};
  for (const row of countsResult.data ?? []) {
    counts[row.board] = (counts[row.board] ?? 0) + 1;
  }
  const total = countsResult.data?.length ?? 0;

  const current = board === "all" ? { name: "전체 글", desc: "모든 게시판의 최신 글" } : BOARDS.find((b) => b.id === board)!;
  const writeHref = `/${prov.slug}/write${board === "all" ? "" : `?board=${board}`}`;

  return (
    <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-10">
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

        {postsResult.error ? (
          <p className="rounded-2xl border border-frost bg-paper px-6 py-12 text-center text-maple">
            글을 불러오지 못했어요. 잠시 후 새로고침해 주세요.
          </p>
        ) : posts.length === 0 ? (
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
    <li>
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
            <span>{timeAgo(p.created_at)}</span>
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

function FeedSkeleton() {
  return (
    <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-10" aria-busy="true">
      <div className="space-y-2">
        <div className="h-4 w-20 rounded bg-frost/70" />
        <div className="h-7 w-32 rounded bg-frost/70" />
      </div>
      <div className="mt-6 h-96 rounded-2xl border border-frost bg-paper lg:mt-0" />
    </div>
  );
}
