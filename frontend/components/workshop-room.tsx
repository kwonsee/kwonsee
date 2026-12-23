// 작업장: 백엔드(GET /workspace/team)가 돌려준 팀원을 맡은 방에 한 명씩 앉힌다.
// 로그인하지 않았거나 백엔드가 승인하지 않으면 그림 대신 안내만 보여 준다.
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, GraduationCap, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkshopProfileDialog } from "@/components/workshop-profile-dialog";
import { WorkshopScene, seatLabel, type WorkspaceTeam } from "@/components/workshop-scene";
import { apiUrl } from "@/lib/api";
import { useSessionStore } from "@/stores/session-store";

type WorkshopResult = { token: string; data: WorkspaceTeam | null; error: string | null };

function Notice({ message, href, label }: { message: string; href: string; label: string }) {
  return (
    <main className="flex min-h-[calc(100svh-5rem)] flex-1 flex-col items-center justify-center gap-4 bg-muted/50 p-6">
      <p role="alert" className="text-muted-foreground">
        {message}
      </p>
      <Button asChild>
        <Link href={href}>{label}</Link>
      </Button>
    </main>
  );
}

export function WorkshopRoom() {
  const accessToken = useSessionStore((state) => state.session?.accessToken ?? null);
  const [result, setResult] = useState<WorkshopResult | null>(null);
  const [findCount, setFindCount] = useState(0);
  const meRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!accessToken) return;
    let ignore = false;
    async function load(token: string) {
      try {
        const response = await fetch(apiUrl("/workspace/team"), {
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload: unknown = await response.json().catch(() => null);
        if (ignore) return;
        if (!response.ok || !payload) {
          const detail = (payload as { detail?: unknown } | null)?.detail;
          setResult({ token, data: null, error: typeof detail === "string" && detail ? detail : "작업장을 불러오지 못했습니다." });
          return;
        }
        setResult({ token, data: payload as WorkspaceTeam, error: null });
      } catch {
        if (!ignore) setResult({ token, data: null, error: "백엔드 서버에 연결할 수 없어 작업장을 불러오지 못했습니다." });
      }
    }
    load(accessToken);
    return () => {
      ignore = true;
    };
  }, [accessToken]);

  if (!accessToken) return <Notice message="작업장은 로그인한 뒤 볼 수 있습니다." href="/login" label="로그인" />;

  const current = result?.token === accessToken ? result : null;
  if (!current) {
    return (
      <main className="flex min-h-[calc(100svh-5rem)] flex-1 items-center justify-center">
        <p className="text-muted-foreground">작업장을 불러오는 중입니다.</p>
      </main>
    );
  }
  if (!current.data) {
    return <Notice message={current.error ?? "작업장을 불러오지 못했습니다."} href="/admin" label="라운지로 돌아가기" />;
  }

  const team = current.data;
  const me = team.members.find((member) => member.is_me);

  function findMySeat() {
    setFindCount((count) => count + 1);
    meRef.current?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }

  return (
    <main className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col gap-3 break-keep p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <GraduationCap className="size-7 text-emerald-600" aria-hidden="true" />
          <h1 className="text-2xl font-bold">작업장</h1>
          <span className="rounded-full bg-emerald-600/15 px-3 py-1 text-sm font-medium text-emerald-700 dark:text-emerald-300">
            {team.team} {team.members.length}명
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {me && (
            <>
              <WorkshopProfileDialog
                me={me}
                accessToken={accessToken}
                onSaved={(data) => setResult({ token: accessToken, data, error: null })}
              />
              <Button variant="outline" onClick={findMySeat}>
                <MapPin aria-hidden="true" />내 자리
              </Button>
            </>
          )}
          <Button variant="outline" asChild>
            <Link href="/admin">
              <ArrowLeft aria-hidden="true" />
              라운지
            </Link>
          </Button>
        </div>
      </div>

      {/* 좁은 화면에서는 그림을 줄이지 않고 옆으로 밀어서 본다. */}
      <div className="overflow-x-auto">
        <div className="min-w-[60rem]">
          <WorkshopScene team={team} findCount={findCount} meRef={meRef} />
        </div>
      </div>

      <ul className="sr-only">
        {team.members.map((member) => (
          <li key={member.id}>{seatLabel(member)}</li>
        ))}
      </ul>
    </main>
  );
}
