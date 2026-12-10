import type { ReactNode } from "react";
import Link from "next/link";

// 흰 상자. 휴대폰에서는 화면 끝까지(위아래 회색 틈으로 구분), 넓은 화면에서는 둥근 상자.
export function Panel({ children, className = "", as: Tag = "section", ...rest }: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "aside" | "article" | "nav";
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag {...rest} className={`-mx-4 bg-paper sm:mx-0 sm:rounded-xl ${className}`}>
      {children}
    </Tag>
  );
}

// 상자 맨 위 제목 줄. icon을 주면 홈의 게시판 상자처럼 제목 앞에 작은 아이콘 칸 (모든 상자가 같은 모양이 되게)
export function PanelHead({ title, id, right, icon }: { title: ReactNode; id?: string; right?: ReactNode; icon?: ReactNode }) {
  if (icon) {
    return (
      <div className="flex items-center gap-2 border-b border-frost px-4 py-2.5">
        <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-snow text-slate">
          {icon}
        </span>
        <h2 id={id} className="min-w-0 flex-1 truncate text-[15px] font-semibold">
          {title}
        </h2>
        {right}
      </div>
    );
  }
  return (
    <div className="flex items-baseline justify-between border-b border-frost px-4 py-3">
      <h2 id={id} className="text-[16px] font-semibold">
        {title}
      </h2>
      {right}
    </div>
  );
}

// 상자 제목 아이콘들 (선 굵기·크기를 게시판 아이콘과 맞춤)
const ICON = { viewBox: "0 0 24 24", className: "h-[18px] w-[18px]", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const PanelIcons = {
  latest: (
    <svg {...ICON}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.5 2" />
    </svg>
  ),
  popular: (
    <svg {...ICON}>
      <path d="M4 17l5-5 3.5 3.5L20 8" />
      <path d="M15 8h5v5" />
    </svg>
  ),
  news: (
    <svg {...ICON}>
      <path d="M5 5h11v14H7a2 2 0 0 1-2-2V5Z" />
      <path d="M16 9h3v8a2 2 0 0 1-2 2" />
      <path d="M8 9h5M8 12.5h5M8 16h3" />
    </svg>
  ),
  region: (
    <svg {...ICON}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  ),
};

// 상자 제목 오른쪽 "더보기" (홈의 모든 상자에 같은 모양으로)
export function MoreLink({ href, label }: { href: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="flex shrink-0 items-center gap-0.5 rounded-md py-0.5 pl-2 text-[13px] text-fog hover:text-slate">
      더보기
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  );
}
