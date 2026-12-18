// 서울 CCTV 07 추천 디자인 패턴: 패턴별 적용 대상, 패턴 결합 구조, Builder 적용 예시.

import { ArrowDown, Code } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PRIORITY_COLORS = {
  필수: "text-red-600 dark:text-red-400",
  추천: "text-orange-600 dark:text-orange-400",
  확장: "text-amber-600 dark:text-amber-400",
} as const;

const PATTERNS: { name: string; target: string; priority: keyof typeof PRIORITY_COLORS }[] = [
  { name: "Strategy", target: "CCTV 배분 알고리즘 교체", priority: "필수" },
  { name: "Builder", target: "예산, 설치 대수, 가중치, 제약조건 구성", priority: "필수" },
  { name: "Chain of Responsibility", target: "배분 조건의 단계별 검증", priority: "추천" },
  { name: "Facade", target: "전체 분석 및 최적화 과정 제어", priority: "추천" },
  { name: "Template Method", target: "배분 알고리즘의 공통 실행 절차", priority: "추천" },
  { name: "Command", target: "배분 시뮬레이션 실행 및 이력 관리", priority: "확장" },
];

const STRATEGIES = ["균등 배분", "가중치 배분", "탐욕 알고리즘", "정수계획법"];

const BUILDER_CODE = `request = (
    AllocationBuilder()
    .set_year(2027)
    .set_total_cctv(1000)
    .set_minimum_per_district(10)
    .set_maximum_per_district(150)
    .set_objective("maximize_demand_coverage")
    .build()
)`;

const USER_REQUESTS = [
  "CCTV 1,000대를 배분해 줘.",
  "모든 자치구에 최소 10대씩 배분해 줘.",
  "특정 자치구에 전체 물량의 15%를 초과해 배분하지 마.",
  "지역 수요와 지역 간 형평성을 동시에 고려해 줘.",
];

const BOX_STYLES = {
  outline: "border border-border",
  blue: "bg-blue-50 dark:bg-blue-950/50",
  green: "bg-emerald-50 dark:bg-emerald-950/50",
};

function FlowBox({ title, description, tone }: { title: string; description: string; tone: keyof typeof BOX_STYLES }) {
  return (
    <div className={`rounded-xl px-3 py-3 ${BOX_STYLES[tone]}`}>
      <p className="font-semibold">{title}</p>
      <p className="text-xs text-foreground/70">{description}</p>
    </div>
  );
}

function Arrow() {
  return <ArrowDown className="mx-auto my-2 size-4 text-foreground/50" aria-hidden="true" />;
}

export function CctvDesignPatterns() {
  return (
    <>
      <h2 id="section-7" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">
        07 추천 디자인 패턴
      </h2>
      <div className="rounded-2xl border border-border p-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>디자인 패턴</TableHead>
              <TableHead>적용 대상</TableHead>
              <TableHead>우선순위</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PATTERNS.map((pattern) => (
              <TableRow key={pattern.name}>
                <TableCell className="font-semibold">{pattern.name}</TableCell>
                <TableCell className="whitespace-normal">{pattern.target}</TableCell>
                <TableCell className={`font-semibold ${PRIORITY_COLORS[pattern.priority]}`}>{pattern.priority}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <h3 className="mb-3 mt-8 font-semibold">디자인 패턴 결합 구조</h3>
      <div className="rounded-2xl border border-border p-4 text-center text-sm sm:p-5">
        <FlowBox title="사용자 질문" description="“지역 수요에 맞춰 CCTV 1,000대를 어떻게 나눌까?”" tone="outline" />
        <Arrow />
        <FlowBox title="Builder" description="설치 대수 · 목표 · 최소 및 최대 배분량" tone="blue" />
        <Arrow />
        <FlowBox title="Facade — SeoulService" description="전체 의사결정 과정 제어" tone="outline" />
        <Arrow />
        <div className={`rounded-xl px-3 py-3 ${BOX_STYLES.blue}`}>
          <p className="font-semibold">Strategy</p>
          <p className="text-xs text-foreground/70">배분 및 최적화 알고리즘 선택</p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {STRATEGIES.map((strategy) => (
              <li key={strategy} className="rounded-full bg-card px-3 py-1.5 text-xs">
                {strategy}
              </li>
            ))}
          </ul>
        </div>
        <Arrow />
        <FlowBox
          title="Chain of Responsibility"
          description="총량 검증 → 지역별 제약 검증 → 형평성 검증"
          tone="outline"
        />
        <Arrow />
        <FlowBox title="최적화 결과" description="25개 자치구별 신규 CCTV 배분안" tone="green" />
      </div>

      <h3 className="mb-2 mt-8 font-semibold">Builder 패턴 적용 예시</h3>
      <p className="mb-4 text-sm text-foreground/75">
        이번 실습의 핵심은 Builder입니다. 사용자의 질문을 프로그램이 계산할 수 있는 조건으로 변환합니다.
      </p>
      <div className="rounded-2xl bg-zinc-900 p-4 text-zinc-100">
        <p className="flex items-center gap-1.5 text-xs font-semibold">
          <Code className="size-3.5" aria-hidden="true" />
          Python
        </p>
        <pre className="mt-3 overflow-x-auto text-xs font-semibold leading-relaxed text-sky-200">{BUILDER_CODE}</pre>
      </div>
      <p className="mt-4 text-sm text-foreground/75">사용자는 다음과 같이 배분 조건을 요청할 수 있습니다.</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground/75">
        {USER_REQUESTS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-foreground/75">
        Builder는 여러 조건을 하나의 요청 객체로 묶습니다. 예시에서는 전체 1,000대의 15%인 150대를 자치구별 상한으로
        설정합니다.
      </p>
    </>
  );
}
