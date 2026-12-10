import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BOARDS, findProvince, isBoardId } from "@/lib/constants";
import { getBoardData } from "@/lib/queries";
import { BlockedStyle } from "@/components/BlockedStyle";
import { PostList } from "@/components/PostList";

type Params = Promise<{ prov: string; board?: string }>;

// 지역·게시판 목록은 빌드할 때 미리 만들어 두는(캐시된) 데이터라 Suspense 없이 바로 그림.
export async function BoardPage({ params }: { params: Params }) {
  const { prov: slug, board: boardParam } = await params;

  // URL 검사: 없는 지역이나 게시판이면 404
  const prov = findProvince(slug);
  if (!prov) notFound();
  const board = boardParam ?? "all";
  if (board !== "all" && !isBoardId(board)) notFound();

  // 캐시된 목록 (모든 방문자 공통). 글이 바뀌면 서버 액션이 캐시를 비움
  const { posts, counts, total } = await getBoardData(prov.code, board);

  const writeHref = `/${prov.slug}/write${board === "all" ? "" : `?board=${board}`}`;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>

      {/* 지역 이름 + 글쓰기: 지역 색 띠 */}
      <div className="flex items-center justify-between gap-4 rounded-lg px-5 py-4" style={{ backgroundColor: prov.bg }}>
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-[22px] font-semibold" style={{ color: prov.acc }}>
              {prov.name}
            </h1>
            <Link href="/" className="text-[14px] text-slate/60 underline-offset-4 hover:text-slate hover:underline">
              지역 변경
            </Link>
          </div>
          <p className="text-[14px] text-slate/60">{prov.cities}</p>
        </div>
        <Link
          href={writeHref}
          className="shrink-0 rounded-md bg-maple px-4 py-2 text-[15px] font-medium text-white hover:bg-maple-dark"
        >
          글쓰기
        </Link>
      </div>

      {/* 게시판 탭 */}
      <nav aria-label="게시판" className="no-scrollbar -mx-4 mt-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-1 border-b border-frost">
          <BoardTab href={`/${prov.slug}`} active={board === "all"} label="전체" count={total} color="#24262b" />
          {BOARDS.map((b) => (
            <BoardTab key={b.id} href={`/${prov.slug}/${b.id}`} active={board === b.id} label={b.name} count={counts[b.id] ?? 0} color={b.color} />
          ))}
        </ul>
      </nav>

      <div className="mt-6">
        {posts.length === 0 ? (
          <div className="border-t border-slate py-16 text-center">
            <p className="text-[15px] text-fog">이 게시판에는 아직 글이 없어요.</p>
            <Link href={writeHref} className="mt-3 inline-block text-[15px] font-medium text-maple hover:underline">
              첫 글 쓰기
            </Link>
          </div>
        ) : (
          <PostList posts={posts} showBoard={board === "all"} />
        )}
      </div>
    </main>
  );
}

function BoardTab({ href, active, label, count, color }: { href: string; active: boolean; label: string; count: number; color: string }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-[15px] ${
          active ? "font-semibold" : "border-transparent text-fog hover:text-slate"
        }`}
        style={active ? { borderColor: color, color } : undefined}
      >
        {label}
        <span className={`text-[12px] ${active ? "opacity-70" : "text-mist"}`}>{count}</span>
      </Link>
    </li>
  );
}
