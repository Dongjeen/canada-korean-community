import { Suspense } from "react";
import Link from "next/link";
import { PROVINCES } from "@/lib/constants";
import { UserMenu } from "@/components/UserMenu";

export default function Home() {
  return (
    <main className="mx-auto max-w-md px-5 py-7">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-gray-500">CANADA · KOREA</p>
          <p className="text-2xl font-black tracking-tight">한인 커뮤니티</p>
        </div>
        <Suspense fallback={<span className="text-sm text-gray-400">...</span>}>
          <UserMenu />
        </Suspense>
      </div>

      <h1 className="mb-5 text-3xl font-black leading-tight tracking-tight">
        내 동네를<br />골라주세요<span className="text-red-600">.</span>
      </h1>

      <div className="grid grid-cols-2 gap-3">
        {PROVINCES.map((p) => (
          <Link
            key={p.code}
            href={`/${p.slug}`}
            style={{ backgroundColor: p.bg }}
            className={`flex flex-col justify-between rounded-3xl p-4 text-gray-900 transition hover:-translate-y-0.5 ${
              p.wide ? "col-span-2 min-h-28" : "min-h-40"
            }`}
          >
            <div>
              <span className="block text-3xl font-black leading-none" style={{ color: p.acc }}>
                {p.code === "TERR" ? "YT·NT·NU" : p.code}
              </span>
              <span className="mt-1 block text-[11px] font-extrabold uppercase tracking-wider opacity-55">
                {p.en}
              </span>
            </div>
            <div className="mt-5">
              <span className="block text-lg font-extrabold leading-tight">{p.name}</span>
              <span className="mt-1 block text-xs font-semibold text-gray-600">{p.cities}</span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
