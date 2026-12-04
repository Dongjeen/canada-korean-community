import { BoardPage } from "@/components/BoardPage";
import { BOARDS, PROVINCES } from "@/lib/constants";

// 빌드할 때 11개 지역 × 7개 게시판 페이지를 미리 만들어 둠
export function generateStaticParams() {
  return PROVINCES.flatMap((p) => BOARDS.map((b) => ({ prov: p.slug, board: b.id })));
}

// /ab/rent → 앨버타 렌트 게시판
export default async function ProvinceBoardPage({ params }: { params: Promise<{ prov: string; board: string }> }) {
  return <BoardPage params={params} />;
}
