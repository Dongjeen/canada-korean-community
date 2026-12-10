import type { MetadataRoute } from "next";
import { BOARDS, PROVINCES } from "@/lib/constants";
import { getRecentPostIds } from "@/lib/queries";
import { SITE_URL } from "@/lib/site";

// 사이트 지도(sitemap.xml): 구글이 어떤 페이지가 있는지 한 번에 알 수 있게 목록을 줌
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const ids = await getRecentPostIds(1000).catch(() => [] as number[]);
  return [
    { url: SITE_URL, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/news`, changeFrequency: "hourly", priority: 0.5 },
    { url: `${SITE_URL}/all`, changeFrequency: "hourly", priority: 0.8 },
    ...PROVINCES.map((p) => ({ url: `${SITE_URL}/${p.slug}`, changeFrequency: "hourly" as const, priority: 0.9 })),
    ...PROVINCES.flatMap((p) => BOARDS.map((b) => ({ url: `${SITE_URL}/${p.slug}/${b.id}`, changeFrequency: "daily" as const, priority: 0.7 }))),
    ...ids.map((id) => ({ url: `${SITE_URL}/post/${id}`, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
