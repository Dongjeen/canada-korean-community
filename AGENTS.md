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

- 모두에게 똑같은 데이터(글 목록, 글 본문)는 `web/lib/queries.ts`의 `"use cache"` 함수로 읽고,
  `generateStaticParams`로 미리 만들어 둡니다. 이런 페이지는 Suspense 없이 바로 그립니다
  (로딩 뼈대가 보이면 React가 일부러 더 기다려서 느려집니다). 예: `web/components/BoardPage.tsx`
- 로그인 정보나 사람마다 다른 데이터(좋아요 여부, 내 글인지, 차단 목록)를 읽는 부분은
  **`<Suspense>`로 감싼 별도 async 컴포넌트**에 둡니다. 예: `web/app/post/[id]/page.tsx`의 `PostActions`
- 글·댓글·좋아요를 바꾸는 서버 액션은 `updateTag(POSTS_TAG)`로 캐시를 비웁니다.
- 캐시 함수는 `"use cache: remote"`와 `cacheLife(LIVE)`(30초)를 씁니다. 5분으로 두었더니 조회수가 안 오르는 것처럼 보였습니다.
  그냥 `"use cache"`는 쓰지 않습니다. 그냥 `"use cache"`는 서버 한 대의 메모리에만 남아서
  Vercel에서는 캐시가 자주 비고, 그때마다 캐나다 DB까지 다녀와 느려집니다.
- `web/proxy.ts`(→ `lib/supabase/proxy.ts`)는 모든 요청 앞에서 사용자와 가까운 서버에서 돕니다. 여기서 DB나 Supabase를
  부르면 모든 클릭이 느려집니다. 지금은 로그인 토큰이 곧 만료될 때만 Supabase에 갑니다. 여기에 다른 조회를 넣지 마세요.
- 글꼴은 `app/layout.tsx`의 `<link>`로 받습니다. CSS 안에서 `@import url(...)`로 받지 않습니다 (차례로 받아서 느려짐).
- 뉴스는 `web/lib/news.ts`(Google 뉴스 한국어 RSS)에서 제목·언론사·시간·링크만 가져옵니다. 기사 본문을 긁어 오지 마세요.
  RSS를 금지한 언론사 사이트를 직접 스크래핑하지 않습니다. 캐시는 `cacheLife("hours")`.
- 로그인 화면으로 보낼 때는 `loginHref(지금 주소)`(`web/lib/next-path.ts`)를 써서 로그인 후 원래 화면으로 돌아오게 합니다.
- 브라우저 기록을 쌓지 말아야 하는 이동(로그인 후, 글 올린 후, 삭제 후)은 `redirect(주소, RedirectType.replace)`.
- 날짜를 "3분 전"처럼 보여 줄 때는 `components/TimeAgo.tsx`를 씁니다. 서버에서 `Date.now()`를 쓰지 마세요.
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

사이트 이름은 **단풍마당**(단풍 + 마당: 캐나다 한인이 모이는 마당)입니다. 로고는 `components/Logo.tsx`
(빨간 둥근 네모 안의 흰 단풍잎 + "단풍마당" + 작은 "캐나다 한인 커뮤니티"), 파비콘은 `app/icon.svg`.
목표는 "한국 사람이 익숙한 카페형 게시판"입니다. 화려함보다 읽기 편한 것이 우선입니다.

- 색은 `web/app/globals.css`의 `@theme` 토큰만 씁니다:
  `canvas`(페이지 회색 바탕) `paper`(흰 상자) `snow`(표 머리·가격 상자 같은 옅은 바탕) `slate`(글자) `fog`(보조 글자)
  `mist`(날짜·조회수처럼 가장 옅은 글자, 그래도 흰 바탕 대비 4.5:1 이상) `frost`(구분선. 글자색으로 쓰지 않음)
  `line`(버튼·입력칸 테두리. `frost`는 흰 바탕에서 버튼 경계가 안 보여서 따로 둠) `maple`(빨강) `spruce`(지역 이름).
  `text-red-600`, `bg-gray-50` 같은 Tailwind 기본 색을 새로 쓰지 마세요.
- 정보를 구분하는 색은 `web/lib/constants.ts`에 있습니다. 게시판은 `BOARDS[].color/tint`
  (`components/BoardTag.tsx`로 표시), 지역은 `PROVINCES[].acc/bg`(홈 타일, 게시판 상단 띠, 목록의 지역 이름).
  새 게시판이나 지역을 추가하면 색도 같이 정합니다.
- **색은 고루, 빨강은 아껴서.** 게시판 태그와 카테고리 아이콘은 어디서나 게시판마다 고유 색(`BOARDS[].color/tint`)입니다.
  지역 색(`prov.acc`)은 지역 이름, 지역 상자 왼쪽 띠, 인기 글 번호에만 씁니다. 한 화면을 지역 색 하나로 칠하지 않습니다
  (앨버타를 빨강으로 칠했더니 눈이 아프다는 의견이 있었음. 그래서 앨버타는 주 꽃 들장미 분홍).
