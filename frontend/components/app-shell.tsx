// 공통 틀: 위쪽 헤더, 아래쪽 리모콘 풋터, 메일 창. 챗 화면은 대화창이 안에서 스크롤되도록 높이를 화면에 고정하고 풋터를 두지 않는다.
"use client";

import { usePathname } from "next/navigation";
import { MailDialog } from "@/components/mail-dialog";
import { RemoteFooter } from "@/components/remote-nav";
import { SessionKeeper } from "@/components/session-keeper";
import { SiteHeader } from "@/components/site-header";
import { WorkshopPresence } from "@/components/workshop-presence";

export function AppShell({ children }: { children: React.ReactNode }) {
  const isChat = usePathname() === "/chat";

  return (
    <>
      <div className={`flex ${isChat ? "h-dvh" : "min-h-svh"} flex-col bg-background text-foreground`}>
        <SiteHeader />
        {children}
        {!isChat && <RemoteFooter />}
      </div>
      <MailDialog />
      <SessionKeeper />
      <WorkshopPresence />
    </>
  );
}
