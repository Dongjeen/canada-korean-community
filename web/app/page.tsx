import { Suspense } from "react";
import Link from "next/link";
import { BOARDS, PROVINCES, provinceByCode } from "@/lib/constants";
import { getLatestByBoard, getLatestPosts, getPopularPosts } from "@/lib/queries";
import { getNews } from "@/lib/news";
import { PostList } from "@/components/PostList";
import { NewsList } from "@/components/NewsList";
import { BlockedStyle } from "@/components/BlockedStyle";
import { Panel, PanelHead } from "@/components/Panel";
import { BoardBox } from "@/components/BoardBox";
import { MyRegion } from "@/components/MyRegion";

// 홈 (포털형): 지역 바로가기 → [최신 글 | 인기 글·뉴스] → 게시판별 최신 글 상자들
export default async function Home() {
  const [latest, popular, byBoard, news] = await Promise.all([
    getLatestPosts(15),
    getPopularPosts(8),
    getLatestByBoard(
      BOARDS.map((b) => b.id),
      5
    ),
    getNews("CANADA", 8),
  ]);

  return (
    <main className="mx-auto max-w-6xl space-y-3 px-4 pb-12 pt-3 sm:space-y-4 sm:px-6 sm:pt-5">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>

      <Panel aria-labelledby="regions-title" className="px-4 pb-4 pt-3">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <h1 id="regions-title" className="text-[16px] font-semibold">
            지역 게시판
          </h1>
          <Suspense fallback={null}>
            <MyRegion />
          </Suspense>
        </div>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {PROVINCES.map((p) => (
            <li key={p.code}>
              <Link
                href={`/${p.slug}`}
                style={{ backgroundColor: p.bg }}
                className="block rounded-lg px-3 py-2 ring-slate/25 transition-shadow hover:ring-1"
              >
                <span className="block truncate text-[15px] font-semibold" style={{ color: p.acc }}>
                  <span className="sm:hidden">{p.short}</span>
                  <span className="hidden sm:inline">{p.name}</span>
                </span>
                <span className="block truncate text-[12.5px] text-slate/60">
                  <span className="sm:hidden">{p.main}</span>
                  <span className="hidden sm:inline">{p.cities}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Panel aria-labelledby="latest-title" className="overflow-hidden">
          <PanelHead id="latest-title" title="캐나다 전체 최신 글" />
          {latest.length === 0 ? (
            <p className="py-12 text-center text-[15px] text-fog">아직 올라온 글이 없어요.</p>
          ) : (
            <PostList posts={latest} showBoard showProv />
          )}
        </Panel>

        <aside className="space-y-3 sm:space-y-4">
          {popular.length > 0 && (
            <Panel aria-labelledby="popular-title" className="overflow-hidden">
              <PanelHead id="popular-title" title="인기 글" />
              <ol className="px-4 py-1">
                {popular.map((p, i) => {
                  const prov = provinceByCode(p.prov);
                  return (
                    <li key={p.id} data-author={p.author_id}>
                      <Link href={`/post/${p.id}`} className="flex items-baseline gap-2.5 py-1.5 hover:text-fog">
                        <span className={`w-4 shrink-0 text-center text-[13px] font-semibold ${i < 3 ? "text-slate" : "text-mist"}`}>{i + 1}</span>
                        <span className="truncate text-[14.5px]">{p.title}</span>
                        {prov && (
                          <span className="ml-auto shrink-0 text-[12px]" style={{ color: prov.acc }}>
                            {prov.short}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </Panel>
          )}

          <Panel aria-labelledby="news-title" className="overflow-hidden">
            <PanelHead
              id="news-title"
              title="한인 뉴스"
              right={
                <Link href="/news" className="text-[13px] text-fog hover:text-slate">
                  더보기
                </Link>
              }
            />
            <div className="px-4">
              <NewsList items={news} compact />
            </div>
          </Panel>
        </aside>
      </div>

      {/* 게시판별 최신 글 */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {BOARDS.map((b) => (
          <BoardBox key={b.id} board={b} posts={byBoard[b.id] ?? []} />
        ))}
      </div>
    </main>
  );
}
