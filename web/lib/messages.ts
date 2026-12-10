// 쪽지 DB 함수가 돌려주는 에러 코드 → 사람이 읽는 문장
// (코드는 supabase/migrations/20261210090000_messages.sql 맨 위 설명 참고. 앱 src/lib/messages.ts와 같은 문장)
export const MESSAGE_ERRORS: Record<string, string> = {
  MS001: "차단 관계인 사용자와는 쪽지를 주고받을 수 없어요.",
  MS002: "너무 자주 보내고 있어요. 잠시 뒤에 다시 보내 주세요.",
  MS003: "내 글에는 쪽지를 보낼 수 없어요.",
  MS004: "대화를 찾을 수 없어요.",
  MS005: "상대가 대화방을 나가서 더 보낼 수 없어요.",
  "23514": "쪽지는 1~1000자로 써 주세요.",
};

export function messageErrorText(code: string | undefined, message = "") {
  return (code && MESSAGE_ERRORS[code]) || `보내지 못했어요. ${message}`.trim();
}

// 거래 사기 주의 문구 (대화방 맨 위)
export const SAFETY_NOTICE =
  "외부 메신저로 옮기자고 하거나 돈을 먼저 보내 달라고 하면 사기일 수 있어요. 직접 만나서 확인하고 거래하세요.";

// 쪽지함·대화방에서 읽는 대화방 칼럼. profiles와 두 번 연결돼 있어 외래키를 지정 (안 하면 PGRST201)
export type ConversationRow = {
  id: number;
  post_id: number | null;
  post_title: string;
  starter_id: string;
  owner_id: string;
  last_message_at: string;
  last_sender_id: string | null;
  last_body: string;
  starter_read_at: string | null;
  owner_read_at: string | null;
  starter_left_at: string | null;
  owner_left_at: string | null;
  starter: { nickname: string } | null;
  owner: { nickname: string } | null;
};

export const CONVERSATION_SELECT =
  "id, post_id, post_title, starter_id, owner_id, last_message_at, last_sender_id, last_body, starter_read_at, owner_read_at, starter_left_at, owner_left_at, starter:profiles!conversations_starter_id_fkey(nickname), owner:profiles!conversations_owner_id_fkey(nickname)";
