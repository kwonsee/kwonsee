// 상단 내비게이션: 모든 페이지 위쪽에 고정 표시 (kwonsee · 타이타닉 · 사주 · CCTV · 로그아웃, 로그인은 앱 런처에 있다)
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Cctv, Home, User } from "lucide-react";
import { AppLauncher } from "@/components/app-launcher";
import { SajuIcon, TitanicIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { useSessionStore } from "@/stores/session-store";

const navClass =
  "inline-flex items-center gap-2 whitespace-nowrap rounded-md p-2 font-medium hover:bg-background/80";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const isLoggedIn = useSessionStore((state) => Boolean(state.session));
  const logout = useSessionStore((state) => state.logout);

  function handleLogout() {
    logout();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 flex shrink-0 items-center justify-between bg-background px-4 py-3 text-base sm:py-4 sm:px-6 sm:text-[15pt]">
      <div className="flex items-center gap-1 sm:gap-4">
        <Link href="/" aria-label="홈" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md p-2 hover:bg-background/80">
          <Home className="size-5 sm:size-[19pt]" strokeWidth={2.75} />
          <span className="text-xl font-bold tracking-tight sm:text-[20pt]">kwonsee</span>
        </Link>

        <Link href="/titanic" className={`${navClass} sm:gap-2.5`}>
          <TitanicIcon className="size-5 sm:size-[20pt]" />
          <span className="sr-only sm:not-sr-only">타이타닉</span>
        </Link>

        <Link href="/saju" className={navClass}>
          <SajuIcon className="size-5 sm:size-[20pt]" />
          <span className="sr-only sm:not-sr-only">사주</span>
        </Link>

        <Link href="/cctv" className={navClass}>
          <Cctv className="size-5 sm:size-[20pt]" strokeWidth={1.75} />
          <span className="sr-only sm:not-sr-only">CCTV</span>
        </Link>
      </div>

      <div className="flex items-center gap-3 whitespace-nowrap">
        {isLoggedIn && (
          <>
            {pathname !== "/chat" && (
              <Link href="/chat" className="font-medium hover:underline">
                챗봇
              </Link>
            )}
            <button type="button" onClick={handleLogout} className="cursor-pointer font-medium hover:underline">
              로그아웃
            </button>
            <User className="size-[13pt]" strokeWidth={1.75} />
          </>
        )}
        <ThemeToggle />
        <AppLauncher />
      </div>
    </header>
  );
}
