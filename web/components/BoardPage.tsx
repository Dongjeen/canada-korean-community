import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BOARDS, boardName, findProvince, isBoardId } from "@/lib/constants";
import { timeAgo } from "@/lib/time";
import { UserMenu } from "@/components/UserMenu";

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

// 정적인 틀: 상단 바만 먼저 그리고, 나머지는 Suspense로 스트리밍
export function BoardPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-md pb-10">
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-white/90 px-4 py-3 backdrop-blur">
        <Link href="/" className="rounded-full bg-black px-4 py-2 text-sm font-bold text-white">
          ← 지역 변경
        </Link>
        <span className="flex-1" />
        <Suspense fallback={<span className="text-sm text-gray-400">...</span>}>
          <UserMenu />
        </Suspense>
      </header>
      <Suspense fallback={<p className="px-4 py-10 text-center text-gray-400">글을 불러오는 중...</p>}>
        <BoardContent params={params} />
      </Suspense>
    </main>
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

  // 2) 글 목록 쿼리 (작성자 닉네임, 좋아요·댓글 수를 한 번에)
  let postsQuery = supabase
    .from("posts")
    .select(
      "id, board, title, body, price, views, created_at, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)"
    )
    .eq("prov", prov.code)
    .order("created_at", { ascending: false })
    .limit(50);
  if (board !== "all") postsQuery = postsQuery.eq("board", board);

  // 3) 게시판별 글 개수를 세기 위한 쿼리 (board 칼럼만)
  const countsQuery = supabase.from("posts").select("board").eq("prov", prov.code);

  // 두 쿼리를 동시에 보냄
  const [postsResult, countsResult] = await Promise.all([postsQuery, countsQuery]);

  if (postsResult.error) {
    return <p className="px-4 py-10 text-center text-red-600">불러오기 실패: {postsResult.error.message}</p>;
  }

  const posts = (postsResult.data ?? []) as unknown as PostRow[];
  const counts: Record<string, number> = {};
  for (const row of countsResult.data ?? []) {
    counts[row.board] = (counts[row.board] ?? 0) + 1;
  }
  const total = countsResult.data?.length ?? 0;

  return (
    <>
      <section className="flex items-end gap-3 px-4 pt-2">
        <div className="flex-1">
          <h1 className="text-2xl font-black tracking-tight">{prov.name}</h1>
          <p className="text-sm font-semibold text-gray-500">{prov.main} 중심 · {prov.cities}</p>
        </div>
        <Link
          href={`/${prov.slug}/write${board === "all" ? "" : `?board=${board}`}`}
          className="flex-none rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white"
        >
          + 글쓰기
        </Link>
      </section>

      {/* 게시판 칩: 링크라서 URL만 바뀌고, 새로고침해도 같은 게시판이 유지됨 */}
      <nav className="flex gap-2 overflow-x-auto px-4 py-4" aria-label="게시판">
        <BoardChip href={`/${prov.slug}`} active={board === "all"} label="전체" count={total} />
        {BOARDS.map((b) => (
          <BoardChip
            key={b.id}
            href={`/${prov.slug}/${b.id}`}
            active={board === b.id}
            label={b.name}
            count={counts[b.id] ?? 0}
          />
        ))}
      </nav>

      <ul className="flex flex-col gap-3 px-4">
        {posts.length === 0 && (
          <li className="rounded-2xl border border-dashed border-gray-300 px-5 py-12 text-center text-gray-500">
            아직 올라온 글이 없어요.
          </li>
        )}
        {posts.map((p) => (
          <li key={p.id}>
            <Link href={`/post/${p.id}`} className="block rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-gray-400">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-gray-500">
              <span className="rounded-full bg-red-50 px-2 py-1 font-extrabold text-red-700">{boardName(p.board)}</span>
              <span>{p.author?.nickname ?? "알 수 없음"}</span>
              <span>·</span>
              <span>{timeAgo(p.created_at)}</span>
            </div>
            <p className="mb-1 text-lg font-extrabold leading-snug tracking-tight">{p.title}</p>
            <p className="line-clamp-2 text-sm text-gray-600">{p.body}</p>
            <div className="mt-3 flex items-center gap-3 text-xs font-semibold text-gray-500">
              <span>조회 {p.views.toLocaleString()}</span>
              <span>♥ {p.likes[0]?.count ?? 0}</span>
              <span>댓글 {p.comments[0]?.count ?? 0}</span>
              {p.price && <span className="ml-auto text-sm font-black text-red-700">{p.price}</span>}
            </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function BoardChip({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex-none rounded-full border px-4 py-2 text-sm font-bold ${
        active ? "border-black bg-black text-white" : "border-gray-200 bg-white text-gray-700"
      }`}
    >
      {label} {count}
    </Link>
  );
}
