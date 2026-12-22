// 팀 워크스페이스: 백엔드(GET /workspace/team)가 돌려준 팀원을 관리자 사무실과 같은 픽셀 사무실 책상에 앉힌다.
// 로그인하지 않았거나 백엔드가 승인하지 않으면 사무실 대신 안내만 보여 준다.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NameTag, spotClass, spotStyle } from "@/components/admin-office";
import {
  Bookcase,
  Cafe,
  Disc,
  Elevator,
  Floor,
  GameZone,
  Lounge,
  MeetingTable,
  Plant,
  Railing,
  Sign,
  Skyline,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  Workstation,
} from "@/components/admin-office-scene";
import type { CharacterId } from "@/components/pixel-character";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/api";
import { useSessionStore } from "@/stores/session-store";

// 백엔드 페이로드 형식 (backend/spokes/launcher/workspace/domain/workspace_model.py 의 WorkspaceMember, WorkspaceTeam)
type WorkspaceMember = { id: number; name: string; role: string; is_me: boolean };
type WorkspaceTeam = { team: string; members: WorkspaceMember[] };
type TeamResult = { token: string; data: WorkspaceTeam | null; error: string | null };

const TEAM_COLOR = "#8a5cc2";
const LAPTOP_COLOR = "#6d4a9c";
// 책상 자리 (뒤쪽 자리부터). 앞의 네 자리는 관리자 사무실의 분석실 자리와 같다.
const DESKS = [
  { x: 10.6, y: 2.4 },
  { x: 13.6, y: 2.4 },
  { x: 9.2, y: 6.9 },
  { x: 12.2, y: 6.9 },
  { x: 9.8, y: 13.6 },
  { x: 12.8, y: 13.6 },
];
const CHARACTERS: CharacterId[] = ["persona", "map", "guide", "feature", "cctv", "titanic"];

function seatOf(index: number) {
  return { ...DESKS[index % DESKS.length], character: CHARACTERS[index % CHARACTERS.length] };
}

function TeamScene({ team }: { team: WorkspaceTeam }) {
  return (
    <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <linearGradient id="office-floor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbd3a2" />
          <stop offset="1" stopColor="#f0a868" />
        </linearGradient>
      </defs>
      <Floor />
      <Railing />
      <Plant x={0.9} y={0.9} size={1.2} />
      <Cafe />
      <Plant x={10.2} y={0.8} />
      <Plant x={14.6} y={0.7} />
      <Bookcase x={16.2} />
      <Bookcase x={18.9} />
      <Lounge />
      <Plant x={0.9} y={8.6} />
      <GameZone />
      <Plant x={0.8} y={13.4} size={1.1} />
      <MeetingTable />
      <Disc x={12.8} y={5.3} r={3.9} fill="#cdb2ea" opacity={0.7} />
      <Sign x={11.7} y={1} w={3} label={team.team} color={TEAM_COLOR} />
      {team.members.map((member, index) => {
        const seat = seatOf(index);
        return (
          <Workstation key={member.id} x={seat.x} y={seat.y} character={seat.character} color={TEAM_COLOR} laptop={LAPTOP_COLOR} />
        );
      })}
      <Plant x={17.4} y={2.6} size={0.9} />
      <Elevator />
      <Plant x={5} y={16.9} />
      <Plant x={21.3} y={8} />
      <Plant x={11.5} y={17.3} />
      <Plant x={20.2} y={16.9} size={1.2} />
      <Plant x={20.9} y={15.2} size={1.2} />
    </svg>
  );
}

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

export function WorkspaceOffice() {
  const accessToken = useSessionStore((state) => state.session?.accessToken ?? null);
  const [result, setResult] = useState<TeamResult | null>(null);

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
        if (!response.ok) {
          const detail = (payload as { detail?: unknown } | null)?.detail;
          setResult({ token, data: null, error: typeof detail === "string" && detail ? detail : "워크스페이스를 불러오지 못했습니다." });
          return;
        }
        setResult({ token, data: payload as WorkspaceTeam, error: null });
      } catch {
        if (!ignore) setResult({ token, data: null, error: "백엔드 서버에 연결할 수 없어 워크스페이스를 불러오지 못했습니다." });
      }
    }
    load(accessToken);
    return () => {
      ignore = true;
    };
  }, [accessToken]);

  if (!accessToken) return <Notice message="워크스페이스는 로그인한 뒤 볼 수 있습니다." href="/login" label="로그인" />;

  const current = result?.token === accessToken ? result : null;
  if (!current) {
    return (
      <main className="flex min-h-[calc(100svh-5rem)] flex-1 items-center justify-center bg-[#b7a3d6]">
        <p className="text-neutral-800">워크스페이스를 불러오는 중입니다.</p>
      </main>
    );
  }
  if (current.error || !current.data) {
    return <Notice message={current.error ?? "워크스페이스를 불러오지 못했습니다."} href="/login" label="로그인으로 돌아가기" />;
  }

  const team = current.data;

  return (
    <main className="relative flex-1 overflow-hidden break-keep bg-[#b7a3d6]">
      <h1 className="sr-only">{team.team} 워크스페이스</h1>
      <Skyline />

      {/* 좁은 화면에서는 그림을 줄이지 않고 옆으로 밀어서 본다. */}
      <div className="relative overflow-x-auto">
        <div className="relative mx-auto aspect-[16/9] w-[max(60rem,min(100%,calc((100svh-5rem)*16/9)))]">
          <TeamScene team={team} />
          {team.members.map((member, index) => {
            const seat = seatOf(index);
            const name = [member.name, member.role].filter(Boolean).join(" · ");
            return (
              <div key={member.id} className={spotClass} style={spotStyle(seat.x, seat.y)}>
                <NameTag name={member.is_me ? `${name} (나)` : name} color={member.is_me ? "#2f3550" : TEAM_COLOR} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/95 px-4 py-1.5 text-sm font-medium text-neutral-800 shadow-lg">
        <span className="size-2 rounded-full" style={{ backgroundColor: TEAM_COLOR }} />
        {team.team} 워크스페이스 · 팀원 {team.members.length}명
      </div>
    </main>
  );
}
