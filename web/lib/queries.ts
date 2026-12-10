import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

// 글이 바뀌는 서버 액션에서 updateTag(POSTS_TAG)를 부르면 아래 캐시가 모두 새로 만들어짐.
// "use cache: remote": 그냥 "use cache"는 서버 한 대의 메모리에만 저장돼서, Vercel처럼 서버가 자주 바뀌면
// 캐시가 비어 매번 캐나다 DB까지 다녀옴. remote는 모든 서버가 같이 쓰는 저장소(Vercel Runtime Cache)에 둠.
export const POSTS_TAG = "posts";

export type PostRow = {
  id: number;
  board: string;
  title: string;
  body: string;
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
export async function getBoardData(provCode: string, board: string) {
  "use cache: remote";
  cacheLife("minutes");
  cacheTag(POSTS_TAG);

  const supabase = createPublicClient();

  let postsQuery = supabase
    .from("posts")
    .select(
      "id, board, title, body, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)"
    )
    .eq("prov", provCode)
    .order("created_at", { ascending: false })
    .limit(50);
  if (board !== "all") postsQuery = postsQuery.eq("board", board);

  const countsQuery = supabase.from("posts").select("board").eq("prov", provCode);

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
  cacheLife("minutes");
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
  cacheLife("minutes");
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
  cacheLife("minutes");
  cacheTag(POSTS_TAG);

  const { data } = await createPublicClient()
    .from("posts")
    .select(
      "id, prov, board, title, body, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)"
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as unknown as LatestPost[];
}
