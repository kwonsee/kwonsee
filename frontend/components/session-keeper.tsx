// 로그인 유지: 창이 열려 있는 동안 토큰이 끝나기 전에 연장한다. 절전에서 깨어나거나 탭으로 돌아오면 바로 확인한다.
"use client";

import { useEffect } from "react";
import { renewSession } from "@/lib/session-renewal";
import { useSessionStore } from "@/stores/session-store";

const CHECK_INTERVAL = 30_000;

export function SessionKeeper() {
  const renewAt = useSessionStore((state) => state.session?.renewAt ?? null);

  useEffect(() => {
    if (renewAt === null) return;
    const check = () => {
      if (Date.now() >= renewAt) void renewSession();
    };
    const timer = window.setInterval(check, CHECK_INTERVAL);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [renewAt]);

  return null;
}
