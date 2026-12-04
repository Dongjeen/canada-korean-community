"use client";

import { useActionState, useState } from "react";
import { reportContent, type ReportState } from "@/app/post/actions";

const CATEGORIES = ["사기 의심", "스팸, 광고", "욕설, 혐오", "개인정보 노출", "기타"];

export function ReportButton({
  targetType,
  targetId,
  postId,
}: {
  targetType: "post" | "comment";
  targetId: number;
  postId: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    reportContent.bind(null, targetType, targetId, postId),
    { error: null } as ReportState
  );

  if (state.done) {
    return <span className="text-xs font-semibold text-spruce">신고 접수됨</span>;
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-fog hover:text-slate">
        신고
      </button>
    );
  }

  return (
    <form action={action} className="mt-2 w-full basis-full space-y-2 rounded-xl border border-frost bg-snow p-3">
      <select
        name="category"
        required
        defaultValue=""
        aria-label="신고 사유"
        className="w-full rounded-lg border border-frost bg-paper px-3 py-2 text-sm"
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
        className="w-full rounded-lg border border-frost bg-paper px-3 py-2 text-sm"
      />
      {state.error && <p className="text-xs text-maple">{state.error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="flex-1 rounded-lg border border-frost bg-paper py-2 text-sm">
          취소
        </button>
        <button type="submit" disabled={pending} className="flex-1 rounded-lg bg-slate py-2 text-sm font-bold text-white disabled:opacity-50">
          {pending ? "보내는 중" : "신고하기"}
        </button>
      </div>
    </form>
  );
}
