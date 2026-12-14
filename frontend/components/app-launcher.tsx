// 앱 런처: 상단 내비게이션 오른쪽의 격자 버튼을 누르면 사이트 안의 기능을 아이콘 격자로 보여 준다.
// 사이트 안 페이지로 이동하는 링크만 둔다. 데이터 입출력(fetch)은 넣지 않는다.
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { GripIcon, User, Wrench } from "lucide-react";
import { SajuIcon } from "@/components/icons";
import { useSessionStore } from "@/stores/session-store";

const APPS: { label: string; href: string; icon: ReactNode }[] = [
  { label: "로그인", href: "/login", icon: <User className="size-6" strokeWidth={1.75} /> },
  { label: "피처 작업", href: "/features", icon: <Wrench className="size-6" strokeWidth={1.75} /> },
  { label: "사주", href: "/saju", icon: <SajuIcon className="size-6" /> },
];

export function AppLauncher() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isLoggedIn = useSessionStore((state) => Boolean(state.session));
  // 로그인한 상태에서는 로그인 아이콘을 숨긴다 (로그아웃은 상단 내비게이션에 있다)
  const apps = isLoggedIn ? APPS.filter((app) => app.href !== "/login") : APPS;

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
          {apps.map((app) => (
            <Link
              key={app.href}
              role="menuitem"
              href={app.href}
              onClick={() => setOpen(false)}
              className="flex flex-col items-center gap-2 rounded-xl px-2 py-3 text-sm font-medium text-foreground/85 transition-colors hover:bg-muted hover:text-foreground"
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
