// 공통 틀: 왼쪽 리모콘, 위쪽 헤더, 메일 창. 챗 화면은 대화창이 안에서 스크롤되도록 높이를 화면에 고정한다.
"use client";

import { usePathname } from "next/navigation";
import { MailDialog } from "@/components/mail-dialog";
import { RemoteNav } from "@/components/remote-nav";
import { SiteHeader } from "@/components/site-header";

export function AppShell({ children }: { children: React.ReactNode }) {
  const isChat = usePathname() === "/chat";

  return (
    <>
      <RemoteNav />
      <div
        className={`flex ${isChat ? "h-dvh" : "min-h-svh"} flex-col bg-background pb-20 text-foreground sm:pb-0`}
      >
        <SiteHeader />
        {children}
      </div>
      <MailDialog />
    </>
  );
}
