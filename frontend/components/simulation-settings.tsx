// 시뮬레이션 설정: 배분 연도 입력칸과 막대로 배분 조건을 바꿔 백엔드(POST /seoul/allocation)로 보내고,
// 백엔드가 계산한 예상 검거율 극대화 구별 배분을 표로 보여 준다. 같은 결과를 자치구 지도의 신규 배분 지표로도 칠한다.
"use client";

import { RotateCcw, Send, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiUrl } from "@/lib/api";
import { useAllocationStore, type AllocationResult, type StrategyName } from "@/stores/allocation-store";

// 백엔드 계약 (backend/seoul/model/allocation_request.py 의 AllocationConditionRequest). 응답 형식은 stores/allocation-store.ts
type AllocationConditionRequest = {
  year: number;
  total_cctv: number;
  minimum_per_district: number;
  maximum_per_district: number;
  strategy: StrategyName;
};

const STRATEGIES: { value: StrategyName; label: string }[] = [
  { value: "equal", label: "균등 배분" },
  { value: "proportional", label: "비례 배분" },
  { value: "weighted", label: "가중치 배분" },
  { value: "greedy", label: "탐욕 알고리즘" },
  { value: "integer_programming", label: "정수계획법" },
];

type NumberField = Exclude<keyof AllocationConditionRequest, "strategy">;

// 배분 연도는 맨 앞의 입력칸, 나머지는 막대(슬라이더)와 그 아래 숫자 입력칸. min·max·step 은 막대 범위다.
const SLIDER_FIELDS: { key: NumberField; label: string; min: number; max: number; step: number }[] = [
  { key: "total_cctv", label: "신규 설치 목표(대)", min: 0, max: 3000, step: 10 },
  { key: "minimum_per_district", label: "자치구별 최소(대)", min: 0, max: 150, step: 1 },
  { key: "maximum_per_district", label: "자치구별 최대(대)", min: 0, max: 300, step: 1 },
];

// 입력 예시 값
const DEFAULT_VALUES: Record<NumberField, string> = {
  year: "2027",
  total_cctv: "1000",
  minimum_per_district: "10",
  maximum_per_district: "150",
};
const DEFAULT_STRATEGY: StrategyName = "integer_programming";

function strategyLabel(value: StrategyName) {
  return STRATEGIES.find((item) => item.value === value)?.label ?? value;
}

