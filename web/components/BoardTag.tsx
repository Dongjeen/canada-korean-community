import { boardOf } from "@/lib/constants";

// 게시판 이름을 게시판 색으로 보여 주는 작은 태그 (렌트=파랑, 팔고사기=초록 ...)
export function BoardTag({ board, className = "" }: { board: string; className?: string }) {
  const b = boardOf(board);
  if (!b) return null;
  return (
    <span
      className={`inline-block shrink-0 rounded px-1.5 py-px text-[12.5px] font-medium leading-5 ${className}`}
      style={{ color: b.color, backgroundColor: b.tint }}
    >
      {b.name}
    </span>
  );
}
