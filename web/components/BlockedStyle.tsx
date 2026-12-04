import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 캐시된 목록은 모두에게 똑같으므로, "내가 차단한 사람" 것만 CSS로 가림.
// data-author="작성자ID"가 붙은 요소를 숨기고, data-blocked-notice="작성자ID" 안내문은 보이게 함.
export async function BlockedStyle() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return null;

  const { data } = await supabase.from("blocks").select("blocked_id");
  const ids = (data ?? []).map((b) => b.blocked_id as string).filter((id) => UUID.test(id));
  if (ids.length === 0) return null;

  const css = ids
    .map((id) => `[data-author="${id}"]{display:none!important}[data-blocked-notice="${id}"]{display:block!important}`)
    .join("");
  return <style>{css}</style>;
}
