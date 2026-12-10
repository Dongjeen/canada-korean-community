// 로그인 뒤 돌아갈 주소(?next=...)를 안전하게 고르기.
// 다른 사이트 주소(https://..., //evil.com)로 보내는 공격을 막으려고 우리 사이트 안의 경로만 허용함.
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/login")) return fallback;
  return value;
}

// 로그인해야 보이는 페이지(내 정보, 관리자, 글쓰기)는 로그아웃 뒤에 남아 있을 수 없음
export function afterLogout(value: unknown): string {
  const next = safeNext(value);
  if (next.startsWith("/me") || next.startsWith("/admin") || /^\/[a-z]+\/write/.test(next)) return "/";
  return next;
}

export function loginHref(next: string) {
  return `/login?next=${encodeURIComponent(next)}`;
}
