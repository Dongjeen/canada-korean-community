// 사이트 주소. 나중에 내 도메인(예: dpmadang.ca)을 연결하면 Vercel 환경 변수 NEXT_PUBLIC_SITE_URL만 바꾸면 됨
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://canada-korean-community.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "단풍마당";
