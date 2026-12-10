import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { provinceByCode } from "@/lib/constants";

// 홈 맨 위: 로그인했고 "내 지역"을 정했으면 바로가기 (사람마다 달라서 Suspense 안에서 그림)
export async function MyRegion() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase.from("profiles").select("home_prov").eq("id", userId).maybeSingle();
  const prov = profile?.home_prov ? provinceByCode(profile.home_prov) : undefined;

  if (!prov) {
    return (
      <Link href="/me?tab=settings" className="text-[13.5px] text-fog underline underline-offset-4 hover:text-slate">
        내 지역 정하기
      </Link>
    );
  }
  return (
    <Link
      href={`/${prov.slug}`}
      className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13.5px] font-medium"
      style={{ backgroundColor: prov.bg, color: prov.acc }}
    >
      내 지역 {prov.short} 바로가기
    </Link>
  );
}
