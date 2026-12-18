// 범죄 분석 그래프: 백엔드(GET /seoul/charts)가 돌려준 그래프 목록 중 한 탭(group)의 것만 버튼으로 골라 본다.
// 그림은 백엔드가 seaborn 으로 그린 PNG(GET /seoul/charts/{chart_id}.png)다.
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiGet, apiUrl } from "@/lib/api";

// 백엔드 페이로드 형식 (backend/seoul/model/analysis_model.py 의 SeoulChart)
type ChartGroup = "crime_correlation" | "type_heatmap";
type SeoulChart = {
  chart_id: string;
  group: ChartGroup;
  label: string;
  description: string;
  image_path: string;
  width: number;
  height: number;
};

export function CrimeCharts({ group }: { group: ChartGroup }) {
  const [charts, setCharts] = useState<SeoulChart[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const response = await apiGet("/seoul/charts");
        if (!response.ok) throw new Error("요청 실패");
        const payload: SeoulChart[] = await response.json();
        if (!ignore) setCharts(payload.filter((chart) => chart.group === group));
      } catch {
        if (!ignore) setFailed(true);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [group]);

  if (failed) {
    return (
      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        백엔드에서 그래프를 받지 못했습니다. 잠시 뒤 새로고침해 주세요.
      </p>
    );
  }
  if (!charts) return <p className="text-sm text-foreground/75">그래프를 불러오는 중입니다.</p>;
  if (charts.length === 0) return <p className="text-sm text-foreground/75">표시할 그래프가 없습니다.</p>;

  const selected = charts.find((chart) => chart.chart_id === selectedId) ?? charts[0];
  const imageUrl = apiUrl(selected.image_path);

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="그래프 선택">
        {charts.map((chart) => {
          const active = chart.chart_id === selected.chart_id;
          return (
            <Button
              key={chart.chart_id}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              aria-pressed={active}
              onClick={() => setSelectedId(chart.chart_id)}
              className={active ? "bg-emerald-800 text-white hover:bg-emerald-900" : undefined}
            >
              {chart.label}
            </Button>
          );
        })}
      </div>

      <div className="mt-3 rounded-2xl border border-border p-4">
        <p className="text-sm text-foreground/80">{selected.description}</p>
        <a
          href={imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${selected.label} 그래프를 새 탭에서 크게 보기`}
          className="mx-auto mt-3 block max-w-2xl rounded-xl bg-white p-2"
        >
          <Image
            src={imageUrl}
            alt={`${selected.label} 그래프. ${selected.description}`}
            width={selected.width}
            height={selected.height}
            unoptimized
            className="h-auto w-full"
          />
        </a>
        <p className="mt-2 text-center text-xs text-foreground/60">그래프를 선택하면 새 탭에서 확대할 수 있습니다.</p>
      </div>
    </>
  );
}
