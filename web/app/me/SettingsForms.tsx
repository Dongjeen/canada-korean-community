"use client";

import { useActionState, useEffect } from "react";
import { PROVINCES } from "@/lib/constants";
import { updateHomeProv, updateNickname, type SettingsState } from "./actions";

const initial: SettingsState = { error: null };
const field = "h-11 w-full rounded-lg border border-line bg-paper px-3 text-[15px] outline-none focus:border-slate";
const button = "h-11 shrink-0 rounded-lg bg-slate px-4 text-[15px] font-medium text-white hover:bg-slate/85 disabled:opacity-50";

function Result({ state }: { state: SettingsState }) {
  if (state.error) return <p className="mt-1.5 text-[13.5px] text-maple">{state.error}</p>;
  if (state.message) return <p className="mt-1.5 text-[13.5px] text-spruce">{state.message}</p>;
  return null;
}

export function NicknameForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState(updateNickname, initial);
  return (
    <form action={action}>
      <label htmlFor="nickname" className="mb-1.5 block text-[14px] font-medium">
        닉네임
      </label>
      <div className="flex gap-2">
        <input id="nickname" name="nickname" defaultValue={current} required minLength={2} maxLength={20} className={field} />
        <button type="submit" disabled={pending} className={button}>
          바꾸기
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}

export function HomeProvForm({ current }: { current: string | null }) {
  const [state, action, pending] = useActionState(updateHomeProv, initial);
  // 저장되면 헤더의 지역 메뉴가 "내 지역"을 다시 읽게 알림
  useEffect(() => {
    if (state.message) window.dispatchEvent(new Event("home-prov:changed"));
  }, [state]);
  return (
    <form action={action}>
      <label htmlFor="home_prov" className="mb-1.5 block text-[14px] font-medium">
        내 지역 <span className="font-normal text-fog">위쪽 지역 메뉴에 바로가기로 보여요</span>
      </label>
      <div className="flex gap-2">
        <select id="home_prov" name="home_prov" defaultValue={current ?? ""} className={field}>
          <option value="">정하지 않음</option>
          {PROVINCES.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </select>
        <button type="submit" disabled={pending} className={button}>
          저장
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}
