"use server";

import { refresh, revalidatePath, updateTag } from "next/cache";
import { POSTS_TAG } from "@/lib/queries";
import { redirect, RedirectType } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { findProvince, isBoardId } from "@/lib/constants";

export type FormState = { error: string | null };

// 로그인 안 했으면 로그인 페이지로 보냄
async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");
  return { supabase, userId };
}

export async function createPost(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireUser();

  const prov = findProvince(String(formData.get("prov") ?? ""));
  const board = String(formData.get("board") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const price = String(formData.get("price") ?? "").trim() || null;

  // DB의 check 제약과 같은 규칙을 먼저 검사 → 친절한 에러 메시지
  if (!prov) return { error: "지역이 올바르지 않아요." };
  if (!isBoardId(board)) return { error: "게시판을 선택해 주세요." };
  if (title.length < 1 || title.length > 80) return { error: "제목은 1~80자로 입력해 주세요." };
  if (body.length < 1 || body.length > 2000) return { error: "내용은 1~2000자로 입력해 주세요." };
  if (price && price.length > 30) return { error: "가격은 30자 이내로 입력해 주세요." };

  const { data, error } = await supabase
    .from("posts")
    .insert({ prov: prov.code, board, title, body, price })
    .select("id")
    .single();

  if (error || !data) {
    return { error: `글 등록 실패: ${error?.message ?? "알 수 없는 오류"}` };
  }

  updateTag(POSTS_TAG); // 캐시된 목록에 새 글이 바로 보이게
  // 글쓰기 화면을 기록에서 바꿔치기 → 상세에서 뒤로 가면 글쓰기가 아니라 게시판으로
  redirect(`/post/${data.id}`, RedirectType.replace);
}

export async function deletePost(postId: number, provSlug: string) {
  const { supabase } = await requireUser();
  // RLS가 "본인 또는 관리자만 삭제"를 보장함
  await supabase.from("posts").delete().eq("id", postId);
  updateTag(POSTS_TAG);
  // 삭제된 글 화면을 기록에서 바꿔치기 → 뒤로 가도 지워진 글이 다시 나오지 않음
  redirect(`/${provSlug}`, RedirectType.replace);
}

export async function toggleLike(postId: number) {
  const { supabase, userId } = await requireUser();

  const { data: existing } = await supabase
    .from("likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) {
    await supabase.from("likes").delete().eq("post_id", postId).eq("user_id", userId);
  } else {
    // user_id는 DB 기본값 auth.uid()가 채움
    await supabase.from("likes").insert({ post_id: postId });
  }

  updateTag(POSTS_TAG);
  revalidatePath(`/post/${postId}`);
}

export async function addComment(postId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const body = String(formData.get("body") ?? "").trim();

  if (body.length < 1 || body.length > 300) {
    return { error: "댓글은 1~300자로 입력해 주세요." };
  }

  const { error } = await supabase.from("comments").insert({ post_id: postId, body });
  if (error) return { error: `댓글 등록 실패: ${error.message}` };

  updateTag(POSTS_TAG);
  revalidatePath(`/post/${postId}`);
  return { error: null };
}

export async function deleteComment(commentId: number, postId: number) {
  const { supabase } = await requireUser();
  await supabase.from("comments").delete().eq("id", commentId);
  updateTag(POSTS_TAG);
  revalidatePath(`/post/${postId}`);
}

// ---------- 신고 · 차단 ----------

export type ReportState = { error: string | null; done?: boolean };

export async function reportContent(
  targetType: "post" | "comment" | "message",
  targetId: number,
  postId: number,
  _prev: ReportState,
  formData: FormData
): Promise<ReportState> {
  const { supabase } = await requireUser();

  const category = String(formData.get("category") ?? "").trim();
  const detail = String(formData.get("detail") ?? "").trim();
  if (!category) return { error: "신고 사유를 선택해 주세요." };

  const reason = (detail ? `${category}: ${detail}` : category).slice(0, 300);

  const { error } = await supabase
    .from("reports")
    .insert({ target_type: targetType, target_id: targetId, reason });

  if (error) {
    // 23505 = unique 위반 → 같은 사람이 같은 대상을 이미 신고함
    if (error.code === "23505") return { error: null, done: true };
    return { error: `신고 실패: ${error.message}` };
  }

  if (postId > 0) revalidatePath(`/post/${postId}`);
  return { error: null, done: true };
}

export async function blockUser(blockedId: string, redirectTo: string) {
  const { supabase, userId } = await requireUser();
  if (blockedId === userId) return;

  const { error } = await supabase.from("blocks").insert({ blocked_id: blockedId });
  // 이미 차단한 사람이면(23505) 그냥 넘어감
  if (error && error.code !== "23505") throw new Error(error.message);

  refresh();
  redirect(redirectTo, RedirectType.replace);
}

export async function unblockUser(blockedId: string) {
  const { supabase, userId } = await requireUser();
  await supabase.from("blocks").delete().eq("blocker_id", userId).eq("blocked_id", blockedId);
  refresh();
}
