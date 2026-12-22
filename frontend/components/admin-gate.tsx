// 관리자 화면 문: 백엔드가 관리자(admin)로 승인한 세션일 때만 안쪽 화면을 보여준다. /admin 아래 페이지가 함께 쓴다.
"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useSessionStore } from "@/stores/session-store";

export function AdminGate({ children }: { children: ReactNode }) {
  const session = useSessionStore((state) => state.session);

  if (session?.accessLevel === "admin") return children;

  return (
    <main className="flex min-h-[calc(100svh-5rem)] flex-1 flex-col items-center justify-center gap-4 bg-muted/50 p-6">
      {session ? (
        <>
          <p className="text-muted-foreground">관리자 모드는 관리자만 볼 수 있습니다.</p>
          <Button asChild>
            <Link href="/workspace">워크스페이스로 가기</Link>
          </Button>
        </>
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
