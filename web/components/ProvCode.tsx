import { provinceByCode } from "@/lib/constants";

// 글 목록 앞의 지역 표시: "AB", "BC"처럼 같은 길이의 약자를 지역 색으로. 마우스를 올리면 한글 이름
export function ProvCode({ code, className = "" }: { code: string; className?: string }) {
  const prov = provinceByCode(code);
  if (!prov) return null;
  return (
    <span
      title={prov.name}
      aria-label={prov.name}
      className={`inline-block w-7 shrink-0 text-[12.5px] font-semibold tracking-normal ${className}`}
      style={{ color: prov.acc }}
    >
      {prov.abbr}
    </span>
  );
}
