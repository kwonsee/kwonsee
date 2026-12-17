// 관리자 모드 (/admin): 로그인에 성공하면 이동하는 화면. 백엔드가 승인한 세션이 있을 때만 보여준다.
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useSessionStore } from "@/stores/session-store";

export default function AdminPage() {
  const session = useSessionStore((state) => state.session);

  return (
    <main className="flex min-h-[calc(100svh-5rem)] flex-1 flex-col items-center justify-center gap-4 bg-muted/50 p-6">
      {session ? (
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">관리자 모드</h1>
      ) : (
        <>
          <p className="text-muted-foreground">관리자 모드는 로그인한 뒤 볼 수 있습니다.</p>
          <Button asChild>
            <Link href="/login">로그인</Link>
          </Button>
        </>
      )}
    </main>
  );
}
