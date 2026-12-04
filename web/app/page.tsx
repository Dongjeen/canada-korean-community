import Link from "next/link";
import { PROVINCES } from "@/lib/constants";
import { MapleLeaf } from "@/components/MapleLeaf";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <section className="lg:sticky lg:top-32 lg:self-start">
          <MapleLeaf className="h-16 w-16 text-maple sm:h-20 sm:w-20" />
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">
            캐나다 어디에
            <br />
            계세요?
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-fog">
            지역을 고르면 그 동네 한인들이 올린 일자리, 렌트, 중고 거래, 생활 정보를 모아서 보여 드려요.
          </p>
        </section>

        <nav aria-label="지역 선택" className="overflow-hidden rounded-2xl border border-frost bg-paper">
          <ul className="divide-y divide-frost">
            {PROVINCES.map((p) => (
              <li key={p.code}>
                <Link href={`/${p.slug}`} className="group flex items-center gap-4 px-5 py-4 hover:bg-snow sm:px-6">
                  <span className="w-12 shrink-0 text-[15px] font-extrabold text-spruce">
                    {p.code === "TERR" ? "준주" : p.code}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{p.name}</span>
                    <span className="block truncate text-sm text-fog">{p.cities}</span>
                  </span>
                  <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-frost group-hover:text-slate" aria-hidden="true">
                    <path d="m7.5 4.5 5.5 5.5-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
