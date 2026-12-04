import { BoardPage } from "@/components/BoardPage";
import { PROVINCES } from "@/lib/constants";

// 빌드할 때 11개 지역 페이지를 미리 만들어 둠
export function generateStaticParams() {
  return PROVINCES.map((p) => ({ prov: p.slug }));
}

// /ab → 앨버타 전체 게시판
export default async function ProvincePage({ params }: { params: Promise<{ prov: string }> }) {
  return <BoardPage params={params} />;
}
