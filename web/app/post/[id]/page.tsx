import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PROVINCES, boardName } from "@/lib/constants";
import { timeAgo } from "@/lib/time";
import { UserMenu } from "@/components/UserMenu";
import { ViewCount } from "@/components/ViewCount";
import { CommentForm } from "@/components/CommentForm";
import { ConfirmButton } from "@/components/ConfirmButton";
import { BackButton } from "@/components/BackButton";
import { ReportButton } from "@/components/ReportButton";
import { blockUser, deleteComment, deletePost, toggleLike } from "@/app/post/actions";

type Params = Promise<{ id: string }>;

type PostDetail = {
  id: number;
  prov: string;
  board: string;
  title: string;
  body: string;
  price: string | null;
  views: number;
  created_at: string;
  author_id: string;
  author: { nickname: string } | null;
  likes: { count: number }[];
};

type CommentRow = {
  id: number;
  body: string;
  created_at: string;
  author_id: string;
  author: { nickname: string } | null;
};

export default function PostPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-md pb-10">
      <header className="sticky top-0 z-10 flex items-center justify-end bg-white/90 px-4 py-3 backdrop-blur">
        <Suspense fallback={<span className="text-sm text-gray-400">...</span>}>
          <UserMenu />
        </Suspense>
      </header>
      <Suspense fallback={<p className="px-4 py-10 text-center text-gray-400">글을 불러오는 중...</p>}>
        <PostContent params={params} />
      </Suspense>
    </main>
  );
}

async function PostContent({ params }: { params: Params }) {
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) notFound();

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;

  // 글, 댓글, 내 좋아요 여부를 동시에 조회
  const [postRes, commentsRes, myLikeRes] = await Promise.all([
    supabase
      .from("posts")
      .select("id, prov, board, title, body, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count)")
      .eq("id", postId)
      .maybeSingle(),
    supabase
      .from("comments")
      .select("id, body, created_at, author_id, author:profiles!comments_author_id_fkey(nickname)")
      .eq("post_id", postId)
      .order("created_at", { ascending: true }),
    userId
      ? supabase.from("likes").select("post_id").eq("post_id", postId).eq("user_id", userId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  // 없거나, 숨김 처리됐거나, 차단한 사람 글이면 RLS 때문에 null → 404
  const post = postRes.data as unknown as PostDetail | null;
  if (!post) notFound();

  const comments = (commentsRes.data ?? []) as unknown as CommentRow[];
  const liked = !!myLikeRes.data;
  const likeCount = post.likes[0]?.count ?? 0;
  const prov = PROVINCES.find((p) => p.code === post.prov);
  const provSlug = prov?.slug ?? "";
  const isMine = userId === post.author_id;
  const canModerate = !!userId && !isMine; // 로그인했고 남의 글일 때만 신고·차단

  return (
    <article className="px-4">
      <BackButton fallback={`/${provSlug}`} label={`${prov?.name ?? ""} · ${boardName(post.board)}`} />

      <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight">{post.title}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-500">
        <span>{post.author?.nickname ?? "알 수 없음"}</span>
        <span>·</span>
        <span>{timeAgo(post.created_at)}</span>
        <span>·</span>
        <ViewCount postId={post.id} initial={post.views} />
        {post.price && <span className="ml-auto font-black text-red-700">{post.price}</span>}
      </div>

      <div className="mt-5 whitespace-pre-wrap text-base leading-7">{post.body}</div>

      <div className="mt-6 flex items-center gap-2">
        {userId ? (
          <form action={toggleLike.bind(null, post.id)}>
            <button
              type="submit"
              className={`rounded-full border px-4 py-2 text-sm font-bold ${
                liked ? "border-red-500 bg-red-50 text-red-700" : "border-gray-300 text-gray-700"
              }`}
            >
              {liked ? "♥" : "♡"} 좋아요 {likeCount}
            </button>
          </form>
        ) : (
          <Link href="/login" className="rounded-full border border-gray-300 px-4 py-2 text-sm font-bold text-gray-700">
            ♡ 좋아요 {likeCount}
          </Link>
        )}
        <span className="flex-1" />
        {isMine && (
          <form action={deletePost.bind(null, post.id, provSlug)}>
            <ConfirmButton message="이 글을 삭제할까요?" className="rounded-full border border-gray-300 px-4 py-2 text-sm text-gray-600">
              삭제
            </ConfirmButton>
          </form>
        )}
      </div>

      {canModerate && (
        <div className="mt-3 flex flex-wrap items-start gap-3">
          <ReportButton targetType="post" targetId={post.id} postId={post.id} />
          <form action={blockUser.bind(null, post.author_id, `/${provSlug}`)}>
            <ConfirmButton
              message={`${post.author?.nickname ?? "이 사용자"}님을 차단할까요? 이 사람의 글과 댓글이 더 이상 보이지 않아요.`}
              className="text-xs text-gray-400 underline"
            >
              작성자 차단
            </ConfirmButton>
          </form>
        </div>
      )}

      <section className="mt-6 border-t border-gray-200 pt-4">
        <h2 className="font-bold">댓글 {comments.length}</h2>
        <ul>
          {comments.length === 0 && (
            <li className="py-3 text-sm text-gray-500">아직 댓글이 없어요. 첫 댓글을 남겨보세요.</li>
          )}
          {comments.map((c) => {
            const isMyComment = userId === c.author_id;
            return (
              <li key={c.id} className="border-b border-gray-100 py-3">
                <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold text-gray-500">
                  <span>{c.author?.nickname ?? "알 수 없음"}</span>
                  <span>· {timeAgo(c.created_at)}</span>
                  <span className="flex-1" />
                  {isMyComment && (
                    <form action={deleteComment.bind(null, c.id, post.id)}>
                      <ConfirmButton message="댓글을 삭제할까요?" className="text-gray-400 underline">
                        삭제
                      </ConfirmButton>
                    </form>
                  )}
                  {userId && !isMyComment && (
                    <>
                      <ReportButton targetType="comment" targetId={c.id} postId={post.id} />
                      <form action={blockUser.bind(null, c.author_id, `/post/${post.id}`)}>
                        <ConfirmButton
                          message={`${c.author?.nickname ?? "이 사용자"}님을 차단할까요?`}
                          className="text-xs text-gray-400 underline"
                        >
                          차단
                        </ConfirmButton>
                      </form>
                    </>
                  )}
                </div>
                <p className="whitespace-pre-wrap text-sm leading-6">{c.body}</p>
              </li>
            );
          })}
        </ul>

        {userId ? (
          <CommentForm postId={post.id} />
        ) : (
          <Link href="/login" className="mt-4 block rounded-full border border-gray-300 py-3 text-center text-sm text-gray-600">
            로그인하고 댓글 남기기
          </Link>
        )}
      </section>
    </article>
  );
}
