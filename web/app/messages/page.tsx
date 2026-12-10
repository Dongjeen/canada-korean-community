import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginHref } from "@/lib/next-path";
import { MESSAGE_ERRORS, CONVERSATION_SELECT, type ConversationRow } from "@/lib/messages";
import { Panel, PanelHead } from "@/components/Panel";
import { TimeAgo } from "@/components/TimeAgo";
import { InboxRefresh } from "@/components/MessageLive";

export const metadata: Metadata = { title: "쪽지함", robots: { index: false } };

type SP = Promise<{ error?: string }>;

export default function MessagesPage({ searchParams }: { searchParams: SP }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6 sm:pt-5">
      <div className="max-w-3xl">
        <Panel>
          <PanelHead title="쪽지함" />
          <Suspense fallback={<div className="h-40" aria-busy="true" />}>
            <Inbox searchParams={searchParams} />
          </Suspense>
        </Panel>
      </div>
    </main>
  );
}

// 사람마다 다른 목록이라 Suspense 안에서 로그인 사용자 기준으로 읽음 (RLS가 내 대화만 돌려줌)
async function Inbox({ searchParams }: { searchParams: SP }) {
  const { error: errorCode } = await searchParams;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const me = claims?.claims?.sub;
  if (!me) redirect(loginHref("/messages"));

  const { data } = await supabase
    .from("conversations")
    .select(CONVERSATION_SELECT)
    .order("last_message_at", { ascending: false })
    .limit(100);
  // 내가 나간 대화와, 아직 아무도 안 보낸 빈 대화는 빼고 보여 줌
  const rows = ((data ?? []) as unknown as ConversationRow[]).filter((c) => {
    const left = c.starter_id === me ? c.starter_left_at : c.owner_left_at;
    return !left && c.last_sender_id !== null;
  });

  return (
    <>
      <InboxRefresh />
      {errorCode && MESSAGE_ERRORS[errorCode] && (
        <p role="alert" className="border-b border-frost bg-maple-soft px-4 py-3 text-[14px] text-maple-dark">
          {MESSAGE_ERRORS[errorCode]}
        </p>
      )}
      {rows.length === 0 ? (
        <div className="px-4 py-16 text-center">
          <p className="text-[15px] text-fog">아직 주고받은 쪽지가 없어요.</p>
          <p className="mt-1 text-[13.5px] text-mist">글쓴이 닉네임이나 글 아래의 &quot;쪽지 보내기&quot;로 글쓴이에게 쪽지를 보낼 수 있어요.</p>
        </div>
      ) : (
        <ul>
          {rows.map((c) => {
            const iAmStarter = c.starter_id === me;
            const other = (iAmStarter ? c.owner : c.starter)?.nickname ?? "알 수 없음";
            const readAt = iAmStarter ? c.starter_read_at : c.owner_read_at;
            const unread = c.last_sender_id !== me && (!readAt || c.last_message_at > readAt);
            return (
              <li key={c.id} className="border-b border-frost last:border-b-0">
                <Link href={`/messages/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-snow">
                  <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-snow text-[15px] font-semibold text-fog">
                    {other.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2.5">
                      <span className="truncate text-[15px] font-medium">{other}</span>
                      <span className="shrink-0 text-[12.5px] text-mist">
                        <TimeAgo iso={c.last_message_at} />
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[14px] text-fog">{c.last_body}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-mist">{c.post_title}</span>
                  </span>
                  {unread && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-maple px-1.5 text-[11.5px] font-semibold text-white">
                      <span className="sr-only">안 읽음</span>N
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
