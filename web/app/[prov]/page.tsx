import { BoardPage } from "@/components/BoardPage";
import type { Metadata } from "next";
import { CANADA, PROVINCES, findArea } from "@/lib/constants";

// 미리 만들지 않은 주소(새 글 등)는 처음 열릴 때 그 자리에서 만들어도 된다는 설정.
// 이게 없으면 캐시를 비운 뒤 다시 만들 때 Next.js가 에러(500)를 냄.
export const instant = false;

// 빌드할 때 11개 지역 + 캐나다 전체(/all) 페이지를 미리 만들어 둠
export function generateStaticParams() {
  return [...PROVINCES, CANADA].map((p) => ({ prov: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ prov: string }> }): Promise<Metadata> {
  const prov = findArea((await params).prov);
  if (!prov) return {};
  if (prov === CANADA) {
    return { title: "캐나다 전체 글", description: "캐나다 모든 지역의 한인 구인구직, 렌트, 팔고사기, 홈스테이, 생활정보 글", alternates: { canonical: "/all" } };
  }
  return {
    title: `${prov.name} 한인 게시판`,
    description: `${prov.cities} 한인 구인구직, 렌트, 팔고사기, 홈스테이, 생활정보 게시판`,
    alternates: { canonical: `/${prov.slug}` },
  };
}

// /ab → 앨버타 전체 게시판
export default async function ProvincePage({ params }: { params: Promise<{ prov: string }> }) {
  return <BoardPage params={params} />;
}