- 카테고리(게시판)는 아이콘 버튼(`components/BoardIcon.tsx`)입니다. 휴대폰 4칸×2줄, PC 한 줄 8칸으로 잘리지 않게 다 보여 줍니다.
  선택된 카테고리는 그 게시판의 옅은 색 바탕 + 게시판 색 테두리 + `font-semibold`.
- 페이지 바탕은 옅은 회색(`canvas`), 내용은 흰 상자(`components/Panel.tsx`의 `Panel`, `PanelHead`)에 담습니다.
  휴대폰에서는 상자가 화면 끝까지 붙고 회색 틈으로 구분, 넓은 화면에서는 `rounded-xl`. 그림자는 쓰지 않습니다.
- 지역 페이지 PC 오른쪽에는 "인기 글"과 "한인 뉴스"를 둡니다. 화면 폭은 `max-w-6xl`, 위 여백은 `pt-4`~`pt-5`.
- 그리드에서 본문 칸은 `minmax(0,1fr)`로 씁니다. 그냥 `1fr`이면 휴대폰에서 긴 제목이 잘리지 않고 화면 밖으로 밀립니다.
- 상자 안의 줄은 얇은 선(`border-frost`)으로 나눕니다.
- 글자 굵기: 본문과 목록 제목은 보통(400), 이름·라벨은 `font-medium`(500), 페이지 제목만 `font-semibold`(600).
  `font-bold`, `font-extrabold`, `tracking-tight`는 쓰지 않습니다.
- 글자 크기는 픽셀로 씁니다: 본문 17px(상세), 목록 15px, 보조 13~14px, 페이지 제목 22~24px.
- 둥근 모서리: 입력칸·버튼·작은 상자는 `rounded-lg`/`rounded-md`, 좋아요 버튼만 `rounded-full`.
- 빨강(`maple`)은 단풍잎 로고, 글쓰기·글 올리기·쪽지 보내기(대화방) 버튼, 댓글 수, 안 읽은 쪽지 표시에만 씁니다. 지역 색으로 빨강을 쓰지 않습니다.
  (헤더 위쪽의 얇은 빨간 띠는 어설퍼 보인다는 의견으로 없앴습니다.)
- 지역·게시판 목록은 `components/BoardList.tsx`: 정렬(최신·조회·댓글·좋아요), 기간(오늘·1주일·1개월), 20개씩 페이지 번호.
  최신 300개를 받아 두고 브라우저에서 고르므로 주소(`?sort=&period=&page=`)만 바뀌고 바로 그려집니다.
  게시판 글이 300개를 넘기 시작하면 서버에서 페이지를 나누는 방식으로 바꿔야 합니다.
- 목록의 조회수는 `components/LiveViews.tsx`가 화면이 보일 때마다 DB에서 새로 받아 바꿔 끼웁니다
  (뒤로 가기로 돌아오면 브라우저가 옛 화면을 다시 쓰기 때문).
- 검색은 헤더 오른쪽 버튼(`/search`)과 게시판 목록 위의 "이 게시판에서 검색"(`/search?prov=&board=&q=`, 휴대폰에서도 보임).
- 글 목록은 `components/PostList.tsx`를 씁니다. 한 줄에 `게시판 색 태그 + 제목 + 댓글수`, PC는 표(제목·글쓴이·날짜·좋아요·조회).
  정렬할 수 있는 숫자(조회·댓글·좋아요)는 목록에도 보여야 합니다.
- 지역 이름표(메뉴·버튼·목록·"내 지역")는 모두 영어 약자(`abbr`: AB BC ON QC MB SK NS NB NL PE TER)로 통일합니다.
  한글 짧은 이름과 영어(BC·PEI)가 섞이면 어수선해서. 한글 정식 이름(`name`)은 지역 페이지 제목, 마우스를 올렸을 때(`title`),
  화면 낭독기(`aria-label`), 검색엔진용 제목(`generateMetadata`)에만 씁니다. 목록의 약자는 `components/ProvCode.tsx`.
- 가격은 제목 옆에 붙이지 않습니다. 가격 게시판(`PRICE_BOARDS`: 팔고사기·렌트·홈스테이) 목록에서만 PC는 가격 칸, 휴대폰은 둘째 줄 맨 앞.
  홈의 게시판별 상자도 가격 게시판이면 오른쪽에 가격.
- 검색엔진: `app/robots.ts`, `app/sitemap.ts`, 페이지마다 `generateMetadata`(제목·설명·canonical). 사이트 주소는 `lib/site.ts`
  (`NEXT_PUBLIC_SITE_URL`). 내 도메인을 연결하면 이 환경 변수만 바꿉니다.
