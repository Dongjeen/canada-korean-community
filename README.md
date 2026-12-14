# Danpung Madang (단풍마당): a Korean community board for Canada

**Live site:** https://canada-korean-community.vercel.app · **Mobile app:** [canada-korean-community-app](https://github.com/Dongjeen/canada-korean-community-app)

Danpung Madang ("maple yard") is a community site for Koreans living in Canada. People pick their province and use one familiar, Korean cafe-style board for jobs, buy and sell, rentals, homestays, Q&A, local tips and free talk, next to a feed of Korean news headlines. I designed and built it on my own, from the database schema to the deployed site, and the mobile app uses the same database and accounts.

## Tech stack

| Area | Technology |
|---|---|
| Frontend | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript, Tailwind CSS 4 |
| Backend and database | Supabase: PostgreSQL, Auth, Row Level Security, database functions |
| Hosting | Vercel, with functions in Montreal (`yul1`) to sit close to the Canadian database |
| Mobile | Expo / React Native app in a [separate repository](https://github.com/Dongjeen/canada-korean-community-app) |

## What I built

- **Boards by province and category:** 11 provinces and territories × 7 boards, with sort (latest, views, comments, likes), date filters, page numbers, and a price column only on the price boards
- **Posts, comments and likes:** writing and deleting posts and comments, one like per person, view counts, and an "N" badge on posts from the last 24 hours
- **Search:** across the whole site or inside one board
- **Private messages:** one-to-one chats started from a post, with unread counts, read receipts and reporting
- **Safety tools:** reporting posts, comments and messages, blocking users, and an admin page to review reports and hide content
- **My page:** my posts, comments and likes, nickname and home province settings, and a list of blocked users
- **Korean news feed:** headlines, source and link only, from Google News RSS (no article text is copied)
- **Search engine basics:** `robots.txt`, `sitemap.xml`, page titles and descriptions, canonical links, and Open Graph previews

## Security work

Permissions are enforced by the database, not only by hiding buttons in the UI.

- **Row Level Security on every table:** people can edit only their own posts, only admins can read reports, and hidden or blocked content is filtered out for each reader
- **Column-level grants:** users cannot write fields such as `author_id`, `views`, `is_hidden` or `role` directly. `author_id` is filled from the signed-in user (`auth.uid()`)
- **Limited database functions:** actions like increasing a view count or hiding a post go through small functions that check who is calling
- **Message rules inside the database:** no messages between blocked users, no messaging yourself, rate limits (10 messages a minute, 20 new chats an hour), and 1 to 1,000 characters, each with its own error code
- **Supabase Security Advisor clean-up:** fixed function `search_path` settings and removed function permissions that were not needed, then checked that signed-out visitors could still read posts ([#16](https://github.com/Dongjeen/canada-korean-community/pull/16))
- **No secrets in the repository:** only the public (publishable) key is used in the browser, and `.env.local` is ignored by git

## Performance

- Shared data such as post lists and post pages is cached across all Vercel servers (`"use cache: remote"`) and built ahead of time, so moving between pages is fast
- The request proxy no longer calls Supabase on every click. It reads the token's expiry from the cookie and refreshes only when the token is about to expire ([#4](https://github.com/Dongjeen/canada-korean-community/pull/4))
- Personal parts of a page (my like, my post, my block list) stream in separately with `Suspense`, so the shared part does not wait for them

## How it was built

Every change after the first setup went through a pull request with type checking and a production build: [16 merged pull requests](https://github.com/Dongjeen/canada-korean-community/pulls?q=is%3Apr+is%3Amerged) between December 10 and 12, 2026. Database changes are added as new migration files in `supabase/migrations`, and existing migrations are never edited. The project rules for AI coding tools are in [AGENTS.md](AGENTS.md).

---

## 한국어 소개

### 캐나다 한인 커뮤니티

캐나다 주(Province)별 한인 커뮤니티 웹 서비스입니다.
구인구직 · 팔고사기 · 렌트 · 홈스테이 · 자유게시판 · 묻고 답하기 · 생활정보 게시판과 캐나다·한국 뉴스 헤드라인을 한곳에서 볼 수 있습니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 프론트엔드 | Next.js (React) |
| 백엔드 / DB | Supabase (PostgreSQL, Auth, Storage) |
| 보안 | Row Level Security, 칼럼 단위 권한 |
| 배포 | Vercel |

## 진행 상황

- [x] 0. 프로토타입 화면 (`docs/prototype.html`)
- [x] 1. DB 스키마 + 보안 규칙 (`supabase/migrations`)
- [x] 2. Next.js 프로젝트 + Supabase 연결 + 회원가입/로그인
- [x] 3. 지역별 · 게시판별 글 목록
- [x] 4. 글쓰기 · 상세 · 댓글 · 좋아요
- [x] 5. 신고 · 차단 · 관리자 페이지
- [x] 6. 뉴스 모음 · 검색 · 쪽지
- [ ] 7. 이미지 업로드 · PWA

## DB 구조

| 테이블 | 설명 |
|---|---|
| `profiles` | 회원 공개 프로필 (닉네임, 지역, 역할) |
| `posts` | 게시글 (지역 · 게시판별) |
| `comments` | 댓글 |
| `likes` | 좋아요 (1인 1회) |
| `reports` | 신고 (관리자만 조회) |
| `blocks` | 사용자 차단 |

### 보안 설계

- **RLS**: 모든 테이블에 행 단위 접근 규칙 적용 (본인 글만 수정, 신고는 관리자만 조회 등)
- **칼럼 권한**: 사용자가 `views`, `is_hidden`, `role` 같은 칼럼을 직접 바꿀 수 없음
- **security definer 함수**: 조회수 증가, 관리자 숨김 처리처럼 필요한 동작만 제한적으로 허용

## 로컬 실행

(2단계 완료 후 작성 예정)
