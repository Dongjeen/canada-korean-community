import { MapleLeaf } from "@/components/MapleLeaf";

// 단풍마당 로고: 빨간 둥근 네모 안의 흰 단풍잎 + 이름. 이름 아래 작은 글씨로 무슨 곳인지
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-maple">
        <MapleLeaf className="h-[22px] w-[22px] text-white" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[21px] font-semibold text-slate">단풍마당</span>
        <span className="mt-1 text-[11.5px] text-fog">캐나다 한인 커뮤니티</span>
      </span>
    </span>
  );
}
