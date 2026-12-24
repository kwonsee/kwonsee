// 상단 내비게이션: 모든 페이지 위쪽에 고정 표시 (kwonsee · 타이타닉 · 사주 · CCTV, 로그인/로그아웃은 앱 런처에 있다)
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cctv, Sofa } from "lucide-react";
import { AppLauncher } from "@/components/app-launcher";
import { SajuIcon, TitanicIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import logoNavyImage from "@/public/brand/logo/kwonsee-logo-navy.png";
import logoWhiteImage from "@/public/brand/logo/kwonsee-logo-white.png";
import { useSessionStore } from "@/stores/session-store";

const navClass =
  "inline-flex items-center gap-2 whitespace-nowrap rounded-md p-2 font-medium hover:bg-background/80";

export function SiteHeader() {
  const pathname = usePathname();
  const isLoggedIn = useSessionStore((state) => Boolean(state.session));
  const isMember = useSessionStore((state) => state.session?.accessLevel === "member");
  // 팀원에게는 모든 화면에서, 관리자에게는 작업장에서만 타이타닉·CCTV 메뉴를 숨긴다.
  const showProjects = !isMember && pathname !== "/workshop";

  return (
    <header className="sticky top-0 z-40 flex shrink-0 items-center justify-between bg-background px-4 py-3 text-base sm:py-4 sm:px-6 sm:text-[15pt]">
      <div className="flex items-center gap-1 sm:gap-4">
        <Link href="/" aria-label="홈" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md hover:bg-background/80">
          <Image src={logoNavyImage} alt="" priority className="h-9 w-auto object-contain sm:h-12 dark:hidden" />
          <Image src={logoWhiteImage} alt="" priority className="hidden h-9 w-auto object-contain sm:h-12 dark:block" />
        </Link>

        {showProjects && (
          <Link href="/titanic" className={`${navClass} sm:gap-2.5`}>
            <TitanicIcon className="size-5 sm:size-[20pt]" />
            <span className="sr-only sm:not-sr-only">타이타닉</span>
          </Link>
        )}

        <Link href="/saju" className={navClass}>
          <SajuIcon className="size-5 sm:size-[20pt]" />
          <span className="sr-only sm:not-sr-only">사주</span>
        </Link>

        {showProjects && (
          <Link href="/cctv" className={navClass}>
            <Cctv className="size-5 sm:size-[20pt]" strokeWidth={1.75} />
            <span className="sr-only sm:not-sr-only">CCTV</span>
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3 whitespace-nowrap">
        {isLoggedIn && (
          <>
            {pathname !== "/chat" && (
              <Link href="/chat" className="font-medium hover:underline">
                챗봇
              </Link>
            )}
            <Link href="/admin" className="inline-flex items-center gap-1.5 font-medium hover:underline">
              <Sofa className="size-[13pt]" strokeWidth={1.75} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">라운지</span>
            </Link>
          </>
        )}
        <ThemeToggle />
        <AppLauncher />
      </div>
    </header>
  );
}
