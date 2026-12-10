import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BOARDS, findProvince, isBoardId } from "@/lib/constants";
import { getBoardData } from "@/lib/queries";
import { getNews } from "@/lib/news";
import { BlockedStyle } from "@/components/BlockedStyle";
import { PostList } from "@/components/PostList";
import { NewsList } from "@/components/NewsList";
import { BoardIcon } from "@/components/BoardIcon";

type Params = Promise<{ prov: string; board?: string }>;

// 지역·게시판 목록은 빌드할 때 미리 만들어 두는(캐시된) 데이터라 Suspense 없이 바로 그림.
// 지역 안에서는 그 지역 색 하나만 써서 차분하게.
export async function BoardPage({ params }: { params: Params }) {
  const { prov: slug, board: boardParam } = await params;

  // URL 검사: 없는 지역이나 게시판이면 404
  const prov = findProvince(slug);
  if (!prov) notFound();
  const board = boardParam ?? "all";
  if (board !== "all" && !isBoardId(board)) notFound();

  // 지금 게시판 목록 + 지역 전체(인기 글용) + 지역 뉴스를 동시에
  const [current, all, news] = await Promise.all([
    getBoardData(prov.code, board),
    board === "all" ? null : getBoardData(prov.code, "all"),
    getNews(prov.code, 6),
  ]);
  const { posts, counts, total } = current;
  const popular = [...(all ?? current).posts].sort((a, b) => b.views - a.views).slice(0, 5);

  const writeHref = `/${prov.slug}/write${board === "all" ? "" : `?board=${board}`}`;
  const theme = { color: prov.acc, tint: prov.bg };
  const currentBoard = BOARDS.find((b) => b.id === board);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-6">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>

      {/* 지역 이름 띠 */}
      <div className="flex items-center gap-3 rounded-lg px-4 py-3" style={{ backgroundColor: prov.bg }}>
        <div className="min-w-0 flex-1">
          <h1 className="text-[21px] font-semibold leading-tight" style={{ color: prov.acc }}>
            {prov.name}
          </h1>
          <p className="truncate text-[13px] text-slate/60">{prov.cities}</p>
        </div>
        <Link href="/" className="shrink-0 rounded-md px-2.5 py-1.5 text-[13.5px] text-slate/70 hover:bg-white/60 hover:text-slate">
          지역 변경
        </Link>
        <Link
          href={writeHref}
          className="shrink-0 rounded-md bg-maple px-4 py-2 text-[15px] font-medium text-white hover:bg-maple-dark"
        >
          글쓰기
        </Link>
      </div>

      {/* 카테고리: 아이콘 버튼. 휴대폰은 4칸×2줄, PC는 한 줄 8칸 — 잘리지 않고 다 보이게 */}
      <nav aria-label="게시판" className="mt-3">
        <ul className="grid grid-cols-4 gap-1.5 lg:grid-cols-8">
          <CategoryButton href={`/${prov.slug}`} id="all" label="전체" count={total} active={board === "all"} color={prov.acc} />
          {BOARDS.map((b) => (
            <CategoryButton
              key={b.id}
              href={`/${prov.slug}/${b.id}`}
              id={b.id}
              label={b.name}
              count={counts[b.id] ?? 0}
              active={board === b.id}
              color={prov.acc}
            />
          ))}
        </ul>
      </nav>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-label={currentBoard?.name ?? "전체 글"}>
          {currentBoard && <p className="mb-2 text-[13.5px] text-fog">{currentBoard.desc}</p>}
          {posts.length === 0 ? (
            <div className="border-t border-slate py-14 text-center">
              <p className="text-[15px] text-fog">이 게시판에는 아직 글이 없어요.</p>
              <Link href={writeHref} className="mt-2 inline-block text-[15px] font-medium text-maple hover:underline">
                첫 글 쓰기
              </Link>
            </div>
          ) : (
            <PostList posts={posts} showBoard={board === "all"} tagColor={theme} />
          )}
        </section>

        <aside className="space-y-7">
          {popular.length > 0 && (
            <section aria-labelledby="popular-title">
              <h2 id="popular-title" className="mb-1.5 text-[15px] font-semibold">
                {prov.short} 인기 글
              </h2>
              <ol className="border-t border-slate">
                {popular.map((p, i) => (
                  <li key={p.id} data-author={p.author_id} className="border-b border-frost">
                    <Link href={`/post/${p.id}`} className="flex items-baseline gap-2.5 py-2 hover:bg-snow">
                      <span className="w-4 shrink-0 text-center text-[13px] font-semibold" style={{ color: prov.acc }}>
                        {i + 1}
                      </span>
                      <span className="truncate text-[14.5px]">{p.title}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section aria-labelledby="region-news-title">
            <h2 id="region-news-title" className="mb-1.5 text-[15px] font-semibold">
              {prov.short} 한인 뉴스
            </h2>
            <div className="border-t border-slate">
              <NewsList items={news} compact />
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

function CategoryButton({
  href,
  id,
  label,
  count,
  active,
  color,
}: {
  href: string;
  id: string;
  label: string;
  count: number;
  active: boolean;
  color: string;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-[13.5px] sm:text-[14.5px] lg:py-2.5 ${
          active ? "border-transparent font-semibold text-white" : "border-frost text-slate hover:border-slate/40 hover:bg-snow"
        }`}
        style={active ? { backgroundColor: color } : undefined}
      >
        <span style={active ? undefined : { color }}>
          <BoardIcon id={id} className="h-5 w-5" />
        </span>
        <span className="whitespace-nowrap">
          {label}
          <span className={`ml-1 text-[12px] ${active ? "text-white/75" : "text-mist"}`}>{count}</span>
        </span>
      </Link>
    </li>
  );
}
