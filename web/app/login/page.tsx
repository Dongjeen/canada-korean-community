"use client";

import { useActionState, useState } from "react";
import { login, signup, type AuthState } from "./actions";
import { MapleLeaf } from "@/components/MapleLeaf";

const initialState: AuthState = { error: null };
const field = "w-full rounded-xl border border-frost bg-paper px-4 py-3 text-base focus:border-slate focus:outline-none";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState(login, initialState);
  const [signupState, signupAction, signupPending] = useActionState(signup, initialState);

  const isLogin = mode === "login";
  const state = isLogin ? loginState : signupState;
  const pending = isLogin ? loginPending : signupPending;

  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <div className="rounded-2xl border border-frost bg-paper px-6 py-8 sm:px-10 sm:py-10">
        <MapleLeaf className="h-10 w-10 text-maple" />
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight">{isLogin ? "다시 오셨네요" : "처음 오셨나요"}</h1>
        <p className="mt-1 text-sm text-fog">
          {isLogin ? "이메일과 비밀번호로 로그인하세요." : "닉네임은 글과 댓글에 표시돼요."}
        </p>

        <form action={isLogin ? loginAction : signupAction} className="mt-7 space-y-3">
          {!isLogin && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">닉네임</span>
              <input name="nickname" placeholder="2~20자" required minLength={2} maxLength={20} className={field} />
            </label>
          )}
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">이메일</span>
            <input name="email" type="email" required autoComplete="email" className={field} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">비밀번호</span>
            <input
              name="password"
              type="password"
              placeholder="8자 이상"
              required
              minLength={8}
              autoComplete={isLogin ? "current-password" : "new-password"}
              className={field}
            />
          </label>

          {state.error && <p className="text-sm text-maple">{state.error}</p>}
          {state.message && <p className="text-sm text-spruce">{state.message}</p>}

          <button
            type="submit"
            disabled={pending}
            className="mt-2 w-full rounded-xl bg-slate py-3.5 font-bold text-white hover:bg-slate/85 disabled:opacity-50"
          >
            {pending ? "확인 중" : isLogin ? "로그인" : "가입하기"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-fog">
          {isLogin ? "아직 회원이 아니신가요?" : "이미 회원이신가요?"}{" "}
          <button type="button" onClick={() => setMode(isLogin ? "signup" : "login")} className="font-bold text-slate underline underline-offset-4">
            {isLogin ? "회원가입" : "로그인"}
          </button>
        </p>
      </div>
    </main>
  );
}
