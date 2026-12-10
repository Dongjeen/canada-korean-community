import { Suspense } from "react";
import Link from "next/link";
import { PROVINCES } from "@/lib/constants";
import { getLatestPosts } from "@/lib/queries";
import { getNews } from "@/lib/news";
import { PostList } from "@/components/PostList";
import { NewsList } from "@/components/NewsList";
import { BlockedStyle } from "@/components/BlockedStyle";
import { Panel, PanelHead } from "@/components/Panel";

// 홈: 회색 바탕 위에 흰 상자 3개 (지역 / 최신 글 / 뉴스). 지역 타일은 지역마다 다른 색.
export default async function Home() {
  const [latest, news] = await Promise.all([getLatestPosts(20), getNews("CANADA", 10)]);

  return (
    <main className="mx-auto max-w-6xl space-y-3 px-4 pb-12 pt-3 sm:space-y-4 sm:px-6 sm:pt-5">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>

      <Panel aria-labelledby="regions-title" className="px-4 pb-4 pt-3">
        <h1 id="regions-title" className="mb-2.5 text-[16px] font-semibold">
          지역 게시판
        </h1>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {PROVINCES.map((p) => (
            <li key={p.code}>
              <Link
                href={`/${p.slug}`}
                style={{ backgroundColor: p.bg }}
                className="block rounded-lg px-3 py-2.5 ring-slate/25 transition-shadow hover:ring-1"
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

        <Panel as="aside" aria-labelledby="news-title" className="overflow-hidden">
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
      </div>
    </main>
  );
}
