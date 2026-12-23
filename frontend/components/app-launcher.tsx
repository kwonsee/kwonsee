// 앱 런처: 상단 내비게이션 오른쪽의 격자 버튼을 누르면 사이트 안의 기능을 아이콘 격자로 보여 준다.
// 사이트 안 페이지로 이동하는 링크만 둔다. 로그아웃하면 작업장에서도 나간다.
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { GripIcon, LogIn, LogOut, Wrench } from "lucide-react";
import { SajuIcon } from "@/components/icons";
import { useSessionStore } from "@/stores/session-store";
import { leaveWorkshop } from "@/stores/workshop-store";

const APPS: { label: string; href: string; icon: ReactNode }[] = [
  { label: "피처 작업", href: "/features", icon: <Wrench className="size-6" strokeWidth={1.75} /> },
  { label: "사주", href: "/saju", icon: <SajuIcon className="size-6" /> },
];

const itemClass =
  "flex cursor-pointer flex-col items-center gap-2 rounded-xl px-2 py-3 text-sm font-medium text-foreground/85 transition-colors hover:bg-muted hover:text-foreground";

export function AppLauncher() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isLoggedIn = useSessionStore((state) => Boolean(state.session));
  const logout = useSessionStore((state) => state.logout);

  function handleLogout() {
    const session = useSessionStore.getState().session;
    if (session?.accessLevel === "member") void leaveWorkshop(session.accessToken);
    setOpen(false);
    logout();
    router.push("/");
  }

  // 열려 있을 때 바깥을 누르거나 Esc 를 누르면 닫는다.
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="앱 런처"
        title="앱 런처"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-muted ${
          open ? "bg-muted" : ""
        }`}
      >
        <GripIcon className="size-5" strokeWidth={2} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="앱 런처"
          className="absolute right-0 top-full mt-2 grid w-64 grid-cols-3 gap-1 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-[0_4px_24px_rgba(0,0,0,0.12)]"
        >
          {/* 첫 칸: 로그인 상태에 따라 로그인 / 로그아웃 */}
          {isLoggedIn ? (
            <button type="button" role="menuitem" onClick={handleLogout} className={itemClass}>
              <LogOut className="size-6" strokeWidth={1.75} />
              <span>로그아웃</span>
            </button>
          ) : (
            <Link role="menuitem" href="/login" onClick={() => setOpen(false)} className={itemClass}>
              <LogIn className="size-6" strokeWidth={1.75} />
              <span>로그인</span>
            </Link>
          )}
          {APPS.map((app) => (
            <Link
              key={app.href}
              role="menuitem"
              href={app.href}
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              {app.icon}
              <span>{app.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
