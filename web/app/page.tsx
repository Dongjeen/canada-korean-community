import { Suspense } from "react";
import Link from "next/link";
import { PROVINCES } from "@/lib/constants";
import { getLatestPosts } from "@/lib/queries";
import { getNews } from "@/lib/news";
import { PostList } from "@/components/PostList";
import { NewsList } from "@/components/NewsList";
import { BlockedStyle } from "@/components/BlockedStyle";

export default async function Home() {
  const [latest, news] = await Promise.all([getLatestPosts(20), getNews("CANADA", 12)]);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>

      {/* 지역 바로가기: 홈에서는 지역마다 다른 색 */}
      <section aria-labelledby="regions-title">
        <h1 id="regions-title" className="mb-2.5 text-[16px] font-semibold">
          지역 게시판
        </h1>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {PROVINCES.map((p) => (
            <li key={p.code}>
              <Link
                href={`/${p.slug}`}
                style={{ backgroundColor: p.bg }}
                className="block rounded-lg px-3 py-2.5 ring-slate/30 hover:ring-1"
              >
                <span className="block truncate text-[15px] font-semibold" style={{ color: p.acc }}>
                  <span className="sm:hidden">{p.short}</span>
                  <span className="hidden sm:inline">{p.name}</span>
                </span>
                <span className="hidden truncate text-[12.5px] text-slate/60 sm:block">{p.cities}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-7 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="latest-title">
          <h2 id="latest-title" className="mb-2.5 text-[16px] font-semibold">
            캐나다 전체 최신 글
          </h2>
          {latest.length === 0 ? (
            <p className="border-t border-slate py-12 text-center text-[15px] text-fog">아직 올라온 글이 없어요.</p>
          ) : (
            <PostList posts={latest} showBoard showProv />
          )}
        </section>

        <aside aria-labelledby="news-title">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 id="news-title" className="text-[16px] font-semibold">
              한인 뉴스
            </h2>
            <Link href="/news" className="text-[13px] text-fog hover:text-slate">
              더보기
            </Link>
          </div>
          <div className="border-t border-slate">
            <NewsList items={news} compact />
          </div>
        </aside>
      </div>
    </main>
  );
}
