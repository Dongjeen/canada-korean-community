import { Suspense } from "react";
import Link from "next/link";
import { PROVINCES } from "@/lib/constants";
import { getLatestPosts } from "@/lib/queries";
import { PostList } from "@/components/PostList";
import { BlockedStyle } from "@/components/BlockedStyle";

export default async function Home() {
  const latest = await getLatestPosts(20);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>

      <section aria-labelledby="regions-title">
        <h1 id="regions-title" className="mb-3 text-[17px] font-semibold">
          지역 게시판
        </h1>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {PROVINCES.map((p) => (
            <li key={p.code}>
              <Link
                href={`/${p.slug}`}
                style={{ backgroundColor: p.bg }}
                className="block rounded-lg px-3 py-2.5 text-center ring-slate/40 hover:ring-1 sm:px-4 sm:py-3 sm:text-left"
              >
                <span className="block text-[15px] font-semibold sm:hidden" style={{ color: p.acc }}>
                  {p.short}
                </span>
                <span className="hidden text-[15px] font-semibold sm:block" style={{ color: p.acc }}>
                  {p.name}
                </span>
                <span className="hidden truncate text-[13px] text-slate/60 sm:block">{p.cities}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="latest-title" className="mt-12">
        <h2 id="latest-title" className="mb-3 text-[17px] font-semibold">
          캐나다 전체 최신 글
        </h2>
        {latest.length === 0 ? (
          <p className="border-t border-slate py-12 text-center text-[15px] text-fog">아직 올라온 글이 없어요.</p>
        ) : (
          <PostList posts={latest} showBoard showProv />
        )}
      </section>
    </main>
  );
}
