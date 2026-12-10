import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { provinceByCode } from "@/lib/constants";
import type { LatestPost } from "@/lib/queries";
import { unblockUser } from "@/app/post/actions";
import { logout } from "@/app/login/actions";
import { PostList } from "@/components/PostList";
import { Panel } from "@/components/Panel";
import { TimeAgo } from "@/components/TimeAgo";
import { HomeProvForm, NicknameForm } from "./SettingsForms";

type SP = Promise<{ tab?: string }>;
const TABS = [
  { id: "posts", name: "내 글" },
  { id: "comments", name: "내 댓글" },
  { id: "likes", name: "좋아요한 글" },
  { id: "settings", name: "설정" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const LIST_SELECT =
  "id, prov, board, title, body, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)";

export default function MePage({ searchParams }: { searchParams: SP }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6 sm:pt-5">
      <div className="max-w-3xl space-y-3 sm:space-y-4">
        <Suspense fallback={<Panel className="h-48" aria-busy="true">{null}</Panel>}>
          <MeContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

// 내 정보는 사람마다 달라서 전부 Suspense 안에서 로그인 사용자 기준으로 읽음
async function MeContent({ searchParams }: { searchParams: SP }) {
  const { tab: tabParam } = await searchParams;
  const tab: TabId = TABS.some((t) => t.id === tabParam) ? (tabParam as TabId) : "posts";

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(`/login?next=${encodeURIComponent(`/me${tabParam ? `?tab=${tabParam}` : ""}`)}`);
  const userId = claims.sub;

  // 프로필 + 활동 숫자 (head: true 는 행은 안 받고 개수만)
  const [profileRes, postCount, commentCount, likedCount] = await Promise.all([
    supabase.from("profiles").select("nickname, home_prov, role, created_at").eq("id", userId).maybeSingle(),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", userId),
    supabase.from("comments").select("id", { count: "exact", head: true }).eq("author_id", userId),
    supabase.from("likes").select("post_id, posts!inner(author_id)", { count: "exact", head: true }).eq("posts.author_id", userId),
  ]);
  const profile = profileRes.data;
  const nickname = profile?.nickname ?? (claims.user_metadata?.nickname as string) ?? "회원";
  const home = profile?.home_prov ? provinceByCode(profile.home_prov) : undefined;
  const joined = profile?.created_at ? new Date(profile.created_at) : null;

  return (
    <>
      {/* 프로필 */}
      <Panel className="px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[22px] font-semibold"
            style={{ backgroundColor: home?.bg ?? "#eceef1", color: home?.acc ?? "#24262b" }}
          >
            {nickname.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[20px] font-semibold">{nickname}</h1>
            <p className="truncate text-[13.5px] text-fog">{claims.email}</p>
            <p className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-mist">
              {joined && <span>{`${joined.getFullYear()}년 ${joined.getMonth() + 1}월 가입`}</span>}
              {home ? (
                <Link href={`/${home.slug}`} className="font-medium" style={{ color: home.acc }}>
                  {home.name}
                </Link>
              ) : (
                <Link href="/me?tab=settings" className="underline underline-offset-4">
                  내 지역 정하기
                </Link>
              )}
            </p>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-3 divide-x divide-frost rounded-lg bg-snow py-3 text-center">
          <Stat label="쓴 글" value={postCount.count ?? 0} />
          <Stat label="쓴 댓글" value={commentCount.count ?? 0} />
          <Stat label="받은 좋아요" value={likedCount.count ?? 0} />
        </dl>

        {profile?.role === "admin" && (
          <Link href="/admin" className="mt-3 inline-block rounded-md bg-slate px-3.5 py-2 text-[14px] font-medium text-white hover:bg-slate/85">
            신고 처리하기
          </Link>
        )}
      </Panel>

      {/* 탭 */}
      <Panel as="div" className="overflow-hidden">
        <nav aria-label="내 정보" className="flex border-b border-frost px-2">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={t.id === "posts" ? "/me" : `/me?tab=${t.id}`}
              aria-current={tab === t.id ? "page" : undefined}
              className={`-mb-px flex-1 border-b-2 px-2 py-3 text-center text-[14.5px] ${
                tab === t.id ? "border-slate font-semibold" : "border-transparent text-fog hover:text-slate"
              }`}
            >
              {t.name}
            </Link>
          ))}
        </nav>

        {tab === "posts" && <MyPosts userId={userId} />}
        {tab === "comments" && <MyComments userId={userId} />}
        {tab === "likes" && <MyLikes userId={userId} />}
        {tab === "settings" && <Settings nickname={nickname} homeProv={profile?.home_prov ?? null} />}
      </Panel>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-[12.5px] text-fog">{label}</dt>
      <dd className="text-[18px] font-semibold">{value.toLocaleString()}</dd>
    </div>
  );
}

async function MyPosts({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select(LIST_SELECT).eq("author_id", userId).order("created_at", { ascending: false }).limit(50);
  const posts = (data ?? []) as unknown as LatestPost[];
  if (posts.length === 0) return <Empty text="아직 쓴 글이 없어요." />;
  return <PostList posts={posts} showBoard showProv />;
}

type MyComment = { id: number; body: string; created_at: string; post: { id: number; title: string; prov: string; board: string } | null };

async function MyComments({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("comments")
    .select("id, body, created_at, post:posts(id, title, prov, board)")
    .eq("author_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  const comments = (data ?? []) as unknown as MyComment[];
  if (comments.length === 0) return <Empty text="아직 쓴 댓글이 없어요." />;
  return (
    <ul>
      {comments.map((c) => {
        const prov = c.post ? provinceByCode(c.post.prov) : undefined;
        return (
          <li key={c.id} className="border-b border-frost last:border-b-0">
            <Link href={c.post ? `/post/${c.post.id}` : "#"} className="block px-4 py-2.5 hover:bg-snow">
              <span className="line-clamp-2 text-[15px]">{c.body}</span>
              <span className="mt-0.5 flex min-w-0 gap-2.5 text-[13px] text-mist">
                {prov && (
                  <span className="shrink-0 font-medium" style={{ color: prov.acc }}>
                    {prov.short}
                  </span>
                )}
                <span className="truncate text-fog">{c.post?.title ?? "삭제된 글"}</span>
                <span className="shrink-0">
                  <TimeAgo iso={c.created_at} />
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function MyLikes({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("likes")
    .select(`created_at, post:posts(${LIST_SELECT})`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  const posts = ((data ?? []) as unknown as { post: LatestPost | null }[]).map((r) => r.post).filter((p): p is LatestPost => !!p);
  if (posts.length === 0) return <Empty text="좋아요한 글이 없어요." />;
  return <PostList posts={posts} showBoard showProv />;
}

type BlockRow = { blocked_id: string; blocked: { nickname: string } | null };

async function Settings({ nickname, homeProv }: { nickname: string; homeProv: string | null }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("blocks")
    .select("blocked_id, blocked:profiles!blocks_blocked_id_fkey(nickname)")
    .order("created_at", { ascending: false });
  const blocks = (data ?? []) as unknown as BlockRow[];

  return (
    <div className="space-y-6 px-4 py-5 sm:px-6">
      <NicknameForm current={nickname} />
      <HomeProvForm current={homeProv} />

      <section>
        <h2 className="mb-1.5 text-[14px] font-medium">
          차단한 사용자 <span className="font-normal text-fog">{blocks.length}</span>
        </h2>
        <ul className="divide-y divide-frost rounded-lg border border-frost">
          {blocks.length === 0 && <li className="px-4 py-5 text-center text-[14px] text-fog">차단한 사용자가 없어요.</li>}
          {blocks.map((b) => (
            <li key={b.blocked_id} className="flex items-center px-4 py-2.5">
              <span className="flex-1 text-[15px]">{b.blocked?.nickname ?? "알 수 없음"}</span>
              <form action={unblockUser.bind(null, b.blocked_id)}>
                <button type="submit" className="rounded-md border border-frost px-3 py-1.5 text-[13.5px] hover:bg-snow">
                  차단 해제
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <form action={logout} className="border-t border-frost pt-5">
        <input type="hidden" name="next" value="/" />
        <button type="submit" className="h-11 w-full rounded-lg border border-frost text-[15px] hover:bg-snow">
          로그아웃
        </button>
      </form>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-12 text-center text-[15px] text-fog">{text}</p>;
}

