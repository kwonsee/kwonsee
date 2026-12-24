// 작업장: WorkshopPresence 가 백엔드에서 받아 온 팀원과 접속 상태를 그림으로 보여 준다.
// 로그인하지 않았거나 백엔드가 승인하지 않으면 그림 대신 안내만 보여 준다.
"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, GraduationCap, MapPin } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { WorkshopMeetingChat } from "@/components/workshop-meeting-chat";
import { WorkshopProfileDialog } from "@/components/workshop-profile-dialog";
import { WorkshopScene, seatLabel, type WorkshopSceneHandle } from "@/components/workshop-scene";
import { useSessionStore } from "@/stores/session-store";
import { useWorkshopStore } from "@/stores/workshop-store";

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
  const isExpired = useSessionStore((state) => state.isExpired);
  const { team, error, arrivedIds, setTeam } = useWorkshopStore(
    useShallow((state) => ({ team: state.team, error: state.error, arrivedIds: state.arrivedIds, setTeam: state.setTeam })),
  );
  const sceneRef = useRef<WorkshopSceneHandle>(null);

  if (!accessToken) {
    const message = isExpired ? "로그인 시간이 끝났습니다. 다시 로그인해 주세요." : "작업장은 로그인한 뒤 볼 수 있습니다.";
    return <Notice message={message} href="/login" label="로그인" />;
  }

  if (!team) {
    if (error) return <Notice message={error} href="/admin" label="라운지로 돌아가기" />;
    return (
      <main className="flex min-h-[calc(100svh-5rem)] flex-1 items-center justify-center">
        <p className="text-muted-foreground">작업장을 불러오는 중입니다.</p>
      </main>
    );
  }

  const me = team.members.find((member) => member.is_me);
  const onlineCount = team.members.filter((member) => member.is_online).length;

  return (
    <main className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col gap-3 break-keep p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <GraduationCap className="size-7 text-emerald-600" aria-hidden="true" />
          <h1 className="text-2xl font-bold">작업장</h1>
          <span className="rounded-full bg-emerald-600/15 px-3 py-1 text-sm font-medium text-emerald-700 dark:text-emerald-300">
            접속 {onlineCount} / {team.members.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {me && (
            <>
              <WorkshopProfileDialog me={me} accessToken={accessToken} onSaved={setTeam} />
              <Button variant="outline" onClick={() => sceneRef.current?.goToSeat()}>
                <MapPin aria-hidden="true" />내 자리로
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

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {/* 좁은 화면에서는 그림을 줄이지 않고 옆으로 밀어서 본다. */}
      <div className="overflow-x-auto">
        <div className="min-w-[60rem]">
          <WorkshopScene ref={sceneRef} team={team} arrivedIds={arrivedIds} />
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {me
          ? "방향키(또는 WASD)를 누르거나 바닥을 누르면 내 캐릭터가 걷고, 의자나 소파를 누르면 앉습니다. 중앙 회의실에 들어가면 채팅창이 열립니다."
          : "관리자 계정은 보기만 할 수 있습니다. 움직이려면 팀원 계정으로 로그인해 주세요."}
      </p>

      <ul className="sr-only">
        {team.members.map((member) => (
          <li key={member.id}>{`${seatLabel(member)} ${member.is_online ? "접속 중" : "미접속"}`}</li>
        ))}
      </ul>

      {team.is_meeting_open && <WorkshopMeetingChat accessToken={accessToken} />}
    </main>
  );
}
