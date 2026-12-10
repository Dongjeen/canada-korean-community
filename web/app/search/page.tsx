import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PROVINCES, boardOf } from "@/lib/constants";
import { searchPosts } from "@/lib/queries";
import { PostList } from "@/components/PostList";
import { SearchBox } from "@/components/SearchBox";
import { Panel, PanelHead } from "@/components/Panel";
import { BlockedStyle } from "@/components/BlockedStyle";

export const metadata: Metadata = { title: "검색" };

type SP = Promise<{ q?: string; prov?: string; board?: string }>;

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
  const { q = "", prov: provSlug, board: boardParam } = await searchParams;
  const prov = PROVINCES.find((p) => p.slug === provSlug);
  const board = boardParam ? boardOf(boardParam) : undefined; // 게시판 안에서 검색했을 때
  const term = q.trim();
  const posts = term ? await searchPosts(term, prov?.code, board?.id) : [];
  const boardQs = board ? `&board=${board.id}` : "";

  return (
    <>
      <Panel className="px-4 py-4">
        <h1 className="mb-3 text-[20px] font-semibold">검색</h1>
        <SearchBox defaultValue={term} hidden={board ? { board: board.id, ...(prov ? { prov: prov.slug } : {}) } : prov ? { prov: prov.slug } : undefined} />
        {board && (
          <p className="mt-2 text-[13.5px] text-fog">
            <span className="font-medium" style={{ color: board.color }}>
              {board.name}
            </span>{" "}
            게시판에서 찾는 중{" "}
            <Link href={`/search?q=${encodeURIComponent(term)}${prov ? `&prov=${prov.slug}` : ""}`} className="ml-1 underline underline-offset-4">
              모든 게시판에서 찾기
            </Link>
          </p>
        )}
        {/* 지역 좁히기: 선택한 지역은 지역 색 */}
        <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4">
          <RegionChip href={`/search?q=${encodeURIComponent(term)}${boardQs}`} active={!prov} label="전체" />
          {PROVINCES.map((p) => (
            <RegionChip
              key={p.code}
              href={`/search?q=${encodeURIComponent(term)}&prov=${p.slug}${boardQs}`}
              active={prov?.code === p.code}
              label={p.abbr}
              full={p.name}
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

function RegionChip({ href, active, label, full, color, tint }: { href: string; active: boolean; label: string; full?: string; color?: string; tint?: string }) {
  return (
    <Link
      href={href}
      title={full}
      aria-current={active ? "page" : undefined}
      className={`shrink-0 rounded-md border px-3 py-1.5 text-[13.5px] ${active ? "font-semibold" : "border-line text-slate hover:bg-snow"}`}
      style={active ? { color: color ?? "#24262b", backgroundColor: tint ?? "#eceef1", borderColor: color ?? "#24262b" } : undefined}
    >
      {label}
    </Link>
  );
}
