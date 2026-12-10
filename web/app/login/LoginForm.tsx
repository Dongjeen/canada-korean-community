"use client";

import { useActionState, useState } from "react";
import { login, signup, type AuthState } from "./actions";

const initialState: AuthState = { error: null };
const field =
  "h-12 w-full rounded-lg border border-frost px-3.5 text-[16px] placeholder:text-mist focus:border-slate focus:outline-none";

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState(login, initialState);
  const [signupState, signupAction, signupPending] = useActionState(signup, initialState);

  const isLogin = mode === "login";
  const state = isLogin ? loginState : signupState;
  const pending = isLogin ? loginPending : signupPending;

  return (
    <>
      <h1 className="text-[22px] font-semibold">{isLogin ? "로그인" : "회원가입"}</h1>

      <form action={isLogin ? loginAction : signupAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />
        {!isLogin && (
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-medium">닉네임</span>
            <input name="nickname" placeholder="2~20자, 글과 댓글에 표시돼요" required minLength={2} maxLength={20} className={field} />
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-medium">이메일</span>
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-medium">비밀번호</span>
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

        {state.error && <p className="text-[14px] text-maple">{state.error}</p>}
        {state.message && <p className="text-[14px] text-spruce">{state.message}</p>}

        <button
          type="submit"
          disabled={pending}
          className="h-12 w-full rounded-lg bg-slate text-[16px] font-medium text-white hover:bg-slate/85 disabled:opacity-50"
        >
          {pending ? "확인 중" : isLogin ? "로그인" : "가입하기"}
        </button>
      </form>

      <p className="mt-6 border-t border-frost pt-6 text-center text-[14px] text-fog">
        {isLogin ? "계정이 없으신가요?" : "이미 계정이 있으신가요?"}{" "}
        <button type="button" onClick={() => setMode(isLogin ? "signup" : "login")} className="font-medium text-slate underline underline-offset-4">
          {isLogin ? "회원가입" : "로그인"}
        </button>
      </p>
    </>
  );
}
