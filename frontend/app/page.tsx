// 홈 (/): kwonsee 멀티 에이전트 사무실 (대표 카드·메뉴·프로젝트 바로가기·부서별 캐릭터 카드)

import {
  ArrowRight,
  BarChart3,
  DoorOpen,
  FolderKanban,
  LayoutGrid,
  MessageCircle,
  MessageSquare,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

// href 가 없는 프로젝트는 아직 내용이 없어 "준비 중"으로 표시한다.
const PROJECTS = [
  {
    title: "내가 1912년 타이타닉에 탑승했다면 살아남았을까?",
    category: "머신러닝",
    href: "/titanic",
  },
  {
    title: "내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?",
    category: "데이터 분석",
    href: "/cctv",
  },
  {
    title: "AI가 풀어 주는 나의 사주는 어떤 모습일까?",
    category: "AI 운세",
    href: null,
  },
];

// 캐릭터는 임시 카드다. 이미지는 나중에 추가한다.
type Agent = { role: string; room: string; href: string | null };
type Department = { id: string; label: string; icon: LucideIcon; agents: Agent[] };

const DEPARTMENTS: Department[] = [
  {
    id: "lobby",
    label: "로비",
    icon: DoorOpen,
    agents: [{ role: "안내원", room: "로비 안내", href: null }],
  },
  {
    id: "analysis",
    label: "분석실",
    icon: BarChart3,
    agents: [
      { role: "타이타닉 분석가", room: "생존 예측", href: "/titanic" },
      { role: "특성 엔지니어", room: "특성 테이블", href: "/features" },
      { role: "CCTV 분석가", room: "서울 CCTV", href: "/cctv" },
      { role: "지도 담당", room: "구별 지도", href: "/cctv#section-9" },
    ],
  },
  {
    id: "consulting",
    label: "상담실",
    icon: MessageCircle,
    agents: [
      { role: "사주 상담가", room: "사주 풀이", href: "/saju" },
      { role: "챗봇", room: "질문 답변", href: "/chat" },
    ],
  },
  {
    id: "operations",
    label: "운영실",
    icon: Settings,
    agents: [
      { role: "관리자", room: "관리 페이지", href: "/admin" },
      { role: "메일 관리자", room: "메일 관리", href: "/mail" },
    ],
  },
];

const MENU = [
  { label: "All", href: "#office", icon: LayoutGrid },
  { label: "프로젝트", href: "#projects", icon: FolderKanban },
  ...DEPARTMENTS.map((department) => ({
    label: department.label,
    href: `#${department.id}`,
    icon: department.icon,
  })),
];

const panelClass = "rounded-2xl border border-amber-200/15 bg-neutral-900/70 p-5";

function AgentCard({ agent }: { agent: Agent }) {
  const body = (
    <>
      <div className="flex aspect-[4/5] flex-col items-center justify-center gap-2 bg-gradient-to-b from-neutral-800 to-neutral-900 text-amber-200/40">
        <UserRound className="size-10" aria-hidden="true" />
        <span className="text-[11px]">캐릭터 준비 중</span>
      </div>
      <div className="border-t border-amber-200/15 px-3 py-2">
        <p className="text-sm font-bold text-amber-300">{agent.role}</p>
        <p className="text-xs text-neutral-400">{agent.room}</p>
      </div>
    </>
  );

  const cardClass =
    "block w-32 overflow-hidden rounded-xl border border-amber-200/20 bg-neutral-900 transition-colors";

  return agent.href ? (
    <Link href={agent.href} className={`${cardClass} hover:border-amber-300/70`}>
      {body}
    </Link>
  ) : (
    <div className={cardClass}>{body}</div>
  );
}

export default function HomePage() {
  return (
    <main id="office" className="flex-1 break-keep bg-neutral-950 px-4 py-8 text-neutral-100 sm:px-6">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[17rem_5.5rem_1fr]">
        {/* 대표 카드 */}
        <section aria-label="kwonsee 사무실 소개" className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-amber-300/40 bg-neutral-900">
            <div className="flex aspect-[3/4] flex-col items-center justify-center gap-3 bg-gradient-to-b from-amber-500/20 via-neutral-900 to-neutral-950 text-amber-300/60">
              <UserRound className="size-24" aria-hidden="true" />
              <span className="text-xs">대표 캐릭터 준비 중</span>
            </div>
            <div className="border-t border-amber-300/30 px-4 py-3">
              <p className="text-[11px] font-bold tracking-widest text-amber-300">AI AGENT · OFFICE</p>
              <h1 className="mt-0.5 font-bold">kwonsee 멀티 에이전트 사무실</h1>
            </div>
          </div>
          <p className="rounded-xl border border-amber-200/20 bg-neutral-900/80 px-4 py-2 text-sm text-neutral-300">
            “kwonsee 사무실에 오신 걸 환영해요.”
          </p>
        </section>

        {/* 메뉴 */}
        <nav aria-label="사무실 메뉴">
          <ul className="flex gap-2 overflow-x-auto lg:flex-col">
            {MENU.map((item, index) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-sm transition-colors ${
                    index === 0
                      ? "border-amber-300/60 bg-amber-300/15 text-amber-300"
                      : "border-amber-200/15 bg-neutral-900/70 text-neutral-200 hover:border-amber-300/50"
                  }`}
                >
                  <item.icon className="size-4" aria-hidden="true" />
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-6">
          {/* 프로젝트 바로가기 */}
          <section id="projects" aria-labelledby="projects-title" className={`${panelClass} scroll-mt-24`}>
            <h2 id="projects-title" className="font-bold text-amber-300">
              프로젝트
            </h2>
            <ul className="mt-4 grid gap-3 md:grid-cols-3">
              {PROJECTS.map((project) => (
                <li
                  key={project.title}
                  className="flex flex-col rounded-xl border border-amber-200/15 bg-neutral-950/60 p-4"
                >
                  <p className="text-xs text-amber-200/70">{project.category}</p>
                  <h3 className="mt-1 text-sm font-semibold">{project.title}</h3>
                  {project.href ? (
                    <Link
                      href={project.href}
                      aria-label={`${project.title} 바로가기`}
                      className="mt-4 inline-flex items-center justify-center gap-1 rounded-lg border border-amber-200/20 py-1.5 text-sm hover:border-amber-300/60"
                    >
                      바로가기
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="mt-4 rounded-lg border border-dashed border-neutral-700 py-1.5 text-center text-sm text-neutral-500">
                      준비 중
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* 부서별 캐릭터 */}
          <section aria-labelledby="agents-title" className={panelClass}>
            <h2 id="agents-title" className="flex items-center gap-2 font-bold text-amber-300">
              <MessageSquare className="size-4" aria-hidden="true" />
              캐릭터
            </h2>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-6">
              {DEPARTMENTS.map((department) => (
                <div key={department.id} id={department.id} className="scroll-mt-24">
                  <h3 className="mb-1.5 text-xs text-neutral-400">{department.label}</h3>
                  <ul className="flex flex-wrap gap-3">
                    {department.agents.map((agent) => (
                      <li key={agent.role}>
                        <AgentCard agent={agent} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
