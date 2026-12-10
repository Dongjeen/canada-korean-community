import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// 검색엔진(구글 등)에게: 게시판·글은 모으고, 로그인·내 정보·관리자·글쓰기·검색 결과 화면은 빼 달라고 알림
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/login", "/me", "/admin", "/search", "/*/write"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
