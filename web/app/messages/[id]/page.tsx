import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginHref } from "@/lib/next-path";
import { CONVERSATION_SELECT, SAFETY_NOTICE, type ConversationRow } from "@/lib/messages";
import { leaveConversation } from "@/app/messages/actions";
import { Panel } from "@/components/Panel";
import { TimeAgo } from "@/components/TimeAgo";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ReportButton } from "@/components/ReportButton";
import { MessageForm, MessageLive } from "@/components/MessageLive";

export const metadata: Metadata = { title: "쪽지", robots: { index: false } };

type Params = Promise<{ id: string }>;

type MessageRow = { id: number; sender_id: string; body: string; is_hidden: boolean; created_at: string };

export default function ConversationPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6 sm:pt-5">
      <div className="max-w-3xl">
        <Suspense fallback={<Panel className="h-96" aria-busy="true">{null}</Panel>}>
          <Conversation params={params} />
        </Suspense>
      </div>
    </main>
  );
}

// 대화 내용은 두 사람만 볼 수 있음 (RLS). 남의 대화 번호를 넣으면 아무것도 안 돌아와서 404.
async function Conversation({ params }: { params: Params }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const me = claims?.claims?.sub;
  if (!me) redirect(loginHref(`/messages/${id}`));

  const [{ data: conv }, { data: msgs }] = await Promise.all([
    supabase.from("conversations").select(CONVERSATION_SELECT).eq("id", id).maybeSingle(),
    supabase.from("messages").select("id, sender_id, body, is_hidden, created_at").eq("conversation_id", id).order("id").limit(500),
  ]);
  if (!conv) notFound();
  const c = conv as unknown as ConversationRow;
  const messages = (msgs ?? []) as MessageRow[];

  const iAmStarter = c.starter_id === me;
  const other = (iAmStarter ? c.owner : c.starter)?.nickname ?? "알 수 없음";
  const otherId = iAmStarter ? c.owner_id : c.starter_id;
  const otherLeft = !!(iAmStarter ? c.owner_left_at : c.starter_left_at);
  // 읽음 표시: 상대가 대화방을 마지막으로 연 시각보다 먼저 보낸 내 쪽지는 읽은 것
  const otherReadAt = iAmStarter ? c.owner_read_at : c.starter_read_at;
  const isRead = (m: MessageRow) => !!otherReadAt && new Date(m.created_at).getTime() <= new Date(otherReadAt).getTime();
  const lastMine = [...messages].reverse().find((m) => m.sender_id === me);
  const { data: myBlock } = await supabase.from("blocks").select("blocked_id").eq("blocked_id", otherId).maybeSingle();

  return (
    <Panel className="flex flex-col">
      {/* 머리: 상대 이름, 무슨 글 대화인지, 나가기 */}
      <div className="flex items-center gap-3 border-b border-frost px-4 py-3">
        <Link href="/messages" className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate hover:bg-snow" aria-label="쪽지함으로">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] font-semibold">{other}</h1>
          {c.post_id ? (
            <Link href={`/post/${c.post_id}`} className="block truncate text-[13px] text-fog underline-offset-2 hover:underline">
              {c.post_title}
            </Link>
          ) : (
            <p className="truncate text-[13px] text-mist">삭제된 글: {c.post_title}</p>
          )}
        </div>
        <form action={leaveConversation.bind(null, c.id)}>
          <ConfirmButton message="대화방을 나갈까요? 쪽지함에서 사라지고, 상대도 더 이상 보낼 수 없어요." className="h-9 rounded-lg border border-line px-3 text-[13.5px] text-fog hover:bg-snow hover:text-slate">
            나가기
          </ConfirmButton>
        </form>
      </div>

      <p className="border-b border-frost bg-snow px-4 py-2.5 text-[13px] text-fog">{SAFETY_NOTICE}</p>

      {/* 쪽지들: 내 것은 오른쪽 진한 말풍선, 상대 것은 왼쪽 옅은 말풍선 */}
      <ol className="flex flex-col gap-3 px-4 py-5" aria-label="쪽지 내용">
        {messages.length === 0 && <li className="py-10 text-center text-[14px] text-mist">첫 쪽지를 보내 보세요.</li>}
        {messages.map((m) => {
          const mine = m.sender_id === me;
          return (
            <li key={m.id} data-message={m.id} className={`flex max-w-[85%] flex-col gap-1 ${mine ? "items-end self-end" : "items-start self-start"}`}>
              <p
                className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[15px] leading-relaxed ${
                  m.is_hidden ? "border border-dashed border-line text-mist" : mine ? "rounded-br-md bg-slate text-white" : "rounded-bl-md bg-snow text-slate"
                }`}
              >
                {m.is_hidden ? "관리자가 숨긴 쪽지예요." : m.body}
              </p>
              <span className="flex flex-wrap items-center gap-x-3 px-1 text-[12px] text-mist">
                <TimeAgo iso={m.created_at} />
                {/* 안 읽은 내 쪽지는 "안 읽음", 읽었으면 마지막 쪽지에만 "읽음" (카톡의 1처럼) */}
                {mine && !isRead(m) && <span className="font-medium text-maple">안 읽음</span>}
                {mine && isRead(m) && m.id === lastMine?.id && <span className="font-medium text-spruce">읽음</span>}
                {!mine && !m.is_hidden && <ReportButton targetType="message" targetId={m.id} postId={0} />}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="border-t border-frost p-3">
        {myBlock ? (
          <p className="py-2 text-center text-[14px] text-fog">차단한 사용자예요. 내 정보의 설정에서 차단을 풀면 쪽지를 보낼 수 있어요.</p>
        ) : otherLeft ? (
          <p className="py-2 text-center text-[14px] text-fog">{other}님이 대화방을 나갔어요.</p>
        ) : (
          <MessageForm conversationId={c.id} />
        )}
      </div>
      <MessageLive conversationId={c.id} count={messages.length} />
    </Panel>
  );
}
