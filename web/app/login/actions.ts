"use server";

import { refresh } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { afterLogout, safeNext } from "@/lib/next-path";

export type AuthState = {
  error: string | null;
  message?: string;
};

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "이메일 또는 비밀번호가 맞지 않아요." };
  }

  // 로그인 화면은 기록에서 지우고(replace) 원래 보던 곳으로
  redirect(next, RedirectType.replace);
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (nickname.length < 2 || nickname.length > 20) {
    return { error: "닉네임은 2~20자로 입력해 주세요." };
  }
  if (password.length < 8) {
    return { error: "비밀번호는 8자 이상이어야 해요." };
  }

  const supabase = await createClient();

  // 닉네임 중복 미리 확인 (profiles는 누구나 조회 가능하도록 RLS를 열어 둠)
  const { data: taken } = await supabase.from("profiles").select("id").eq("nickname", nickname).maybeSingle();
  if (taken) {
    return { error: "이미 사용 중인 닉네임이에요." };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nickname } }, // DB 트리거가 이 값으로 profiles 행을 만듦
  });

  if (error) {
    if (error.code === "user_already_exists" || error.message.includes("already registered")) {
      return { error: "이미 가입된 이메일이에요." };
    }
    if (error.message.includes("Database error")) {
      return { error: "이미 사용 중인 닉네임이에요." };
    }
    return { error: `회원가입 실패: ${error.message}` };
  }

  // 이메일 인증이 켜져 있으면 세션이 없음 → 메일 확인 안내
  if (!data.session) {
    return { error: null, message: "확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요." };
  }

  redirect(next, RedirectType.replace);
}

export async function logout(formData: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  // 사이트 전체를 다시 만들 필요 없음: 로그인 표시는 요청마다 새로 그리는 부분이라 지금 화면만 새로 고침
  refresh();
  redirect(afterLogout(formData.get("next")), RedirectType.replace);
}
