// 09 아래 안내: 서울 CCTV 배분(자원 배분 최적화)에서 AI 의사결정 에이전트로 확장하는 흐름.

import { ArrowDown, Bot, Building2, type LucideIcon } from "lucide-react";

const STAGES: { title: string; patterns: string; description: string; icon: LucideIcon }[] = [
  {
    title: "Seoul — 자원 배분 최적화",
    patterns: "Strategy · Builder · Chain of Responsibility · Facade",
    description: "총량과 자치구별 한도를 지키면서 배분 효과가 가장 잘 맞는 안을 찾습니다.",
    icon: Building2,
  },
  {
    title: "AI Agent — 자연어 기반 의사결정",
    patterns: "Command · Builder · Strategy · Facade",
    description: "사용자의 자연어 질문을 실행 가능한 분석 요청으로 바꿉니다.",
    icon: Bot,
  },
];

export function CctvAiAgent() {
  return (
    <div className="mt-8">
      <h3 className="mb-3 font-semibold">서울 CCTV 배분에서 AI 의사결정 에이전트까지</h3>
      <ol className="rounded-2xl border border-border p-4 text-sm">
        {STAGES.map((stage, index) => (
          <li key={stage.title}>
            {index > 0 && <ArrowDown className="mx-auto my-2 size-4 text-foreground/50" aria-hidden="true" />}
            <div className="flex items-start gap-3">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-muted">
                <stage.icon className="size-7 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold">{stage.title}</p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400">{stage.patterns}</p>
                <p className="mt-1 text-xs text-foreground/75">{stage.description}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-foreground/75">
        “2027년에 CCTV 1,000대를 구별로 10~150대씩, 치안 수요에 맞춰 배분해 줘.” 향후 LLM을 연결해 AI 에이전트로 확장하면
        Builder가 요청 조건을 묶고, Strategy가 배분안을 계산하고, Handler가 제약조건을 검증한 뒤 Folium 지도에 결과를
        표시할 수 있습니다.
      </p>
    </div>
  );
}
