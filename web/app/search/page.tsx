import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PROVINCES } from "@/lib/constants";
import { searchPosts } from "@/lib/queries";
import { PostList } from "@/components/PostList";
import { SearchBox } from "@/components/SearchBox";
import { Panel, PanelHead } from "@/components/Panel";
import { BlockedStyle } from "@/components/BlockedStyle";

export const metadata: Metadata = { title: "검색 | 캐나다 한인 커뮤니티" };

type SP = Promise<{ q?: string; prov?: string }>;

// 검색 화면. 주소의 ?q= 는 사람마다 다르므로 Suspense 안에서 읽음
export default function SearchPage({ searchParams }: { searchParams: SP }) {
  return (
    <main className="mx-auto max-w-6xl space-y-3 px-4 pb-12 pt-3 sm:space-y-4 sm:px-6 sm:pt-5">
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>
      <Suspense fallback={<Panel className="h-40" aria-busy="true">{null}</Panel>}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SearchResults({ searchParams }: { searchParams: SP }) {
  const { q = "", prov: provSlug } = await searchParams;
  const prov = PROVINCES.find((p) => p.slug === provSlug);
  const term = q.trim();
  const posts = term ? await searchPosts(term, prov?.code) : [];

  return (
    <>
      <Panel className="px-4 py-4">
        <h1 className="mb-3 text-[20px] font-semibold">검색</h1>
        <SearchBox defaultValue={term} />
        {/* 지역 좁히기: 선택한 지역은 지역 색 */}
        <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4">
          <RegionChip href={`/search?q=${encodeURIComponent(term)}`} active={!prov} label="전체" />
          {PROVINCES.map((p) => (
            <RegionChip
              key={p.code}
              href={`/search?q=${encodeURIComponent(term)}&prov=${p.slug}`}
              active={prov?.code === p.code}
              label={p.short}
              color={p.acc}
              tint={p.bg}
            />
          ))}
        </div>
      </Panel>

      {term && (
        <Panel className="overflow-hidden">
          <PanelHead
            title={
              <>
                &lsquo;{term}&rsquo; 검색 결과 <span className="font-normal text-fog">{posts.length}</span>
              </>
            }
          />
          {posts.length === 0 ? (
            <p className="py-12 text-center text-[15px] text-fog">찾는 글이 없어요. 다른 단어로 검색해 보세요.</p>
          ) : (
            <PostList posts={posts} showBoard showProv />
          )}
        </Panel>
      )}
    </>
  );
}

function RegionChip({ href, active, label, color, tint }: { href: string; active: boolean; label: string; color?: string; tint?: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`shrink-0 rounded-md border px-3 py-1.5 text-[13.5px] ${active ? "font-semibold" : "border-frost text-slate hover:bg-snow"}`}
      style={active ? { color: color ?? "#24262b", backgroundColor: tint ?? "#eceef1", borderColor: color ?? "#24262b" } : undefined}
    >
      {label}
    </Link>
  );
}
