import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPost, getRecentPostIds, type PostDetail } from "@/lib/queries";
import { PROVINCES, boardOf } from "@/lib/constants";
import { TimeAgo } from "@/components/TimeAgo";
import { ViewCount } from "@/components/ViewCount";
import { CommentForm } from "@/components/CommentForm";
import { ConfirmButton } from "@/components/ConfirmButton";
import { BackButton } from "@/components/BackButton";
import { ReportButton } from "@/components/ReportButton";
import { BlockedStyle } from "@/components/BlockedStyle";
import { BoardTag } from "@/components/BoardTag";
import { AuthorMenu } from "@/components/AuthorMenu";
import { loginHref } from "@/lib/next-path";
import { blockUser, deleteComment, deletePost, toggleLike } from "@/app/post/actions";
import { startConversation } from "@/app/messages/actions";

type Params = Promise<{ id: string }>;

type CommentRow = {
  id: number;
  body: string;
  created_at: string;
  author_id: string;
  author: { nickname: string } | null;
};

// 미리 만들지 않은 주소(새 글 등)는 처음 열릴 때 그 자리에서 만들어도 된다는 설정.
// 이게 없으면 캐시를 비운 뒤 다시 만들 때 Next.js가 에러(500)를 냄.
export const instant = false;

// 최근 글 100개는 빌드할 때 미리 만들어 둠. 나머지는 처음 열릴 때 만들어져 캐시됨.
export async function generateStaticParams() {
  const ids = await getRecentPostIds(100).catch(() => []);
  // 글이 하나도 없거나 DB에 잠깐 못 닿아도 배포가 실패하지 않게, 없는 번호 하나를 넣어 둠 (그 주소는 404)
  return ids.length > 0 ? ids.map((id) => ({ id: String(id) })) : [{ id: "0" }];
}

// 검색 결과와 카톡·페이스북 공유 미리보기에 나오는 제목·설명 (글 제목, 본문 앞부분)
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const postId = Number((await params).id);
  if (!Number.isInteger(postId) || postId <= 0) return {};
  const post = await getPost(postId);
  if (!post) return { title: "없는 글", robots: { index: false } };
  const prov = PROVINCES.find((p) => p.code === post.prov);
  const board = boardOf(post.board);
  const description = (post.body ?? "").replace(/\s+/g, " ").slice(0, 120);
  const title = `${post.title} - ${prov?.short ?? ""} ${board?.name ?? ""}`.trim();
  return {
    title,
    description,
    alternates: { canonical: `/post/${post.id}` },
    openGraph: { title, description, type: "article", publishedTime: post.created_at },
  };
}

export default async function PostPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6 sm:pt-5">
      <div className="max-w-3xl -mx-4 bg-paper px-4 py-4 sm:mx-0 sm:rounded-xl sm:px-6 sm:py-5">
        <PostView params={params} />
      </div>
    </main>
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

      <BackButton fallback={`/${provSlug}/${post.board}`} />

      {/* 내가 차단한 사람의 글이면 본문 대신 이 안내가 보임 (BlockedStyle이 CSS로 전환) */}
      <div data-blocked-notice={post.author_id} className="mt-6 hidden border-y border-frost py-16 text-center">
        <p className="text-[15px]">차단한 사용자의 글이에요.</p>
        <Link href="/me" className="mt-2 inline-block text-[14px] text-fog underline underline-offset-4">
          차단 해제하기
        </Link>
      </div>

      <div data-author={post.author_id}>
        <article className="mt-3">
          <header className="border-b border-frost pb-5">
            <BoardTag board={post.board} />
            <h1 className="mt-2 text-[24px] font-semibold leading-snug">{post.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-mist">
              {post.author ? (
                <AuthorMenu nickname={post.author.nickname} authorId={post.author_id} postId={post.id} />
              ) : (
                <span className="font-medium text-slate">알 수 없음</span>
              )}
              <TimeAgo iso={post.created_at} />
              <ViewCount postId={post.id} initial={post.views} />
            </div>
          </header>

          {post.price && (
            <p className="mt-6 flex items-baseline gap-3 rounded-lg bg-snow px-4 py-3">
              <span className="text-[14px] text-fog">가격</span>
              <span className="text-[18px] font-semibold">{post.price}</span>
            </p>
          )}

          <div className="mt-6 whitespace-pre-wrap text-[17px] leading-[1.85]">{post.body}</div>

          {/* 좋아요·삭제·신고 버튼은 사람마다 달라서 따로 불러옴 */}
          <Suspense fallback={<LikePlaceholder count={likeCount} />}>
            <PostActions post={post} provSlug={provSlug} likeCount={likeCount} />
          </Suspense>
        </article>

        <section className="mt-8 border-t border-slate pt-4" aria-labelledby="comments-title">
          <Suspense fallback={<p className="py-4 text-[14px] text-mist">댓글을 불러오는 중</p>}>
            <Comments postId={post.id} />
          </Suspense>
        </section>
      </div>
    </>
  );
}

