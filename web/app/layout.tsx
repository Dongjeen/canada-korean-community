import { Suspense } from "react";
import type { Metadata } from "next";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { SiteHeader } from "@/components/SiteHeader";
import { NavHistory } from "@/components/NavHistory";
import { SiteFooter } from "@/components/SiteFooter";

const FONT_CSS =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "단풍마당 - 캐나다 한인 커뮤니티", template: "%s | 단풍마당" },
  openGraph: { siteName: SITE_NAME, locale: "ko_KR", type: "website" },
  alternates: { canonical: "/" },
  description: "단풍마당: 캐나다 주별 한인 구인구직, 렌트, 팔고사기, 생활정보",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <head>
        {/* 글꼴(Pretendard): CSS 안의 @import 대신 여기서 바로 받아야 다른 파일과 동시에 내려받음 */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONT_CSS} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Suspense fallback={null}>
          <NavHistory />
        </Suspense>
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
