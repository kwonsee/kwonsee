// 서울 구별 지도: 백엔드(GET /seoul/districts)가 돌려준 지표와 5분위를 붉은색 5단계로 칠한다.
// 시뮬레이션 설정에서 전송해 백엔드(POST /seoul/allocation)가 배분 결과를 돌려주면 신규 배분으로 칠한다(그 전에는 인구).
"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type CSSProperties } from "react";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiGet } from "@/lib/api";
import { useAllocationStore, type DistrictAllocation } from "@/stores/allocation-store";

// 백엔드 페이로드 형식 (GET /seoul/districts, backend/seoul/model/district_model.py 의 SeoulDistrict)
type SeoulDistrict = {
  district: string;
  boundary: [number, number][];
  crime_occurrence_count: number;
  crime_occurrence_level: number;
  crime_per_10k: number;
  crime_per_10k_level: number;
  crime_arrest_count: number;
  crime_arrest_level: number;
  cctv_count: number;
  cctv_level: number;
  population_count: number;
  population_level: number;
};

const INDICATORS = [
  { key: "crime_occurrence_count", level: "crime_occurrence_level", label: "범죄 건수 (2021)", short: "범죄 건수 (2021)", unit: "건" },
  { key: "crime_per_10k", level: "crime_per_10k_level", label: "인구 1만 명당 범죄 (2021 범죄 ÷ 2025 인구)", short: "인구 1만 명당 범죄", unit: "" },
  { key: "crime_arrest_count", level: "crime_arrest_level", label: "검거 건수 (2021)", short: "검거 건수 (2021)", unit: "건" },
  { key: "cctv_count", level: "cctv_level", label: "CCTV 수 (2025)", short: "CCTV 수 (2025)", unit: "대" },
  { key: "population_count", level: "population_level", label: "인구 (2025)", short: "인구 (2025)", unit: "명" },
] as const;

// 지도 색 기준: 시뮬레이션 설정에서 전송했으면 신규 배분, 아니면 인구
const ALLOCATION_LABEL = "신규 배분 (전송 결과)";
const POPULATION_LABEL = "인구 (2025)";

// 5분위 1(낮음) ~ 5(높음)
const LEVEL_COLORS = ["#fee5d9", "#fcae91", "#fb6a4a", "#de2d26", "#a50f15"];
const ALLOCATION_BAR_COLOR = "#de2d26";
const INDICATOR_BAR_COLOR = "#475569";

// 표시용: 막대 길이 = 25개 구 중 최댓값 대비 비율(%)
function ratioToMax(value: number, max: number) {
  return max > 0 ? (value / max) * 100 : 0;
}

function formatValue(value: number) {
  return value.toLocaleString("ko-KR", { maximumFractionDigits: 1 });
}

// 선택한 구의 지표 카드: 신규 배분(전송했을 때)과 5개 지표를 최댓값 대비 막대로 보여 준다.
function DistrictCard({
  selected,
  districts,
  allocation,
  maxAllocated,
}: {
  selected: SeoulDistrict;
  districts: SeoulDistrict[];
  allocation: DistrictAllocation | undefined;
  maxAllocated: number;
}) {
  return (
    <>
      <p className="text-base font-bold">{selected.district}</p>
      <dl className="mt-3 grid gap-3">
        {/* 신규 배분은 항상 맨 위에 둔다. 전송 전에는 빈 막대와 안내만 보인다. */}
        <div className="border-b border-border pb-3">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="font-semibold text-red-700 dark:text-red-400">신규 배분</dt>
            <dd className="shrink-0 font-bold tabular-nums">
              {allocation ? `${formatValue(allocation.allocated_count)}대` : "전송 전"}
            </dd>
          </div>
          <Progress
            value={allocation ? ratioToMax(allocation.allocated_count, maxAllocated) : 0}
            aria-label={allocation ? `신규 배분 ${allocation.allocated_count}대` : "신규 배분 전송 전"}
            className="mt-1.5 h-2 [&>[data-slot=progress-indicator]]:bg-(--bar-color)"
            style={{ "--bar-color": ALLOCATION_BAR_COLOR } as CSSProperties}
          />
          {allocation ? (
            <p className="mt-1 text-xs text-foreground/60">
              예상 검거율 {allocation.crime_arrest_rate.toFixed(2)}% → {allocation.expected_arrest_rate.toFixed(2)}%
            </p>
          ) : (
            <p className="mt-1 text-xs text-foreground/60">시뮬레이션 설정에서 전송하면 배분 대수가 표시됩니다.</p>
          )}
        </div>
        {INDICATORS.map((item) => {
          const value = selected[item.key];
          const max = Math.max(...districts.map((district) => district[item.key]));
          return (
            <div key={item.key}>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-foreground/75">{item.short}</dt>
                <dd className="shrink-0 font-semibold tabular-nums">
                  {formatValue(value)}
                  {item.unit}
                </dd>
              </div>
              <Progress
                value={ratioToMax(value, max)}
                aria-label={`${item.short} 최댓값 대비 막대`}
                className="mt-1.5 h-2 [&>[data-slot=progress-indicator]]:bg-(--bar-color)"
                style={{ "--bar-color": INDICATOR_BAR_COLOR } as CSSProperties}
              />
            </div>
          );
        })}
      </dl>
      <p className="mt-3 text-xs text-foreground/60">막대 길이는 25개 구 중 최댓값 대비 비율입니다.</p>
    </>
  );
}

