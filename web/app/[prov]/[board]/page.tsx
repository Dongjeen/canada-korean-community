import { BoardPage } from "@/components/BoardPage";
import { BOARDS, PROVINCES } from "@/lib/constants";

// 미리 만들지 않은 주소(새 글 등)는 처음 열릴 때 그 자리에서 만들어도 된다는 설정.
// 이게 없으면 캐시를 비운 뒤 다시 만들 때 Next.js가 에러(500)를 냄.
export const instant = false;

// 빌드할 때 11개 지역 × 7개 게시판 페이지를 미리 만들어 둠
export function generateStaticParams() {
  return PROVINCES.flatMap((p) => BOARDS.map((b) => ({ prov: p.slug, board: b.id })));
}

// /ab/rent → 앨버타 렌트 게시판
export default async function ProvinceBoardPage({ params }: { params: Promise<{ prov: string; board: string }> }) {
  return <BoardPage params={params} />;
}
