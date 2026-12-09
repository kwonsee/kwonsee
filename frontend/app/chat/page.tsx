// 챗봇 (/chat): 백엔드가 승인한 세션이 있을 때만 대화창을 보여준다.
"use client";

import Link from "next/link";
import { Chat } from "@/components/chat";
import { Button } from "@/components/ui/button";
import { useSessionStore } from "@/stores/session-store";

export default function ChatPage() {
  const session = useSessionStore((state) => state.session);

  if (!session) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p className="text-muted-foreground">챗봇은 로그인한 뒤 사용할 수 있습니다.</p>
        <Button asChild>
          <Link href="/login">로그인</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col px-3 pb-2 sm:pl-24">
      <h1 className="my-4 text-2xl font-bold">kwonsee</h1>
      <Chat />
    </main>
  );
}
