// 접속 알림: 팀원이 로그인해 있는 동안 어느 화면에 있든 백엔드에 접속을 알린다. 작업장에서는 더 자주 주고받는다.
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useSessionStore } from "@/stores/session-store";
import { leaveWorkshopNow, syncWorkshop, useWorkshopStore } from "@/stores/workshop-store";

const WORKSHOP_INTERVAL = 3_000;
const IDLE_INTERVAL = 30_000;

export function WorkshopPresence() {
  const inWorkshop = usePathname() === "/workshop";
  const accessToken = useSessionStore((state) => state.session?.accessToken ?? null);
  const isMember = useSessionStore((state) => state.session?.accessLevel === "member");

  useEffect(() => {
    if (!accessToken) useWorkshopStore.getState().reset();
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken || !isMember) return;
    const handlePageHide = () => leaveWorkshopNow(accessToken);
    window.addEventListener("pagehide", handlePageHide);
    return () => window.removeEventListener("pagehide", handlePageHide);
  }, [accessToken, isMember]);

  useEffect(() => {
    if (!accessToken || (!isMember && !inWorkshop)) return;
    const token = accessToken;
    let stopped = false;
    let busy = false;
    let timer: number | undefined;

    async function tick() {
      if (busy || stopped) return;
      busy = true;
      window.clearTimeout(timer);
      const keepGoing = await syncWorkshop(token, isMember, () => !stopped);
      busy = false;
      if (stopped || !keepGoing) return;
      timer = window.setTimeout(tick, inWorkshop && !document.hidden ? WORKSHOP_INTERVAL : IDLE_INTERVAL);
    }
    function handleVisibility() {
      if (!document.hidden && timer !== undefined) tick();
    }

    tick();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [accessToken, isMember, inWorkshop]);

  return null;
}
