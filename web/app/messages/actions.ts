"use server";

import { refresh } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginHref } from "@/lib/next-path";
import { MESSAGE_ERRORS, messageErrorText } from "@/lib/messages";

export type SendState = { error: string | null; ok?: boolean };

// 글의 "쪽지 보내기": 대화방을 만들거나(이미 있으면 그 방) 열어 줌
export async function startConversation(postId: number) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect(loginHref(`/post/${postId}`));

  const { data, error } = await supabase.rpc("start_conversation", { p_post_id: postId });
  if (error || typeof data !== "number") {
    redirect(`/messages?error=${encodeURIComponent(error?.code ?? "MS004")}`);
  }
  redirect(`/messages/${data}`);
}

export async function sendMessage(conversationId: number, _prev: SendState, formData: FormData): Promise<SendState> {
  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 1 || body.length > 1000) return { error: MESSAGE_ERRORS["23514"] };

  const supabase = await createClient();
  const { error } = await supabase.rpc("send_message", { p_conversation_id: conversationId, p_body: body });
  if (error) return { error: messageErrorText(error.code, error.message) };

  refresh();
  return { error: null, ok: true };
}

export async function leaveConversation(conversationId: number) {
  const supabase = await createClient();
  await supabase.rpc("leave_conversation", { p_conversation_id: conversationId });
  redirect("/messages", RedirectType.replace);
}
