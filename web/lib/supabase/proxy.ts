import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// proxy.ts는 모든 요청(페이지 이동, 미리 받기 포함)보다 먼저, 사용자와 가장 가까운 서버에서 돕니다.
// 여기서 매번 Supabase(캐나다)에 물어보면 한국·밴쿠버에서 누를 때마다 바다를 건너 다녀와야 해서 느려집니다.
// 그래서 출입증(로그인 토큰)의 만료 시각을 쿠키에서 직접 읽고, 곧 만료될 때만 Supabase에 새로 받아 옵니다.
// (여기서는 "로그인했는지" 판단하지 않습니다. 그건 각 페이지의 getClaims()가 서명까지 확인합니다.)
const REFRESH_BEFORE_SECONDS = 120;

function tokenExpiresAt(request: NextRequest): number | null {
  // 쿠키 이름: sb-<프로젝트>-auth-token, 길면 .0 .1 ... 조각으로 나뉨
  const parts = request.cookies
    .getAll()
    .filter((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => Number(a.name.split(".").pop()) - Number(b.name.split(".").pop()));
  if (parts.length === 0) return null;
  try {
    let raw = parts.map((c) => c.value).join("");
    if (raw.startsWith("base64-")) {
      raw = Buffer.from(raw.slice("base64-".length), "base64url").toString("utf8");
    }
    const session = JSON.parse(raw) as { expires_at?: number };
    return typeof session.expires_at === "number" ? session.expires_at : null;
  } catch {
    return null; // 모양을 모르겠으면 아래에서 원래대로 Supabase에 확인
  }
}

export async function updateSession(request: NextRequest) {
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  // 1) 로그인 안 한 사람: 확인할 게 없으니 바로 통과
  if (!hasAuthCookie) return NextResponse.next({ request });

  // 2) 출입증이 아직 넉넉히 남음: 바로 통과 (Supabase에 안 감)
  const exp = tokenExpiresAt(request);
  if (exp !== null && exp - Date.now() / 1000 > REFRESH_BEFORE_SECONDS) {
    return NextResponse.next({ request });
  }

  // 3) 곧 만료되거나 읽을 수 없음: Supabase에서 새 출입증을 받아 쿠키에 넣음
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
        },
      },
    }
  );

  // 주의: createServerClient와 getClaims() 사이에 다른 코드를 넣지 말 것.
  await supabase.auth.getClaims();

  return supabaseResponse;
}
