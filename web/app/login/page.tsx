import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/next-path";
import { LoginForm } from "./LoginForm";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-sm px-4 pb-12 pt-10">
      <Suspense fallback={<div className="h-80" aria-busy="true" />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// 이미 로그인했으면 로그인 화면 대신 원래 가려던 곳으로
async function LoginGate({ searchParams }: { searchParams: SearchParams }) {
  const { next: raw } = await searchParams;
  const next = safeNext(typeof raw === "string" ? raw : undefined);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) redirect(next);

  return <LoginForm next={next} />;
}
