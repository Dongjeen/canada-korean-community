"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { login, signup, type AuthState } from "./actions";

const initialState: AuthState = { error: null };

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState(login, initialState);
  const [signupState, signupAction, signupPending] = useActionState(signup, initialState);

  const isLogin = mode === "login";
  const state = isLogin ? loginState : signupState;
  const pending = isLogin ? loginPending : signupPending;

  const inputClass = "w-full rounded-xl border border-gray-300 px-4 py-3 text-base";

  return (
    <main className="mx-auto max-w-sm p-8">
      <Link href="/" className="text-sm text-gray-500">← 홈으로</Link>
      <h1 className="mt-4 mb-6 text-2xl font-bold">{isLogin ? "로그인" : "회원가입"}</h1>

      <form action={isLogin ? loginAction : signupAction} className="space-y-3">
        {!isLogin && (
          <input name="nickname" placeholder="닉네임 (2~20자)" required minLength={2} maxLength={20} className={inputClass} />
        )}
        <input name="email" type="email" placeholder="이메일" required autoComplete="email" className={inputClass} />
        <input
          name="password"
          type="password"
          placeholder="비밀번호 (8자 이상)"
          required
          minLength={8}
          autoComplete={isLogin ? "current-password" : "new-password"}
          className={inputClass}
        />

        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.message && <p className="text-sm text-green-700">{state.message}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-black py-3 font-bold text-white disabled:opacity-50"
        >
          {pending ? "처리 중..." : isLogin ? "로그인" : "회원가입"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => setMode(isLogin ? "signup" : "login")}
        className="mt-4 w-full text-sm text-gray-600 underline"
      >
        {isLogin ? "아직 회원이 아니신가요? 회원가입" : "이미 회원이신가요? 로그인"}
      </button>
    </main>
  );
}