// 표시용: 검거율 차이를 +0.33%p 꼴로
function formatPoint(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%p`;
}

export function SimulationSettings() {
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [strategy, setStrategy] = useState<StrategyName>(DEFAULT_STRATEGY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 배분 결과는 자치구 지도도 읽으므로 전역 스토어에 둔다.
  const result = useAllocationStore((state) => state.result);
  const setResult = useAllocationStore((state) => state.setResult);

  function clearStatus() {
    setError(null);
    setResult(null);
  }

  function changeValue(key: NumberField, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    clearStatus();
  }

  function reset() {
    setValues(DEFAULT_VALUES);
    setStrategy(DEFAULT_STRATEGY);
    clearStatus();
  }

  async function submit() {
    const body: AllocationConditionRequest = {
      year: Number(values.year),
      total_cctv: Number(values.total_cctv),
      minimum_per_district: Number(values.minimum_per_district),
      maximum_per_district: Number(values.maximum_per_district),
      strategy,
    };
    setSending(true);
    clearStatus();
    try {
      const response = await fetch(apiUrl("/seoul/allocation"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        // 422: 백엔드 검증 메시지(첫 번째)를 보여 준다.
        const detail = (payload as { detail?: { msg?: string }[] } | null)?.detail;
        const message = Array.isArray(detail) ? detail[0]?.msg?.replace(/^Value error, /, "") : undefined;
        setError(message ?? "백엔드가 조건을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
        return;
      }
      const allocation = payload as AllocationResult | null;
      if (!allocation || !Array.isArray(allocation.allocations) || allocation.allocations.length === 0) {
        setError("백엔드가 배분 결과를 돌려주지 않았습니다. 잠시 뒤 다시 시도해 주세요.");
        return;
      }
      setResult(allocation);
    } catch {
      setError("백엔드에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="simulation-settings-title" className="mb-5 rounded-2xl border border-border p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 id="simulation-settings-title" className="flex items-center gap-2 font-semibold">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            시뮬레이션 설정
          </h3>
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground/80">입력 예시</span>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={reset} disabled={sending}>
            <RotateCcw />
            초기화
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={sending}
            className="bg-emerald-800 text-white hover:bg-emerald-900"
          >
            <Send />
            {sending ? "전송 중…" : "전송"}
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-[6rem_1fr_1fr_1fr_11rem]">
        <div className="grid content-start gap-2">
          <Label htmlFor="simulation-year">배분 연도</Label>
          <Input
            id="simulation-year"
            type="number"
            inputMode="numeric"
            value={values.year}
            onChange={(event) => changeValue("year", event.target.value)}
            className="h-9"
          />
        </div>
        {SLIDER_FIELDS.map((field) => (
          <div key={field.key} className="grid gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor={`simulation-${field.key}`}>{field.label}</Label>
              <span className="text-sm font-semibold tabular-nums">
                {Number(values[field.key]).toLocaleString("ko-KR")}
              </span>
            </div>
            <input
              id={`simulation-${field.key}`}
              type="range"
              min={field.min}
              max={field.max}
              step={field.step}
              value={values[field.key]}
              onChange={(event) => changeValue(field.key, event.target.value)}
              className="w-full cursor-pointer accent-emerald-700"
            />
            <div className="flex items-center justify-between gap-2">
              <Input
                type="number"
                inputMode="numeric"
                aria-label={`${field.label} 직접 입력`}
                min={field.min}
                max={field.max}
                step={field.step}
                value={values[field.key]}
                onChange={(event) => changeValue(field.key, event.target.value)}
                className="h-8 w-24 tabular-nums"
              />
              <span className="text-[11px] text-foreground/60">
                {field.min.toLocaleString("ko-KR")}~{field.max.toLocaleString("ko-KR")}
              </span>
            </div>
          </div>
        ))}
        <div className="col-span-2 grid content-start gap-2 sm:col-span-1">
          <Label htmlFor="simulation-strategy">배분 전략</Label>
          <Select
            value={strategy}
            onValueChange={(value) => {
              setStrategy(value as StrategyName);
              clearStatus();
            }}
          >
            <SelectTrigger id="simulation-strategy" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STRATEGIES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="mt-4 border-t border-border pt-3 text-xs text-foreground/70">
        서울 25개 구 · 전송하면 예상 검거율이 가장 높아지도록 구별 신규 CCTV를 배분해 아래 표와 지도에 표시합니다.
        검거율은 인구 1천 명당 CCTV에 따라 로그 꼴로 증가한다고 가정한 실습용 추정치입니다.
      </p>

      <div aria-live="polite">
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        {result && (
          <div className="mt-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <p className="font-semibold">
                {result.year}년 · {strategyLabel(result.strategy)} · {result.total_cctv.toLocaleString("ko-KR")}대 (구별{" "}
                {result.minimum_per_district}~{result.maximum_per_district}대)
              </p>
              <p className="text-foreground/80">
                서울 예상 검거율 {result.seoul_arrest_rate.toFixed(2)}% →{" "}
                <strong className="text-foreground">{result.expected_seoul_arrest_rate.toFixed(2)}%</strong>{" "}
                <span className="text-xs text-foreground/60">
                  ({formatPoint(result.expected_seoul_arrest_rate - result.seoul_arrest_rate)})
                </span>
              </p>
            </div>
            <div className="mt-2 max-h-72 overflow-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <caption className="sr-only">구별 신규 CCTV 배분 결과</caption>
                <thead className="sticky top-0 bg-muted text-left text-xs">
                  <tr>
                    <th scope="col" className="px-3 py-2">순위</th>
                    <th scope="col" className="px-3 py-2">자치구</th>
                    <th scope="col" className="px-3 py-2">현재 CCTV</th>
                    <th scope="col" className="px-3 py-2">신규 배분</th>
                    <th scope="col" className="px-3 py-2">예상 검거율</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {result.allocations.map((row, index) => (
                    <tr key={row.district} className="border-t border-border">
                      <td className="px-3 py-1.5 text-foreground/70">{index + 1}</td>
                      <th scope="row" className="px-3 py-1.5 text-left font-medium">{row.district}</th>
                      <td className="px-3 py-1.5">{row.cctv_count.toLocaleString("ko-KR")}대</td>
                      <td className="px-3 py-1.5 font-semibold">+{row.allocated_count.toLocaleString("ko-KR")}대</td>
                      <td className="px-3 py-1.5">
                        {row.crime_arrest_rate.toFixed(2)}% → {row.expected_arrest_rate.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
