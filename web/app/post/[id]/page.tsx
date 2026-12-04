import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PROVINCES, boardName } from "@/lib/constants";
import { timeAgo } from "@/lib/time";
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
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
      <Suspense fallback={<div className="h-96 rounded-2xl border border-frost bg-paper" aria-busy="true" />}>
        <PostContent params={params} />
      </Suspense>
    </div>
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
    <>
      <BackButton fallback={`/${provSlug}`} label={`${prov?.name ?? ""} ${boardName(post.board)}`} />

      <article className="mt-4 rounded-2xl border border-frost bg-paper px-5 py-7 sm:px-10 sm:py-10">
        <p className="text-sm font-bold text-spruce">{boardName(post.board)}</p>
        <h1 className="mt-1 text-2xl font-extrabold leading-snug tracking-tight sm:text-3xl">{post.title}</h1>
        {post.price && <p className="mt-3 text-xl font-extrabold">{post.price}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-frost pb-5 text-sm text-fog">
          <span className="font-bold text-slate">{post.author?.nickname ?? "알 수 없음"}</span>
          <span>{timeAgo(post.created_at)}</span>
          <ViewCount postId={post.id} initial={post.views} />
        </div>

        <div className="mt-6 max-w-[65ch] whitespace-pre-wrap text-[17px] leading-8">{post.body}</div>

        <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2">
          {userId ? (
            <form action={toggleLike.bind(null, post.id)}>
              <button
                type="submit"
                aria-pressed={liked}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold ${
                  liked ? "border-maple bg-maple-soft text-maple" : "border-frost text-slate hover:border-slate"
                }`}
              >
                <span aria-hidden="true">{liked ? "♥" : "♡"}</span>
                좋아요 {likeCount}
              </button>
            </form>
          ) : (
            <Link href="/login" className="inline-flex items-center gap-2 rounded-full border border-frost px-4 py-2 text-sm font-bold hover:border-slate">
              <span aria-hidden="true">♡</span>
              좋아요 {likeCount}
            </Link>
          )}
          <span className="flex-1" />
          {isMine && (
            <form action={deletePost.bind(null, post.id, provSlug)}>
              <ConfirmButton message="이 글을 삭제할까요?" className="text-sm font-semibold text-fog hover:text-maple">
                삭제
              </ConfirmButton>
            </form>
          )}
          {canModerate && (
            <>
              <ReportButton targetType="post" targetId={post.id} postId={post.id} />
              <form action={blockUser.bind(null, post.author_id, `/${provSlug}`)}>
                <ConfirmButton
                  message={`${post.author?.nickname ?? "이 사용자"}님을 차단할까요? 이 사람의 글과 댓글이 더 이상 보이지 않아요.`}
                  className="text-xs font-semibold text-fog hover:text-slate"
                >
                  작성자 차단
                </ConfirmButton>
              </form>
            </>
          )}
        </div>
      </article>

      <section className="mt-4 rounded-2xl border border-frost bg-paper px-5 py-6 sm:px-10" aria-labelledby="comments-title">
        <h2 id="comments-title" className="font-extrabold">
          댓글 <span className="text-maple">{comments.length}</span>
        </h2>
        <ul className="mt-2 divide-y divide-frost">
          {comments.length === 0 && <li className="py-4 text-sm text-fog">아직 댓글이 없어요. 첫 댓글을 남겨 보세요.</li>}
          {comments.map((c) => {
            const isMyComment = userId === c.author_id;
            return (
              <li key={c.id} className="py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fog">
                  <span className="text-sm font-bold text-slate">{c.author?.nickname ?? "알 수 없음"}</span>
                  <span>{timeAgo(c.created_at)}</span>
                  <span className="flex-1" />
                  {isMyComment && (
                    <form action={deleteComment.bind(null, c.id, post.id)}>
                      <ConfirmButton message="댓글을 삭제할까요?" className="text-xs font-semibold text-fog hover:text-maple">
                        삭제
                      </ConfirmButton>
                    </form>
                  )}
                  {userId && !isMyComment && (
                    <>
                      <ReportButton targetType="comment" targetId={c.id} postId={post.id} />
                      <form action={blockUser.bind(null, c.author_id, `/post/${post.id}`)}>
                        <ConfirmButton message={`${c.author?.nickname ?? "이 사용자"}님을 차단할까요?`} className="text-xs font-semibold text-fog hover:text-slate">
                          차단
                        </ConfirmButton>
                      </form>
                    </>
                  )}
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-[15px] leading-7">{c.body}</p>
              </li>
            );
          })}
        </ul>

        {userId ? (
          <CommentForm postId={post.id} />
        ) : (
          <Link href="/login" className="mt-5 block rounded-xl border border-frost py-3 text-center text-sm font-semibold text-fog hover:border-slate hover:text-slate">
            로그인하고 댓글 남기기
          </Link>
        )}
      </section>
    </>
  );
}
