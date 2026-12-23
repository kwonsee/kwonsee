// 라운지: 관리자가 직원을 누르면 맡은 페이지로 이동한다. 팀원에게는 직원이 자물쇠로 잠겨 있다. 위쪽 버튼은 팀별로 보기, 아래쪽 입력창은 직원 찾기다.
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Hammer, Lock, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BOSS,
  OfficeScene,
  Skyline,
  TEAMS,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WORKSHOP,
  project,
  type TeamId,
} from "@/components/admin-office-scene";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/stores/session-store";

const EMPLOYEES = TEAMS.flatMap((team) => team.employees.map((employee) => ({ ...employee, team })));

const pillClass = "rounded-full bg-white/95 text-neutral-800 shadow-lg";

// 캐릭터 머리부터 이름표까지를 덮는 위치 (그림 크기에 대한 %)
export function spotStyle(x: number, y: number) {
  const [left, top] = project(x + 1, y + 0.2);
  return { left: `${(left / VIEW_WIDTH) * 100}%`, top: `${((top - 105) / VIEW_HEIGHT) * 100}%` };
}

export const spotClass =
  "group absolute flex h-[17.5%] w-[8%] -translate-x-1/2 items-end justify-center rounded-xl outline-none transition-opacity";

export function NameTag({ name, color, locked = false }: { name: string; color: string; locked?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-neutral-800 shadow-md ring-neutral-900 transition-transform group-hover:scale-110 group-focus-visible:ring-2">
      <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
      {name}
      {locked && <Lock className="size-3 text-neutral-500" aria-label="잠김" />}
    </span>
  );
}

export function AdminOffice() {
  const router = useRouter();
  const isAdmin = useSessionStore((state) => state.session?.accessLevel === "admin");
  const [activeTeam, setActiveTeam] = useState<TeamId | null>(null);
  const [query, setQuery] = useState("");

  const keyword = query.trim().toLowerCase();
  const matches = keyword
    ? EMPLOYEES.filter(({ role, task, team }) => `${role} ${task} ${team.label}`.toLowerCase().includes(keyword))
    : [];
  const target = isAdmin ? matches.find((employee) => employee.href) : undefined;

  function goToEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (target?.href) router.push(target.href);
  }

  return (
    <main className="relative flex-1 overflow-hidden break-keep bg-[#b7a3d6]">
      <h1 className="sr-only">라운지</h1>
      <Skyline />

      {/* 좁은 화면에서는 그림을 줄이지 않고 옆으로 밀어서 본다. */}
      <div className="relative overflow-x-auto">
        <div className="relative mx-auto aspect-[16/9] w-[max(60rem,min(100%,calc((100svh-5rem)*16/9)))]">
          <OfficeScene activeTeam={activeTeam} />

          <div className={spotClass} style={spotStyle(BOSS.x, BOSS.y)}>
            <NameTag name={isAdmin ? "대표님 (나)" : "대표님"} color="#2f3550" />
          </div>
          <Link
            href={WORKSHOP.href}
            title="작업장으로 이동"
            className={cn(spotClass, "w-[15%]", activeTeam && "opacity-30")}
            style={spotStyle(18.3, WORKSHOP.desks[0].y)}
          >
            <NameTag name="작업장으로 이동" color={WORKSHOP.color} />
          </Link>
          {EMPLOYEES.map(({ role, task, href, team, x, y }) => {
            const className = cn(spotClass, activeTeam && activeTeam !== team.id && "opacity-30");
            return href && isAdmin ? (
              <Link key={role} href={href} title={task} className={className} style={spotStyle(x, y)}>
                <NameTag name={role} color={team.color} />
              </Link>
            ) : (
              <div
                key={role}
                title={href ? "관리자만 들어갈 수 있습니다" : task}
                className={cn(className, href && "cursor-not-allowed")}
                style={spotStyle(x, y)}
              >
                <NameTag name={href ? role : `${role} · ${task}`} color={team.color} locked={Boolean(href)} />
              </div>
            );
          })}
        </div>
      </div>

      <Button asChild className={cn(pillClass, "absolute right-4 top-16 hover:bg-white sm:right-6 md:top-4")}>
        <Link href={WORKSHOP.href}>
          <Hammer aria-hidden="true" />
          작업장으로 이동
        </Link>
      </Button>

      <div
        role="group"
        aria-label="팀별로 보기"
        className={cn(pillClass, "absolute left-1/2 top-3 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 overflow-x-auto p-1")}
      >
        {[...TEAMS, null].map((team) => {
          const isActive = activeTeam === (team?.id ?? null);
          return (
            <button
              key={team?.id ?? "all"}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveTeam(team?.id ?? null)}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium",
                isActive ? "bg-neutral-900 text-white" : "hover:bg-neutral-200",
              )}
            >
              {team && <span className="size-2 rounded-full" style={{ backgroundColor: team.color }} />}
              {team?.label ?? "전체"}
            </button>
          );
        })}
      </div>

      <div className="absolute inset-x-3 bottom-3 mx-auto max-w-2xl">
        {keyword && (
          <div aria-live="polite" className="mb-2 rounded-2xl bg-white/95 p-2 text-sm text-neutral-800 shadow-lg">
            {matches.length === 0 && <p className="px-2 py-1">맞는 직원이 없습니다.</p>}
            <ul>
              {matches.map(({ role, task, href, team }) => {
                const label = `${team.label} · ${role} · ${task}`;
                return (
                  <li key={role}>
                    {href && isAdmin ? (
                      <Link href={href} className="block rounded-lg px-2 py-1 hover:bg-neutral-200">
                        {label}
                      </Link>
                    ) : (
                      <span className="block px-2 py-1 text-neutral-500">{label}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <form onSubmit={goToEmployee} className={cn(pillClass, "flex items-center gap-2 py-1.5 pl-4 pr-1.5")}>
          <Search className="size-4 shrink-0 text-neutral-500" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="직원 찾기"
            placeholder="직원 찾기 — 예) 메일, 타이타닉, 사주"
            className="border-0 bg-transparent px-0 text-neutral-900 shadow-none placeholder:text-neutral-500 focus-visible:ring-0 dark:bg-transparent"
          />
          <Button type="submit" disabled={!target} className="rounded-full bg-neutral-900 px-5 text-white hover:bg-neutral-700">
            이동
          </Button>
        </form>
      </div>
    </main>
  );
}
