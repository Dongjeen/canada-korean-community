# AGENTS.md — AI 코딩 도구가 이 저장소에서 지킬 규칙

이 파일은 Claude Code, Cursor, Codex 같은 AI 코딩 도구를 위한 규칙입니다.
사람이 읽어도 됩니다. 프로젝트 소개는 README.md를 보세요.

## 작업 방식

- `main` 브랜치에 직접 커밋하지 마세요. `main`은 push되는 즉시 Vercel 실서비스로 배포됩니다.
  작업은 `feat/...`, `fix/...` 브랜치에서 하고 Pull Request로 올립니다.
- 커밋 메시지는 `feat:`, `fix:`, `design:`, `docs:`, `chore:` 로 시작합니다.
- PR을 올리기 전에 `web` 폴더에서 아래 두 명령이 에러 없이 끝나야 합니다.
  ```
  npx tsc --noEmit
  npm run build
  ```
- 쿼리를 바꿨다면 `npm run dev`로 실제 화면에서 확인합니다. 타입 검사로는 쿼리 문자열 오류가 잡히지 않습니다.

## 기술 버전 (예전 방식으로 쓰지 말 것)

- **Next.js 16** (App Router), React 19, TypeScript, Tailwind CSS 4
- `next.config.ts`에 `cacheComponents: true`가 켜져 있습니다.
- **`middleware.ts`가 아니라 `web/proxy.ts`** 입니다. Next.js 16에서 이름이 바뀌었습니다.
- `cookies()`, `params`, `searchParams`는 모두 `await` 해야 합니다.
- Supabase는 `@supabase/ssr`를 씁니다. `@supabase/auth-helpers-nextjs`는 쓰지 않습니다.

## Next.js 규칙

- 서버 컴포넌트에서 DB나 로그인 정보를 읽는 부분은 **반드시 `<Suspense>`로 감싼 별도 async 컴포넌트**에 둡니다.
  페이지의 default export는 async가 아닌 껍데기로 두고, 동적인 부분만 Suspense 안에 넣습니다.
  (예: `web/components/BoardPage.tsx`, `web/app/post/[id]/page.tsx`)
- 서버에서 Supabase 클라이언트는 `@/lib/supabase/server`의 `createClient()`만 씁니다.
  이 함수 안에 `await connection()`이 있어서 "Blocking Route"나 `Date.now()` 경고를 막아 줍니다.
- 로그인 사용자 확인은 `supabase.auth.getClaims()`를 씁니다. 서버 코드에서 `getSession()`을 믿지 마세요.
- 닉네임은 `claims.user_metadata.nickname`에 있습니다. 헤더 표시용으로 `profiles`를 다시 조회하지 마세요.
- 데이터 변경은 Server Actions(`"use server"`)로 합니다. `redirect()`는 `try/catch` 안에 넣지 않습니다.
- 클라이언트 컴포넌트(`"use client"`)는 꼭 필요한 작은 조각만 만듭니다 (버튼, 폼).
- 페이지가 화면에 그려질 때 DB 값을 바꾸지 마세요(조회수 등). 링크 prefetch 때문에 부풀려집니다.
  브라우저에서 `useEffect`로 처리합니다 (`web/components/ViewCount.tsx` 참고).
- Supabase 쿼리 빌더는 `await`나 `.then()`을 붙여야 실제로 전송됩니다.

## Supabase / DB 규칙

- **권한은 DB가 지킵니다.** 화면에서 버튼을 숨기는 것은 편의일 뿐입니다.
  새 테이블을 만들면 반드시 `enable row level security`와 정책을 같이 작성합니다.
- 사용자가 직접 넣으면 안 되는 칼럼(`author_id`, `views`, `is_hidden`, `role` 등)은
  `revoke insert, update ... ; grant insert (허용 칼럼들) ...` 패턴으로 막습니다.
  `author_id`, `user_id` 같은 칼럼은 `default auth.uid()`로 채웁니다.
- **기존 마이그레이션 파일은 절대 수정하지 않습니다.** 이미 운영 DB에 적용됐습니다.
  변경이 필요하면 `supabase/migrations/`에 새 파일(`YYYYMMDDHHMMSS_설명.sql`)을 추가합니다.
- `npx supabase db push --remote`는 **저장소 주인만** 실행합니다. 마이그레이션은 PR에 파일로만 올리세요.
- `posts`와 `profiles`는 작성자 관계와 `likes`를 통한 관계 두 가지로 연결돼 있습니다.
  임베드할 때 외래키를 지정합니다: `author:profiles!posts_author_id_fkey(nickname)`
  (안 하면 `PGRST201` 에러) 댓글은 `profiles!comments_author_id_fkey`.
- 에러 구분은 메시지가 아니라 코드로 합니다. 예: `23505` = unique 위반.
- 지역 코드는 DB에 대문자(`AB`, `TERR`), URL에는 소문자 slug(`ab`, `terr`)로 씁니다. `web/lib/constants.ts` 참고.

## 보안

- `service_role` 키나 `sb_secret_...` 키를 코드, `.env.example`, 커밋에 넣지 마세요.
  `NEXT_PUBLIC_`이 붙은 환경 변수는 브라우저에 공개됩니다.
- `.env.local`은 커밋하지 않습니다 (`.gitignore`에 있음).

## 디자인 규칙

- 색은 `web/app/globals.css`의 `@theme` 토큰만 씁니다:
  `snow`(배경) `paper`(패널) `slate`(글자) `fog`(보조 글자) `frost`(선) `maple`(빨강) `spruce`(초록).
  `text-red-600`, `bg-gray-50` 같은 Tailwind 기본 색을 새로 쓰지 마세요.
- 빨강(`maple`)은 단풍잎, 화면당 핵심 버튼 하나(글쓰기 등), 댓글 수에만 씁니다.
- 모바일 우선입니다. 기본 클래스는 휴대폰, `lg:`는 PC입니다.
- 글 목록은 카드 나열이 아니라 구분선이 있는 줄 목록(`divide-y`)입니다.
- 메타 정보를 `A · B · C`처럼 가운뎃점으로 잇지 말고 간격(`gap-x-3`)으로 나눕니다.
- 버튼 문구는 동작을 그대로 씁니다 ("글 올리기", "신고하기"). 화살표(→)를 붙이지 않습니다.
