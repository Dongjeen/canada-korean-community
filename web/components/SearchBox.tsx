// 헤더 검색칸. 그냥 HTML 폼(GET)이라 자바스크립트 없이도 /search?q=... 로 이동
export function SearchBox({
  defaultValue = "",
  className = "",
  hidden,
}: {
  defaultValue?: string;
  className?: string;
  hidden?: Record<string, string>; // 검색할 때 같이 보낼 값 (지역·게시판)
}) {
  return (
    <form action="/search" role="search" className={className}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label className="flex h-9 items-center gap-2 rounded-lg bg-snow px-3 text-[14px] text-fog ring-frost focus-within:bg-paper focus-within:ring-1">
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          name="q"
          defaultValue={defaultValue}
          placeholder="글 검색"
          aria-label="글 검색"
          maxLength={40}
          className="w-full bg-transparent text-slate outline-none placeholder:text-mist"
        />
      </label>
    </form>
  );
}
