import { boardOf } from "@/lib/constants";

// 게시판 이름 태그. 홈에서는 게시판마다 다른 색, 지역 안에서는 그 지역 색 하나(color/tint로 덮어씀)
export function BoardTag({
  board,
  color,
  tint,
  className = "",
}: {
  board: string;
  color?: string;
  tint?: string;
  className?: string;
}) {
  const b = boardOf(board);
  if (!b) return null;
  return (
    <span
      className={`inline-block shrink-0 rounded px-1.5 py-px text-[12.5px] font-medium leading-5 ${className}`}
      style={{ color: color ?? b.color, backgroundColor: tint ?? b.tint }}
    >
      {b.name}
    </span>
  );
}
