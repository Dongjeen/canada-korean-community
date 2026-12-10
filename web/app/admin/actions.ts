"use server";

import { revalidatePath, updateTag } from "next/cache";
import { POSTS_TAG } from "@/lib/queries";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// 관리자인지 확인 (DB도 RLS로 한 번 더 막지만, 화면 단에서도 먼저 걸러냄)
async function requireAdmin() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) redirect("/");
  return supabase;
}

type TargetType = "post" | "comment" | "message";

// 숨기고, 같은 대상에 들어온 열린 신고를 모두 '처리 완료'로
export async function hideTarget(targetType: TargetType, targetId: number) {
  const supabase = await requireAdmin();
  const { error } = await supabase.rpc("set_hidden", { p_type: targetType, p_id: targetId, p_hidden: true });
  if (error) throw new Error(error.message);

  await supabase
    .from("reports")
    .update({ status: "resolved" })
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .eq("status", "open");

  updateTag(POSTS_TAG); // 숨긴 글이 캐시된 목록에서도 사라지게
  revalidatePath("/admin");
}

// 신고만 닫기: 문제없음이면 'rejected', 이미 숨겨 둔 대상이면 'resolved'
export async function closeReports(targetType: TargetType, targetId: number, status: "resolved" | "rejected") {
  const supabase = await requireAdmin();
  await supabase
    .from("reports")
    .update({ status })
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .eq("status", "open");
  revalidatePath("/admin");
}

// 실수로 숨겼을 때 되돌리기
export async function unhideTarget(targetType: TargetType, targetId: number) {
  const supabase = await requireAdmin();
  const { error } = await supabase.rpc("set_hidden", { p_type: targetType, p_id: targetId, p_hidden: false });
  if (error) throw new Error(error.message);
  updateTag(POSTS_TAG);
  revalidatePath("/admin");
}
