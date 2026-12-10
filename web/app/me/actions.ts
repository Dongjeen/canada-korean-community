"use server";

import { refresh, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { provinceByCode } from "@/lib/constants";
import { POSTS_TAG } from "@/lib/queries";

export type SettingsState = { error: string | null; message?: string };

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) throw new Error("로그인이 필요해요.");
  return { supabase, userId };
}

// 닉네임 변경: profiles(글·댓글에 보이는 이름)와 로그인 정보(헤더에 보이는 이름) 둘 다 바꿈
export async function updateNickname(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  if (nickname.length < 2 || nickname.length > 20) return { error: "닉네임은 2~20자로 입력해 주세요." };

  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("profiles").update({ nickname }).eq("id", userId);
  if (error) {
    // 23505 = 같은 닉네임이 이미 있음 (profiles.nickname은 unique)
    return { error: error.code === "23505" ? "이미 쓰고 있는 닉네임이에요." : `변경 실패: ${error.message}` };
  }
  // 헤더는 출입증(토큰) 안의 user_metadata.nickname을 읽음. 정보를 바꾼 뒤 출입증을 새로 받아야
  // 새 닉네임이 담긴 토큰이 쿠키에 들어감 (안 그러면 토큰이 갱신될 때까지 옛 닉네임이 보임)
  await supabase.auth.updateUser({ data: { nickname } });
  await supabase.auth.refreshSession();

  updateTag(POSTS_TAG); // 글 목록의 글쓴이 이름도 새로
  refresh();
  return { error: null, message: "닉네임을 바꿨어요." };
}

// 내 지역 변경: 홈에 "내 지역 바로가기"로 보임
export async function updateHomeProv(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const code = String(formData.get("home_prov") ?? "");
  if (code && !provinceByCode(code)) return { error: "지역을 다시 골라 주세요." };

  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("profiles").update({ home_prov: code || null }).eq("id", userId);
  if (error) return { error: `변경 실패: ${error.message}` };

  refresh();
  return { error: null, message: code ? `내 지역을 ${provinceByCode(code)?.name}(으)로 정했어요.` : "내 지역을 지웠어요." };
}
