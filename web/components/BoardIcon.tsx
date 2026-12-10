// 게시판 아이콘 (처음 프로토타입의 아이콘). 색은 currentColor라 감싼 요소의 글자색을 따름.
export function BoardIcon({ id, className = "h-5 w-5" }: { id: string; className?: string }) {
  const common = { viewBox: "0 0 24 24", fill: "none", "aria-hidden": true as const, className };
  const s = { stroke: "currentColor", strokeWidth: 1.9 };
  switch (id) {
    case "all":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="7" height="7" rx="2" fill="currentColor" />
          <rect x="13" y="4" width="7" height="7" rx="2" fill="currentColor" opacity=".45" />
          <rect x="4" y="13" width="7" height="7" rx="2" fill="currentColor" opacity=".45" />
          <rect x="13" y="13" width="7" height="7" rx="2" fill="currentColor" />
        </svg>
      );
    case "jobs":
      return (
        <svg {...common}>
          <rect x="3.5" y="8" width="17" height="11" rx="2.5" {...s} />
          <path d="M9 8V6.5A2.5 2.5 0 0 1 11.5 4h1A2.5 2.5 0 0 1 15 6.5V8M3.5 13h17" {...s} strokeLinecap="round" />
        </svg>
      );
    case "market":
      return (
        <svg {...common}>
          <path d="M5 4.5h6.2L20 13.3a2 2 0 0 1 0 2.8l-3.9 3.9a2 2 0 0 1-2.8 0L4.5 11.2V5a.5.5 0 0 1 .5-.5Z" {...s} strokeLinejoin="round" />
          <circle cx="9" cy="9" r="1.6" fill="currentColor" />
        </svg>
      );
    case "rent":
      return (
        <svg {...common}>
          <path d="M4 11 12 4l8 7" {...s} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6.5 9.5V20h11V9.5" {...s} strokeLinejoin="round" />
          <circle cx="12" cy="14.5" r="1.7" fill="currentColor" />
          <path d="M12 16v2" {...s} strokeLinecap="round" />
        </svg>
      );
    case "homestay":
      return (
        <svg {...common}>
          <path d="M4 11 12 4l8 7" {...s} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6.5 9.5V20h11V9.5" {...s} strokeLinejoin="round" />
          <path d="M12 17.2s-2.6-1.6-2.6-3.2c0-.8.6-1.4 1.3-1.4.5 0 1 .3 1.3.8.3-.5.8-.8 1.3-.8.7 0 1.3.6 1.3 1.4 0 1.6-2.6 3.2-2.6 3.2Z" fill="currentColor" />
        </svg>
      );
    case "free":
      return (
        <svg {...common}>
          <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H12l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-7Z" {...s} strokeLinejoin="round" />
          <path d="M8 9h8M8 12h5" {...s} strokeLinecap="round" />
        </svg>
      );
    case "qna":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" {...s} />
          <path d="M9.6 9.2A2.6 2.6 0 1 1 12 11.8c-.8.3-1 .8-1 1.7" {...s} strokeLinecap="round" />
          <circle cx="11.9" cy="16.8" r="1.2" fill="currentColor" />
        </svg>
      );
    case "life":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" {...s} />
          <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
}
