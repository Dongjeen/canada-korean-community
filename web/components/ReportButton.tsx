"use client";

import { useActionState, useState } from "react";
import { reportContent, type ReportState } from "@/app/post/actions";

const CATEGORIES = ["사기 의심", "스팸, 광고", "욕설, 혐오", "개인정보 노출", "기타"];

export function ReportButton({
  targetType,
  targetId,
  postId,
}: {
  targetType: "post" | "comment" | "message";
  targetId: number;
  postId: number; // 쪽지 신고는 0
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    reportContent.bind(null, targetType, targetId, postId),
    { error: null } as ReportState
  );

  if (state.done) {
    return <span className="text-spruce">신고 접수됨</span>;
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-fog hover:text-slate">
        신고
      </button>
    );
  }

  return (
    <form action={action} className="mt-2 w-full basis-full space-y-2 rounded-lg border border-line bg-snow p-3 text-[14px]">
      <select
        name="category"
        required
        defaultValue=""
        aria-label="신고 사유"
        className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-[14px]"
      >
        <option value="" disabled>신고 사유 선택</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <input
        name="detail"
        maxLength={200}
        placeholder="자세한 내용 (선택)"
        aria-label="자세한 내용"
        className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-[14px]"
      />
      {state.error && <p className="text-[13px] text-maple">{state.error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="flex-1 rounded-lg border border-line bg-paper py-2 text-[14px]">
          취소
        </button>
        <button type="submit" disabled={pending} className="flex-1 rounded-lg bg-slate py-2 text-[14px] font-medium text-white disabled:opacity-50">
          {pending ? "보내는 중" : "신고하기"}
        </button>
      </div>
    </form>
  );
}
