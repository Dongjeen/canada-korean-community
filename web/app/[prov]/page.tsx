import { BoardPage } from "@/components/BoardPage";

// /ab → 앨버타 전체 게시판
export default function ProvincePage({ params }: { params: Promise<{ prov: string }> }) {
  return <BoardPage params={params} />;
}
