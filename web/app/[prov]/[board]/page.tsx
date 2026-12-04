import { BoardPage } from "@/components/BoardPage";

// /ab/rent → 앨버타 렌트 게시판
export default function ProvinceBoardPage({ params }: { params: Promise<{ prov: string; board: string }> }) {
  return <BoardPage params={params} />;
}
