import { Suspense } from "react";
import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { NavHistory } from "@/components/NavHistory";

export const metadata: Metadata = {
  title: "캐나다 한인 커뮤니티",
  description: "캐나다 주별 한인 구인구직, 렌트, 팔고사기, 생활정보",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="min-h-dvh">
        <Suspense fallback={null}>
          <NavHistory />
        </Suspense>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
