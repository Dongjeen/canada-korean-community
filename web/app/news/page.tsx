import { getNews } from "@/lib/news";
import { NewsList } from "@/components/NewsList";

export const metadata = { title: "한인 뉴스 | 캐나다 한인 커뮤니티" };

export default async function NewsPage() {
  const items = await getNews("CANADA", 50);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6">
      <div className="max-w-3xl">
        <h1 className="text-[22px] font-semibold">한인 뉴스</h1>
        <p className="mt-1 text-[14px] text-fog">캐나다 한인 관련 한국어 기사를 모았어요. 제목을 누르면 언론사 원문으로 이동해요.</p>
        <div className="mt-4 border-t border-slate">
          <NewsList items={items} />
        </div>
      </div>
    </main>
  );
}
