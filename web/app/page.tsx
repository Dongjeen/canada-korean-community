import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logout } from "./login/actions";

export default function Home() {
  return (
    <main className="p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">캐나다 한인 커뮤니티</h1>
        <Suspense fallback={<span className="text-sm text-gray-400">...</span>}>
          <UserMenu />
        </Suspense>
      </div>
      <Suspense fallback={<p className="mt-4 text-gray-500">DB 확인 중...</p>}>
        <DbStatus />
      </Suspense>
    </main>
  );
}

async function UserMenu() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    return (
      <Link href="/login" className="rounded-full bg-black px-4 py-2 text-sm font-bold text-white">
        로그인
      </Link>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("nickname")
    .eq("id", userId)
    .single();

  return (
    <form action={logout} className="flex items-center gap-3">
      <span className="text-sm font-bold">{profile?.nickname ?? "회원"}님</span>
      <button type="submit" className="rounded-full border px-4 py-2 text-sm">
        로그아웃
      </button>
    </form>
  );
}

async function DbStatus() {
  const supabase = await createClient();

  const { count, error } = await supabase
    .from("posts")
    .select("*", { count: "exact", head: true });

  if (error) {
    return <p className="mt-4 text-red-600">연결 실패: {error.message}</p>;
  }
  return <p className="mt-4 text-green-700">DB 연결 성공 — 게시글 {count}개</p>;
}