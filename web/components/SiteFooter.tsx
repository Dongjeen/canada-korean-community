import Link from "next/link";
import { MapleLeaf } from "@/components/MapleLeaf";

// 맨 아래: 사이트 이름과 자주 가는 곳. 페이지가 "여기서 끝"이라는 걸 보여 줘서 화면이 덜 허전함
export function SiteFooter() {
  return (
    <footer className="mt-4 border-t border-frost bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-maple">
              <MapleLeaf className="h-3.5 w-3.5 text-white" />
            </span>
            단풍마당
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-fog">
            캐나다 각 지역 한인이 구인구직, 렌트, 팔고사기, 생활정보를 나누는 마당입니다.
            <br />
            거래할 때는 직접 만나서 확인하고, 돈을 먼저 보내지 마세요.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] text-fog">
          <li><Link href="/all" className="hover:text-slate">전체 글</Link></li>
          <li><Link href="/news" className="hover:text-slate">한인 뉴스</Link></li>
          <li><Link href="/comments" className="hover:text-slate">최근 댓글</Link></li>
          <li><Link href="/search" className="hover:text-slate">검색</Link></li>
        </ul>
      </div>
    </footer>
  );
}
