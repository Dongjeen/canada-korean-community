import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPost, getRecentPostIds, type PostDetail } from "@/lib/queries";
import { PROVINCES, boardName } from "@/lib/constants";
import { TimeAgo } from "@/components/TimeAgo";
import { ViewCount } from "@/components/ViewCount";
import { CommentForm } from "@/components/CommentForm";
import { ConfirmButton } from "@/components/ConfirmButton";
import { BackButton } from "@/components/BackButton";
import { ReportButton } from "@/components/ReportButton";
import { BlockedStyle } from "@/components/BlockedStyle";
import { blockUser, deleteComment, deletePost, toggleLike } from "@/app/post/actions";

type Params = Promise<{ id: string }>;

type CommentRow = {
  id: number;
  body: string;
  created_at: string;
  author_id: string;
  author: { nickname: string } | null;
};

// 최근 글 100개는 빌드할 때 미리 만들어 둠. 나머지는 처음 열릴 때 만들어져 캐시됨.
export async function generateStaticParams() {
  const ids = await getRecentPostIds(100);
  return ids.map((id) => ({ id: String(id) }));
}

export default async function PostPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
      <PostView params={params} />
    </div>
  );
}

// 본문: 캐시된 데이터라 빠르게 그려짐 (모든 방문자 공통)
async function PostView({ params }: { params: Params }) {
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) notFound();

  const post = await getPost(postId);
  if (!post) notFound(); // 없거나 숨김 처리된 글

  const prov = PROVINCES.find((p) => p.code === post.prov);
  const provSlug = prov?.slug ?? "";
  const likeCount = post.likes[0]?.count ?? 0;

  return (
    <>
      <Suspense fallback={null}>
        <BlockedStyle />
      </Suspense>

      <BackButton fallback={`/${provSlug}`} label={`${prov?.name ?? ""} ${boardName(post.board)}`} />

      {/* 내가 차단한 사람의 글이면 본문 대신 이 안내가 보임 (BlockedStyle이 CSS로 전환) */}
      <div data-blocked-notice={post.author_id} className="mt-4 hidden rounded-2xl border border-frost bg-paper px-6 py-12 text-center">
        <p className="font-bold">차단한 사용자의 글이에요</p>
        <Link href="/me" className="mt-2 inline-block text-sm text-fog underline underline-offset-4">
          내 정보에서 차단 해제하기
        </Link>
      </div>

      <div data-author={post.author_id}>
        <article className="mt-4 rounded-2xl border border-frost bg-paper px-5 py-7 sm:px-10 sm:py-10">
          <p className="text-sm font-bold text-spruce">{boardName(post.board)}</p>
          <h1 className="mt-1 text-2xl font-extrabold leading-snug tracking-tight sm:text-3xl">{post.title}</h1>
          {post.price && <p className="mt-3 text-xl font-extrabold">{post.price}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-frost pb-5 text-sm text-fog">
            <span className="font-bold text-slate">{post.author?.nickname ?? "알 수 없음"}</span>
            <TimeAgo iso={post.created_at} />
            <ViewCount postId={post.id} initial={post.views} />
          </div>

          <div className="mt-6 max-w-[65ch] whitespace-pre-wrap text-[17px] leading-8">{post.body}</div>

          {/* 좋아요·삭제·신고 버튼은 사람마다 달라서 따로 불러옴 */}
          <Suspense fallback={<LikePlaceholder count={likeCount} />}>
            <PostActions post={post} provSlug={provSlug} likeCount={likeCount} />
          </Suspense>
        </article>

        <section className="mt-4 rounded-2xl border border-frost bg-paper px-5 py-6 sm:px-10" aria-labelledby="comments-title">
          <Suspense fallback={<p className="py-4 text-sm text-fog">댓글을 불러오는 중</p>}>
            <Comments postId={post.id} />
          </Suspense>
        </section>
      </div>
    </>
  );
}

function LikePlaceholder({ count }: { count: number }) {
  return (
    <div className="mt-10">
      <span className="inline-flex items-center gap-2 rounded-full border border-frost px-4 py-2 text-sm font-bold text-fog">
        <span aria-hidden="true">♡</span>
        좋아요 {count}
      </span>
    </div>
  );
}

// 사용자별 버튼 (로그인 여부, 내 좋아요, 내 글인지)
async function PostActions({ post, provSlug, likeCount }: { post: PostDetail; provSlug: string; likeCount: number }) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;

  const { data: myLike } = userId
    ? await supabase.from("likes").select("post_id").eq("post_id", post.id).eq("user_id", userId).maybeSingle()
    : { data: null };
  const liked = !!myLike;
  const isMine = userId === post.author_id;
  const canModerate = !!userId && !isMine;

  return (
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
  );
}

// 댓글: 차단한 사람 댓글은 RLS가 빼 주므로 로그인 사용자 기준으로 조회
async function Comments({ postId }: { postId: number }) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;

  const { data } = await supabase
    .from("comments")
    .select("id, body, created_at, author_id, author:profiles!comments_author_id_fkey(nickname)")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  const comments = (data ?? []) as unknown as CommentRow[];

  return (
    <>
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
                <TimeAgo iso={c.created_at} />
                <span className="flex-1" />
                {isMyComment && (
                  <form action={deleteComment.bind(null, c.id, postId)}>
                    <ConfirmButton message="댓글을 삭제할까요?" className="text-xs font-semibold text-fog hover:text-maple">
                      삭제
                    </ConfirmButton>
                  </form>
                )}
                {userId && !isMyComment && (
                  <>
                    <ReportButton targetType="comment" targetId={c.id} postId={postId} />
                    <form action={blockUser.bind(null, c.author_id, `/post/${postId}`)}>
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
        <CommentForm postId={postId} />
      ) : (
        <Link href="/login" className="mt-5 block rounded-xl border border-frost py-3 text-center text-sm font-semibold text-fog hover:border-slate hover:text-slate">
          로그인하고 댓글 남기기
        </Link>
      )}
    </>
  );
}