- 모바일 우선입니다. 기본 클래스는 휴대폰, `sm:`/`lg:`는 넓은 화면입니다.
- 메타 정보를 `A · B · C`처럼 가운뎃점으로 잇지 말고 간격(`gap-2.5`, `gap-x-3`)으로 나눕니다.
  휴대폰 목록 둘째 줄: 글쓴이(`fog`, `font-medium`) → 시간 → 하트+좋아요 수 → 눈+조회수 (글자 "좋아요/조회" 대신 그림).
- 헤더(`components/SiteHeader.tsx`): 윗줄(로고 + 테두리 있는 버튼: 검색, 쪽지(로그인 시, 안 읽은 수), 첫 글자 + 닉네임)은 화면 위에 붙고,
  아랫줄 지역 메뉴(`components/RegionNav.tsx`: 홈·전체 글·11개 지역 약자, 지역 색 점, 지금 위치는 밑줄)는 같이 올라갑니다.
  메뉴는 서버가 그리고, 지금 위치 밑줄(`aria-current`)과 "내 지역"만 브라우저에서 붙입니다(`RegionNavClient.tsx`).
  메뉴 전체를 `usePathname`으로 그리면 페이지가 뜨자마자 이동할 때 React 에러 #418(서버·브라우저 화면 불일치)이 납니다.
- 맨 아래는 `components/SiteFooter.tsx`. 홈의 모든 상자 제목은 아이콘 칸 + 제목 + "더보기"(`Panel.tsx`의 `PanelHead icon`, `MoreLink`, `PanelIcons`).
- 표 머리(제목·글쓴이·날짜…)는 흰 바탕 + `mist` 글자. 회색 바탕을 깔면 상자 밖 회색과 이어져 보여서 쓰지 않습니다.
- 문구는 있는 그대로 씁니다 ("로그인", "회원가입", "글 올리기"). 광고 문구, 이모지, 화살표(→)를 붙이지 않습니다.
- "더보기" 주소: 최신 글 `/all`, 인기 글 `/all?sort=views&period=week`, 게시판 상자 `/all/{게시판}`, 최근 댓글 `/comments`, 뉴스 `/news`.
  `/all`은 캐나다 전체 목록(`lib/constants.ts`의 `CANADA`, `findArea`). `/all/write`는 글쓰기에서 지역을 고릅니다.
- 쪽지: 글 상세 "쪽지 보내기" 또는 글쓴이 닉네임 메뉴(`components/AuthorMenu.tsx`) → `/messages/[id]`, 쪽지함 `/messages`. 쓰기는 DB 함수로만(`start_conversation`, `send_message`,
  `mark_conversation_read`, `leave_conversation`, `unread_conversation_count`). 에러는 코드(`MS001`~`MS005`) → `lib/messages.ts`.
  읽음 기록(`mark_conversation_read`)은 저장이 끝난 뒤에 헤더 숫자를 다시 세게 합니다(`messages:read` 이벤트). 기다리지 않으면 숫자가 안 사라짐.
  내 쪽지 아래 "안 읽음"(상대가 아직 안 연 쪽지)·"읽음"(마지막 쪽지만)은 상대의 `*_read_at`과 비교해서 표시합니다.
  대화방은 `components/MessageLive.tsx`가 5초마다 새로 읽고, 헤더 숫자는 `components/MessagesLink.tsx`가 브라우저에서 셉니다
  (서버에서 세면 모든 페이지가 DB를 한 번 더 기다림). 신고된 쪽지만 관리자가 볼 수 있습니다(RLS).
- 첫 화면에 큰 제목·설명 문단(히어로)을 두지 않습니다. 홈은 포털형 (지역 고르기와 "내 지역"은 헤더 아래 지역 메뉴 한 곳에만. 홈에 지역 상자를 또 두면 겹침):
  [최신 글 | 인기 글·뉴스] → 게시판별 최신 글 상자(`components/BoardBox.tsx`) 7개 + 최근 댓글(`components/RecentComments.tsx`) 1개. 상자마다 "더보기".
- 빈 회색 칸이 생기지 않게: 두 칸 그리드는 `items-start`를 쓰지 않고(같은 높이로 늘어남), 오른쪽 마지막 상자에 `flex-1`.
  아래 상자는 8개라 2칸·4칸으로 나눠 떨어짐. 상자 수를 바꾸면 칸 수도 같이 맞출 것.
- 24시간 안의 새 글에는 `components/NewBadge.tsx`("N")를 붙입니다. 지금 시각이 필요해서 브라우저에서 계산합니다.
- 검색은 `/search?q=&prov=`(`lib/queries.ts`의 `searchPosts`). 검색어는 `cleanQuery`로 PostgREST 필터를 깨는 문자를 지웁니다.
- 내 정보(`/me`)는 탭(`?tab=posts|comments|likes|settings`). 닉네임을 바꾸면 `profiles`와 `auth.updateUser` 둘 다 바꾸고
  `refreshSession()`으로 새 토큰을 받아야 헤더에 바로 반영됩니다.
