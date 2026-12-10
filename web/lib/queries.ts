import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

// 글이 바뀌는 서버 액션에서 updateTag(POSTS_TAG)를 부르면 아래 캐시가 모두 새로 만들어짐.
// "use cache: remote": 그냥 "use cache"는 서버 한 대의 메모리에만 저장돼서, Vercel처럼 서버가 자주 바뀌면
// 캐시가 비어 매번 캐나다 DB까지 다녀옴. remote는 모든 서버가 같이 쓰는 저장소(Vercel Runtime Cache)에 둠.
export const POSTS_TAG = "posts";

// 목록은 30초마다 새로 만듦. "minutes"(5분)로 두었더니 글을 보고 나와도 조회수가 그대로라 고장 난 것처럼 보였음.
// 새 글·댓글은 updateTag로 바로 반영되고, 조회수만 최대 30초 늦게 보임.
const LIVE = { stale: 30, revalidate: 30, expire: 3600 };

export type PostRow = {
  id: number;
  prov: string;
  board: string;
  title: string;
  body?: string; // 목록에서는 안 받음 (가볍게)
  price: string | null;
  views: number;
  created_at: string;
  author_id: string;
  author: { nickname: string } | null;
  likes: { count: number }[];
  comments: { count: number }[];
};

export type PostDetail = Omit<PostRow, "comments"> & { prov: string };

// 지역별 글 목록 + 게시판별 개수 (모든 방문자에게 같은 결과 → 캐시)
// 최신 300개까지 한 번에 받아서, 정렬·기간 필터·페이지 나누기는 브라우저에서 함 (components/BoardList.tsx).
// 그래야 페이지가 미리 만들어진 채로 빠르게 열림. 한 게시판 글이 300개를 넘기 시작하면 서버에서 페이지를 나누는 방식으로 바꿀 것.
export const BOARD_LIMIT = 300;
export async function getBoardData(provCode: string, board: string) {
  "use cache: remote";
  cacheLife(LIVE);
  cacheTag(POSTS_TAG);

  const supabase = createPublicClient();

  let postsQuery = supabase
    .from("posts")
    .select(
      "id, prov, board, title, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)"
    )
    .order("created_at", { ascending: false })
    .limit(BOARD_LIMIT);
  if (provCode !== "ALL") postsQuery = postsQuery.eq("prov", provCode); // ALL = 캐나다 전체
  if (board !== "all") postsQuery = postsQuery.eq("board", board);

  let countsQuery = supabase.from("posts").select("board");
  if (provCode !== "ALL") countsQuery = countsQuery.eq("prov", provCode);

  const [postsResult, countsResult] = await Promise.all([postsQuery, countsQuery]);
  if (postsResult.error) throw new Error(postsResult.error.message);

  const counts: Record<string, number> = {};
  for (const row of countsResult.data ?? []) {
    counts[row.board] = (counts[row.board] ?? 0) + 1;
  }

  return {
    posts: (postsResult.data ?? []) as unknown as PostRow[],
    counts,
    total: countsResult.data?.length ?? 0,
  };
}

// 글 하나 (본문, 작성자, 좋아요 수)
export async function getPost(postId: number) {
  "use cache: remote";
  cacheLife(LIVE);
  cacheTag(POSTS_TAG);

  const { data } = await createPublicClient()
    .from("posts")
    .select("id, prov, board, title, body, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count)")
    .eq("id", postId)
    .maybeSingle();

  return data as unknown as PostDetail | null;
}

// 미리 만들어 둘 최근 글 번호
export async function getRecentPostIds(limit: number) {
  "use cache: remote";
  cacheLife(LIVE);
  cacheTag(POSTS_TAG);

  const { data } = await createPublicClient()
    .from("posts")
    .select("id")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((row) => row.id as number);
}

export type LatestPost = PostRow & { prov: string };

// 홈 화면: 캐나다 전체 최신 글
export async function getLatestPosts(limit: number) {
  "use cache: remote";
  cacheLife(LIVE);
  cacheTag(POSTS_TAG);

  const { data } = await createPublicClient()
    .from("posts")
    .select(
      "id, prov, board, title, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)"
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as unknown as LatestPost[];
}

const LIST_SELECT =
  "id, prov, board, title, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)";

// 인기 글: 조회수 순 (지역을 주면 그 지역만)
export async function getPopularPosts(limit: number, provCode?: string) {
  "use cache: remote";
  cacheLife(LIVE);
  cacheTag(POSTS_TAG);

  let q = createPublicClient().from("posts").select(LIST_SELECT).order("views", { ascending: false }).limit(limit);
  if (provCode) q = q.eq("prov", provCode);
  const { data } = await q;
  return (data ?? []) as unknown as LatestPost[];
}

// 홈의 게시판별 최신 글 상자: 게시판마다 최신 n개
export async function getLatestByBoard(boards: readonly string[], perBoard: number) {
  "use cache: remote";
  cacheLife(LIVE);
  cacheTag(POSTS_TAG);

  const supabase = createPublicClient();
  const results = await Promise.all(
    boards.map((board) =>
      supabase.from("posts").select(LIST_SELECT).eq("board", board).order("created_at", { ascending: false }).limit(perBoard)
    )
  );
  return Object.fromEntries(boards.map((b, i) => [b, (results[i].data ?? []) as unknown as LatestPost[]]));
}

// 검색: 제목이나 본문에 검색어가 들어간 글. PostgREST의 or 필터를 깨뜨리는 문자(, ( ) * % \ :)는 지움
export function cleanQuery(q: string) {
  return q.replace(/[,()*%\\:"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
}

export async function searchPosts(q: string, provCode?: string, board?: string) {
  "use cache: remote";
  cacheLife(LIVE);
  cacheTag(POSTS_TAG);

  const term = cleanQuery(q);
  if (term.length < 1) return [];
  let query = createPublicClient()
    .from("posts")
    .select(LIST_SELECT)
    .or(`title.ilike.*${term}*,body.ilike.*${term}*`)
    .order("created_at", { ascending: false })
    .limit(50);
  if (provCode) query = query.eq("prov", provCode);
  if (board) query = query.eq("board", board);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as LatestPost[];
}

export type RecentComment = {
  id: number;
  body: string;
  created_at: string;
  author_id: string;
  author: { nickname: string } | null;
  post: { id: number; title: string; prov: string } | null;
};

// 홈의 "최근 댓글" 상자: 어느 글에 무슨 댓글이 달렸는지 (한국 커뮤니티에 흔한 구성)
export async function getRecentComments(limit: number) {
  "use cache: remote";
  cacheLife(LIVE);
  cacheTag(POSTS_TAG);

  const { data } = await createPublicClient()
    .from("comments")
    .select("id, body, created_at, author_id, author:profiles!comments_author_id_fkey(nickname), post:posts(id, title, prov)")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as RecentComment[];
}
