// 서울 CCTV 06 프로젝트 아키텍처: 백엔드 폴더 설계안, 호출 흐름(Facade·Builder·Strategy·Handler), 03 선택 실습용 Adapter 구조.

import { ArrowDown, Blocks, FolderOpen, Layers, ListChecks, Split, type LucideIcon } from "lucide-react";

const FOLDERS = [
  { name: "builder", files: ["allocation_builder.py"] },
  {
    name: "strategy",
    files: [
      "allocation_strategy.py",
      "equal_strategy.py",
      "proportional_strategy.py",
      "weighted_strategy.py",
      "greedy_strategy.py",
      "integer_programming_strategy.py",
    ],
  },
  {
    name: "handler",
    files: ["allocation_handler.py", "budget_handler.py", "constraint_handler.py", "fairness_handler.py"],
  },
  { name: "model", files: ["seoul_model.py", "allocation_request.py", "allocation_result.py"] },
  { name: "service", files: ["analysis_service.py", "allocation_service.py", "seoul_service.py"] },
  { name: "controller", files: ["seoul_controller.py"] },
];

const STEPS: { name: string; role: string; description: string; icon: LucideIcon }[] = [
  {
    name: "Builder",
    role: "배분 조건 구성",
    description: "05의 지역 수요 점수와 총 1,000대, 구별 10~150대 조건을 묶습니다.",
    icon: Blocks,
  },
  {
    name: "Strategy",
    role: "배분 알고리즘 실행",
    description: "균등 배분이나 인구 비례 배분 등 선택한 방식으로 구별 대수를 계산합니다.",
    icon: Split,
  },
  {
    name: "Handler",
    role: "제약조건 검증",
    description: "배분안이 예산과 자치구별 제한, 형평성 기준을 충족하는지 확인합니다.",
    icon: ListChecks,
  },
];

const ADAPTER_TREE = `backend/seoul/
├── adapter/
│   ├── geocoding_adapter.py
│   └── google_maps_adapter.py
└── service/
    ├── extract_service.py
    ├── preprocessing_service.py
    ├── geocoding_service.py
    ├── aggregation_service.py
    └── visualization_service.py`;

function Arrow() {
  return <ArrowDown className="mx-auto my-2 size-4 text-foreground/50" aria-hidden="true" />;
}

export function CctvArchitecture() {
  return (
    <>
      <h2 id="section-6" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">
        06 프로젝트 아키텍처
      </h2>

      <div className="grid gap-4 md:grid-cols-[2fr_3fr]">
        <div className="rounded-2xl border border-border p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <FolderOpen className="size-4" aria-hidden="true" />
            백엔드 폴더 설계안
          </h3>
          <div className="mt-3 font-mono text-xs">
            <p className="font-semibold">backend/seoul/</p>
            {FOLDERS.map((folder) => (
              <details key={folder.name} open className="ml-3 mt-1.5">
                <summary className="cursor-pointer font-semibold">{folder.name}/</summary>
                <ul className="ml-5 mt-1 space-y-0.5 text-foreground/70">
                  {folder.files.map((file) => (
                    <li key={file}>{file}</li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border p-4 text-sm">
          <h3 className="flex items-center gap-2 font-semibold">
            <Layers className="size-4" aria-hidden="true" />
            호출 흐름
          </h3>
          <div className="mt-3 text-center">
            <p className="rounded-xl bg-muted px-3 py-3 font-semibold">Next.js</p>
            <Arrow />
            <div className="rounded-xl border border-border px-3 py-3">
              <p className="font-semibold">SeoulController</p>
              <p className="text-xs text-foreground/70">API 요청 및 응답</p>
            </div>
            <Arrow />
            <div className="rounded-xl bg-emerald-50 px-3 py-3 dark:bg-emerald-950/50">
              <p className="font-semibold">SeoulService · Facade</p>
              <p className="text-xs text-foreground/70">하나의 요청을 배분 조건 구성부터 결과 검증까지 조율합니다.</p>
            </div>
          </div>
          <ul className="ml-4 border-l border-foreground/30 pt-3">
            {STEPS.map((step) => (
              <li key={step.name} className="relative mb-3 pl-5 last:mb-0">
                <span aria-hidden="true" className="absolute left-0 top-1/2 w-4 border-t border-foreground/30" />
                <div className="rounded-xl border border-border px-3 py-2.5">
                  <p className="flex items-center gap-1.5">
                    <step.icon className="size-3.5" aria-hidden="true" />
                    <span className="font-semibold">{step.name}</span>
                    <span className="text-xs">{step.role}</span>
                  </p>
                  <p className="mt-1 text-xs text-foreground/70">{step.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-border p-4 sm:p-5">
        <h3 className="text-sm font-semibold">03 선택 실습을 연결할 때 · Adapter</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-4 text-xs leading-relaxed text-emerald-200">
            {ADAPTER_TREE}
          </pre>
          <p className="text-sm text-foreground/75">
            경찰서 이름으로 위치를 조회할 때만 이 파일들을 추가합니다. GeocodingService는 GeocodingAdapter에 조회를
            요청하고, GoogleMapsAdapter는 결과를 주소·위도·경도로 정리합니다. 카카오맵이나 네이버 지도로 바꿀 때는
            어댑터만 교체하면 집계와 배분 로직을 유지할 수 있습니다.
          </p>
        </div>
      </div>
    </>
  );
}
