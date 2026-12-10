import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BOARDS, findArea, isBoardId } from "@/lib/constants";
import { getBoardData } from "@/lib/queries";
import { getNews } from "@/lib/news";
import { BlockedStyle } from "@/components/BlockedStyle";
import { PostList } from "@/components/PostList";
import { BoardList, PAGE_SIZE } from "@/components/BoardList";
import { PRICE_BOARDS } from "@/components/PostList";
import { NewsList } from "@/components/NewsList";
import { BoardIcon } from "@/components/BoardIcon";
import { MoreLink, Panel, PanelHead, PanelIcons } from "@/components/Panel";

type Params = Promise<{ prov: string; board?: string }>;

// "전체"는 게시판 색이 없으니 글자색(slate)과 옅은 회색으로
const ALL = { id: "all", name: "전체", desc: "", color: "#24262b", tint: "#eceef1" };

// 지역·게시판 목록은 빌드할 때 미리 만들어 두는(캐시된) 데이터라 Suspense 없이 바로 그림.
// 색: 지역 색은 지역 이름과 왼쪽 띠에만, 카테고리와 태그는 게시판마다 고유 색 (한 가지 색으로 도배하지 않음)
export async function BoardPage({ params }: { params: Params }) {
  const { prov: slug, board: boardParam } = await params;

  // URL 검사: 없는 지역이나 게시판이면 404
  const prov = findArea(slug); // 11개 지역 또는 all(캐나다 전체)
  if (!prov) notFound();
  const isAll = prov.slug === "all";
  const board = boardParam ?? "all";
  if (board !== "all" && !isBoardId(board)) notFound();

  // 지금 게시판 목록 + 지역 전체(인기 글용) + 지역 뉴스를 동시에
  const [current, all, news] = await Promise.all([
    getBoardData(prov.code, board),
    board === "all" ? null : getBoardData(prov.code, "all"),
    getNews(isAll ? "CANADA" : prov.code, 6),
  ]);
  const { posts, counts, total } = current;
  const popular = [...(all ?? current).posts].sort((a, b) => b.views - a.views).slice(0, 5);

  const writeHref = `/${prov.slug}/write${board === "all" ? "" : `?board=${board}`}`;
  const currentBoard = BOARDS.find((b) => b.id === board);

  return (
    <main className="mx-auto max-w-6xl space-y-3 px-4 pb-12 pt-3 sm:space-y-4 sm:px-6 sm:pt-5">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>

      {/* 지역 이름 + 카테고리를 한 상자에 */}
      <Panel as="div" className="overflow-hidden">
        <div className="flex items-center gap-3 border-l-4 px-4 py-3" style={{ borderLeftColor: prov.acc }}>
          <div className="min-w-0 flex-1">
            <h1 className="text-[21px] font-semibold leading-tight" style={{ color: prov.acc }}>
              {prov.name}
            </h1>
            <p className="truncate text-[13px] text-fog">{prov.cities}</p>
          </div>
          {!isAll && (
            <Link href="/" className="shrink-0 rounded-md px-2.5 py-1.5 text-[13.5px] text-fog hover:bg-snow hover:text-slate">
              지역 변경
            </Link>
          )}
          <Link
            href={writeHref}
            className="shrink-0 rounded-md bg-maple px-4 py-2 text-[15px] font-medium text-white hover:bg-maple-dark"
          >
            글쓰기
          </Link>
        </div>

        {/* 카테고리: 아이콘 버튼. 휴대폰 4칸×2줄, PC 한 줄 8칸 */}
        <nav aria-label="게시판" className="border-t border-frost px-3 pb-3 pt-3 sm:px-4">
          <ul className="grid grid-cols-4 gap-1.5 lg:grid-cols-8">
            <CategoryButton href={`/${prov.slug}`} board={ALL} count={total} active={board === "all"} />
            {BOARDS.map((b) => (
              <CategoryButton key={b.id} href={`/${prov.slug}/${b.id}`} board={b} count={counts[b.id] ?? 0} active={board === b.id} />
            ))}
          </ul>
        </nav>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Panel aria-label={currentBoard?.name ?? "전체 글"} className="overflow-hidden">
          <PanelHead
            title={
              <>
                {currentBoard ? currentBoard.name : "전체 글"} <span className="text-[14px] font-normal text-fog">{board === "all" ? total : (counts[board] ?? 0)}</span>
              </>
            }
            right={currentBoard && <span className="truncate pl-3 text-[13px] text-fog">{currentBoard.desc}</span>}
          />
          {posts.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-[15px] text-fog">이 게시판에는 아직 글이 없어요.</p>
              <Link href={writeHref} className="mt-2 inline-block text-[15px] font-medium text-maple hover:underline">
                첫 글 쓰기
              </Link>
            </div>
          ) : (
            // 필터·페이지는 주소의 ?값을 브라우저에서 읽음. 읽기 전에는 서버가 그린 첫 페이지를 그대로 보여 줌
            <Suspense fallback={<PostList posts={posts.slice(0, PAGE_SIZE)} showBoard={board === "all"} showProv={isAll} showPrice={PRICE_BOARDS.includes(board)} />}>
              <BoardList
                posts={posts}
                showBoard={board === "all"}
                showProv={isAll}
                showPrice={PRICE_BOARDS.includes(board)}
                searchHref={`/search?${isAll ? "" : `prov=${prov.slug}&`}${board === "all" ? "" : `board=${board}`}`.replace(/[?&]$/, "")}
              />
            </Suspense>
          )}
        </Panel>

        <aside className="flex flex-col gap-3 sm:gap-4">
          {popular.length > 0 && (
            <Panel aria-labelledby="popular-title" className="overflow-hidden">
              <PanelHead id="popular-title" icon={PanelIcons.popular} title={isAll ? "인기 글" : `${prov.short} 인기 글`} />
              <ol className="px-4">
                {popular.map((p, i) => (
                  <li key={p.id} data-author={p.author_id} className="border-b border-frost last:border-b-0">
                    <Link href={`/post/${p.id}`} className="flex items-baseline gap-2.5 py-2 hover:text-fog">
                      <span className="w-4 shrink-0 text-center text-[13px] font-semibold" style={{ color: prov.acc }}>
                        {i + 1}
                      </span>
                      <span className="truncate text-[14.5px]">{p.title}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </Panel>
          )}

          <Panel aria-labelledby="region-news-title" className="flex-1 overflow-hidden">
            <PanelHead
              id="region-news-title"
              icon={PanelIcons.news}
              title={isAll ? "한인 뉴스" : `${prov.short} 한인 뉴스`}
              right={<MoreLink href="/news" label="한인 뉴스 더보기" />}
            />
            <div className="px-4">
              <NewsList items={news} compact />
            </div>
          </Panel>
        </aside>
      </div>
    </main>
  );
}

// 카테고리 버튼: 아이콘은 늘 그 게시판 색. 선택되면 게시판의 옅은 색 바탕 + 테두리 + 굵게
function CategoryButton({
  href,
  board,
  count,
  active,
}: {
  href: string;
  board: { id: string; name: string; color: string; tint: string };
  count: number;
  active: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-[13.5px] sm:text-[14.5px] lg:py-2.5 ${
          active ? "font-semibold" : "border-line text-slate hover:bg-snow"
        }`}
        style={active ? { backgroundColor: board.tint, borderColor: board.color, color: board.color } : undefined}
      >
        <span style={{ color: board.color }}>
          <BoardIcon id={board.id} className="h-5 w-5" />
        </span>
        <span className="whitespace-nowrap">
          {board.name}
          <span className={`ml-1 text-[12px] font-normal ${active ? "" : "text-mist"}`}>{count}</span>
        </span>
      </Link>
    </li>
  );
}
