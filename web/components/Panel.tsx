import type { ReactNode } from "react";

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

// 상자 맨 위 제목 줄
export function PanelHead({ title, id, right }: { title: ReactNode; id?: string; right?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between border-b border-frost px-4 py-3">
      <h2 id={id} className="text-[16px] font-semibold">
        {title}
      </h2>
      {right}
    </div>
  );
}