// leaflet 은 불러오는 순간 window 를 읽으므로 브라우저에서만 불러온다.
const SeoulLeafletMap = dynamic(() => import("@/components/seoul-leaflet-map"), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-foreground/75">지도를 그리는 중입니다.</p>,
});

export function SeoulMap() {
  const [districts, setDistricts] = useState<SeoulDistrict[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [hoverName, setHoverName] = useState<string | null>(null);
  // 클릭한 구는 고정한다. 고정된 동안에는 마우스를 움직여도 상세 카드가 바뀌지 않는다.
  const [pinnedName, setPinnedName] = useState<string | null>(null);
  const selectedName = pinnedName ?? hoverName;
  // 시뮬레이션 설정에서 전송해 백엔드가 돌려준 배분 결과 (없으면 null)
  const allocationResult = useAllocationStore((state) => state.result);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const response = await apiGet("/seoul/districts");
        if (!response.ok) throw new Error("요청 실패");
        const payload: SeoulDistrict[] = await response.json();
        if (!ignore) setDistricts(payload);
      } catch {
        if (!ignore) setFailed(true);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  if (failed) {
    return (
      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        백엔드에서 지도 데이터를 받지 못했습니다. 잠시 뒤 새로고침해 주세요.
      </p>
    );
  }
  if (!districts) return <p className="text-sm text-foreground/75">지도를 불러오는 중입니다.</p>;

  // 지도 색: 전송해서 배분 결과가 있으면 신규 배분, 없으면 인구(2025) 5분위로 칠한다.
  const activeLabel = allocationResult ? ALLOCATION_LABEL : POPULATION_LABEL;
  const levels: Record<string, number> = allocationResult
    ? Object.fromEntries(allocationResult.allocations.map((item) => [item.district, item.allocated_level]))
    : Object.fromEntries(districts.map((item) => [item.district, item.population_level]));
  const selected = districts.find((item) => item.district === selectedName);
  const selectedAllocation = allocationResult?.allocations.find((item) => item.district === selectedName);
  const allocationByDistrict: Record<string, number> = Object.fromEntries(
    (allocationResult?.allocations ?? []).map((item) => [item.district, item.allocated_count]),
  );
  const maxAllocated = allocationResult ? Math.max(...allocationResult.allocations.map((item) => item.allocated_count)) : 0;

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[1fr_17rem]">
        <div>
          <div
            role="group"
            aria-label={`서울 구별 ${activeLabel} 지도`}
            className="relative z-0 overflow-hidden rounded-2xl bg-muted"
          >
            <SeoulLeafletMap
              districts={districts}
              levels={levels}
              levelColors={LEVEL_COLORS}
              showNames
              selectedName={selectedName}
              onHover={setHoverName}
              onPin={(district) => setPinnedName((prev) => (prev === district ? null : district))}
            />
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-foreground/75">
            <span className="mr-1 font-semibold text-foreground">{activeLabel}</span>
            낮음
            {LEVEL_COLORS.map((color) => (
              <span key={color} className="h-3 w-6" style={{ backgroundColor: color }} />
            ))}
            높음 <span className="text-foreground/60">(5단계)</span>
          </p>
        </div>

        <div className="flex flex-col gap-5 text-sm">
          <div aria-live="polite" className="rounded-xl border border-border p-4">
            {selected ? (
              <>
                <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                  {pinnedName ? (
                    <>
                      <span className="rounded-full bg-foreground/10 px-2 py-0.5 font-semibold">고정됨</span>
                      <button
                        type="button"
                        onClick={() => setPinnedName(null)}
                        className="underline underline-offset-2 hover:text-foreground/70"
                      >
                        고정 해제
                      </button>
                    </>
                  ) : (
                    <span className="text-foreground/70">구를 누르면 이 카드가 고정됩니다.</span>
                  )}
                </div>
                <DistrictCard
                  selected={selected}
                  districts={districts}
                  allocation={selectedAllocation}
                  maxAllocated={maxAllocated}
                />
              </>
            ) : (
              <p className="text-foreground/75">구를 가리키면 값이 보이고, 누르면 고정됩니다.</p>
            )}
          </div>
        </div>
      </div>

      <details className="mt-5 text-sm">
        <summary className="cursor-pointer font-semibold">25개 구 값을 표로 보기</summary>
        <Table className="mt-3">
          <TableHeader>
            <TableRow>
              <TableHead>구</TableHead>
              <TableHead>{ALLOCATION_LABEL}</TableHead>
              {INDICATORS.map((item) => (
                <TableHead key={item.key}>{item.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {districts.map((item) => (
              <TableRow key={item.district}>
                <TableCell>{item.district}</TableCell>
                <TableCell className="tabular-nums">
                  {allocationByDistrict[item.district] !== undefined
                    ? `+${allocationByDistrict[item.district].toLocaleString("ko-KR")}대`
                    : "—"}
                </TableCell>
                {INDICATORS.map((column) => (
                  <TableCell key={column.key} className="tabular-nums">
                    {item[column.key].toLocaleString("ko-KR")}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </details>
      <p className="mt-4 text-xs text-foreground/70">
        같은 색은 순위가 비슷한 5개 구입니다. 범죄는 살인·강도·강간강제추행·절도·폭력의 합계입니다. 구 경계: 통계청(KOSTAT) 2013년,{" "}
        <a
          href="https://github.com/southkorea/southkorea-maps"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          southkorea-maps
        </a>
      </p>
    </>
  );
}