function LikePlaceholder({ count }: { count: number }) {
  return (
    <div className="mt-8">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[14px] text-mist">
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
    <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px]">
      {userId ? (
        <form action={toggleLike.bind(null, post.id)}>
          <button
            type="submit"
            aria-pressed={liked}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 ${
              liked ? "border-maple bg-maple-soft text-maple" : "border-line hover:border-slate"
            }`}
          >
            <span aria-hidden="true">{liked ? "♥" : "♡"}</span>
            좋아요 {likeCount}
          </button>
        </form>
      ) : (
        <Link href={loginHref(`/post/${post.id}`)} className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 hover:border-slate">
          <span aria-hidden="true">♡</span>
          좋아요 {likeCount}
        </Link>
      )}
      {/* 쪽지 보내기: 남의 글에서만. 로그인 전이면 로그인 후 이 글로 돌아옴 */}
      {canModerate && (
        <form action={startConversation.bind(null, post.id)}>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 hover:border-slate">
            <MessageIcon />
            쪽지 보내기
          </button>
        </form>
      )}
      {!userId && (
        <Link href={loginHref(`/post/${post.id}`)} className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 hover:border-slate">
          <MessageIcon />
          쪽지 보내기
        </Link>
      )}
      <span className="flex-1" />
      {isMine && (
        <form action={deletePost.bind(null, post.id, provSlug)}>
          <ConfirmButton message="이 글을 삭제할까요?" className="text-fog hover:text-maple">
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
              className="text-fog hover:text-slate"
            >
              작성자 차단
            </ConfirmButton>
          </form>
        </>
      )}
    </div>
  );
}

function MessageIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5h16v11H9l-5 3.5v-14.5Z" />
    </svg>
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
      <h2 id="comments-title" className="text-[16px] font-semibold">
        댓글 <span className="text-maple">{comments.length}</span>
      </h2>
      <ul className="mt-2 divide-y divide-frost">
        {comments.length === 0 && <li className="py-5 text-[14px] text-mist">아직 댓글이 없어요.</li>}
        {comments.map((c) => {
          const isMyComment = userId === c.author_id;
          return (
            <li key={c.id} className="py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-mist">
                <span className="text-[14px] font-medium text-slate">{c.author?.nickname ?? "알 수 없음"}</span>
                <TimeAgo iso={c.created_at} />
                <span className="flex-1" />
                {isMyComment && (
                  <form action={deleteComment.bind(null, c.id, postId)}>
                    <ConfirmButton message="댓글을 삭제할까요?" className="text-mist hover:text-maple">
                      삭제
                    </ConfirmButton>
                  </form>
                )}
                {userId && !isMyComment && (
                  <>
                    <ReportButton targetType="comment" targetId={c.id} postId={postId} />
                    <form action={blockUser.bind(null, c.author_id, `/post/${postId}`)}>
                      <ConfirmButton message={`${c.author?.nickname ?? "이 사용자"}님을 차단할까요?`} className="text-mist hover:text-slate">
                        차단
                      </ConfirmButton>
                    </form>
                  </>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-[15px] leading-7">{c.body}</p>
            </li>
          );
        })}
      </ul>

      {userId ? (
        <CommentForm postId={postId} />
      ) : (
        <Link href={loginHref(`/post/${postId}`)} className="mt-4 block rounded-lg border border-line py-3 text-center text-[14px] text-fog hover:border-slate hover:text-slate">
          로그인하고 댓글 남기기
        </Link>
      )}
    </>
  );
}
