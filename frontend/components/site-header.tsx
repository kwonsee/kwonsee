// 상단 내비게이션: 모든 페이지 위쪽에 고정 표시 (kwonsee · 타이타닉 · 로그인/로그아웃)

import { Home, User } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

type Page = "home" | "login" | "chat" | "titanic";

export function TitanicIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M29 13V6h6v7" />
      <path d="M19 19v-6h26v6" />
      <path d="M14 27v-8h36v8" />
      <path d="M14 48 8 29l24-8 24 8-6 19" />
      <line x1="32" y1="21" x2="32" y2="47" />
      <circle cx="16" cy="32.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="20.5" cy="31" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="25" cy="29.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="39" cy="29.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="43.5" cy="31" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="48" cy="32.5" r="1.6" fill="currentColor" stroke="none" />
      <path d="M4 47q7 5 14 0t14 0 14 0 14 0" />
      <path d="M4 56q7 5 14 0t14 0 14 0 14 0" />
    </svg>
  );
}

export function SiteHeader({
  isLoggedIn,
  isChatView,
  onNavigate,
  onLogout,
}: {
  isLoggedIn: boolean;
  isChatView: boolean;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 flex shrink-0 items-center justify-between bg-background px-4 py-3 text-base sm:py-4 sm:pl-24 sm:pr-6 sm:text-[15pt]">
      <div className="flex items-center gap-1 sm:gap-4">
        <button
          type="button"
          aria-label="홈"
          onClick={() => onNavigate("home")}
          className="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md p-2 hover:bg-background/80"
        >
          <Home className="size-5 sm:size-[19pt]" strokeWidth={2.75} />
          <span className="text-xl font-bold tracking-tight sm:text-[20pt]">kwonsee</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("titanic")}
          className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md p-2 font-medium sm:gap-2.5 hover:bg-background/80"
        >
          <TitanicIcon className="size-4 sm:size-[20pt]" />
          <span>타이타닉</span>
        </button>
      </div>

      <div className="flex items-center gap-3 whitespace-nowrap">
        {isLoggedIn ? (
          <>
            {!isChatView && (
              <button
                type="button"
                onClick={() => onNavigate("chat")}
                className="cursor-pointer font-medium hover:underline"
              >
                챗봇
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="cursor-pointer font-medium hover:underline"
            >
              로그아웃
            </button>
            <User className="size-[13pt]" strokeWidth={1.75} />
          </>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate("login")}
            className="inline-flex cursor-pointer items-center gap-2 font-medium hover:opacity-75"
          >
            <User className="size-[13pt]" strokeWidth={1.75} />
            <span>로그인</span>
          </button>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}
