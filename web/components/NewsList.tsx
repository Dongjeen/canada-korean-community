import type { NewsItem } from "@/lib/news";
import { TimeAgo } from "@/components/TimeAgo";

// 뉴스 제목 목록. 누르면 새 탭에서 원문(언론사 사이트)으로
export function NewsList({ items, compact = false }: { items: NewsItem[]; compact?: boolean }) {
  if (items.length === 0) {
    return <p className="py-6 text-center text-[14px] text-mist">뉴스를 불러오지 못했어요.</p>;
  }
  return (
    <ul className="divide-y divide-frost">
      {items.map((n) => (
        <li key={n.link}>
          <a href={n.link} target="_blank" rel="noopener noreferrer" className="block py-2.5 hover:bg-snow">
            <span className={`block text-[14.5px] leading-snug ${compact ? "line-clamp-2" : ""}`}>{n.title}</span>
            <span className="mt-1 flex gap-2 text-[12.5px] text-mist">
              <span className="font-medium text-fog">{n.source}</span>
              <TimeAgo iso={n.publishedAt} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
