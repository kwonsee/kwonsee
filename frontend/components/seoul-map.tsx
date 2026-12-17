// 서울 구별 지도: 백엔드(GET /seoul/districts)가 돌려준 지표와 5분위를 붉은색 5단계로 칠한다.
"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiGet } from "@/lib/api";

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
  { key: "crime_occurrence_count", level: "crime_occurrence_level", label: "범죄 건수 (2021)", unit: "건" },
  { key: "crime_per_10k", level: "crime_per_10k_level", label: "인구 1만 명당 범죄 (2021 범죄 ÷ 2025 인구)", unit: "건" },
  { key: "crime_arrest_count", level: "crime_arrest_level", label: "검거 건수 (2021)", unit: "건" },
  { key: "cctv_count", level: "cctv_level", label: "CCTV 수 (2025)", unit: "대" },
  { key: "population_count", level: "population_level", label: "인구 (2025)", unit: "명" },
] as const;

// 5분위 1(낮음) ~ 5(높음)
const LEVEL_COLORS = ["#fee5d9", "#fcae91", "#fb6a4a", "#de2d26", "#a50f15"];

// 경도·위도를 화면 좌표로 바꾼다. 위도 37.5도에서는 경도 1도가 위도 1도보다 짧다.
const WIDTH = 1000;
const HEIGHT = 810;
const WEST = 126.76;
const NORTH = 37.697;
const SCALE = 2880;
const LONGITUDE_RATIO = Math.cos((37.55 * Math.PI) / 180);

function toPoint([longitude, latitude]: [number, number]): [number, number] {
  return [(longitude - WEST) * LONGITUDE_RATIO * SCALE, (NORTH - latitude) * SCALE];
}

// 구 이름을 놓을 무게중심
function centerOf(points: [number, number][]): [number, number] {
  let area = 0;
  let x = 0;
  let y = 0;
  points.forEach(([x0, y0], index) => {
    const [x1, y1] = points[(index + 1) % points.length];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    x += (x0 + x1) * cross;
    y += (y0 + y1) * cross;
  });
  return [x / (3 * area), y / (3 * area)];
}

export function SeoulMap() {
  const [districts, setDistricts] = useState<SeoulDistrict[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [indicatorKey, setIndicatorKey] = useState<(typeof INDICATORS)[number]["key"]>("population_count");
  const [showNames, setShowNames] = useState(true);
  const [selectedName, setSelectedName] = useState<string | null>(null);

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

  const indicator = INDICATORS.find((item) => item.key === indicatorKey) ?? INDICATORS[0];
  const shapes = districts.map((item) => {
    const points = item.boundary.map(toPoint);
    return { item, points: points.map((point) => point.join(",")).join(" "), center: centerOf(points) };
  });
  const selected = shapes.find((shape) => shape.item.district === selectedName);

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[1fr_17rem]">
        <div className="rounded-2xl bg-muted p-2 sm:p-4">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label={`서울 구별 ${indicator.label} 지도`} className="w-full">
            {shapes.map(({ item, points }) => (
              <polygon
                key={item.district}
                points={points}
                tabIndex={0}
                role="img"
                aria-label={`${item.district} ${item[indicator.key].toLocaleString("ko-KR")}${indicator.unit}`}
                fill={LEVEL_COLORS[item[indicator.level] - 1]}
                stroke="#fff"
                strokeWidth={3}
                strokeLinejoin="round"
                onMouseEnter={() => setSelectedName(item.district)}
                onFocus={() => setSelectedName(item.district)}
                onClick={() => setSelectedName(item.district)}
                className="cursor-pointer outline-none"
              />
            ))}
            {selected && (
              <polygon points={selected.points} fill="none" stroke="#111" strokeWidth={5} strokeLinejoin="round" pointerEvents="none" />
            )}
            {showNames &&
              shapes.map(({ item, center }) => (
                <text
                  key={item.district}
                  x={center[0]}
                  y={center[1]}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#111"
                  stroke="#fff"
                  strokeWidth={6}
                  strokeLinejoin="round"
                  paintOrder="stroke"
                  pointerEvents="none"
                  aria-hidden="true"
                  className="text-[28px] font-bold sm:text-[21px]"
                >
                  {item.district}
                </text>
              ))}
          </svg>
        </div>

        <div className="flex flex-col gap-5 text-sm">
          <fieldset>
            <legend className="mb-2 font-semibold">지표 선택</legend>
            {INDICATORS.map((item) => (
              <label key={item.key} className="flex cursor-pointer items-start gap-2 py-1">
                <input
                  type="radio"
                  name="seoul-indicator"
                  checked={indicatorKey === item.key}
                  onChange={() => setIndicatorKey(item.key)}
                  className="mt-0.5 size-4 shrink-0 accent-red-600"
                />
                {item.label}
              </label>
            ))}
            <label className="mt-2 flex cursor-pointer items-center gap-2 border-t border-border pt-3">
              <input
                type="checkbox"
                checked={showNames}
                onChange={(event) => setShowNames(event.target.checked)}
                className="size-4 accent-red-600"
              />
              구 이름
            </label>
          </fieldset>

          <div>
            <p className="font-semibold">선택한 지표 (5분위)</p>
            <p className="mt-2 flex items-center gap-1.5">
              낮음
              {LEVEL_COLORS.map((color) => (
                <span key={color} className="h-3 w-6" style={{ backgroundColor: color }} />
              ))}
              높음
            </p>
          </div>

          <div aria-live="polite" className="rounded-xl border border-border p-4">
            {selected ? (
              <>
                <p className="text-base font-bold">{selected.item.district}</p>
                <dl className="mt-2 grid gap-1.5">
                  {INDICATORS.map((item) => (
                    <div key={item.key} className="flex items-baseline justify-between gap-3">
                      <dt className="text-foreground/75">{item.label}</dt>
                      <dd className="shrink-0 font-semibold tabular-nums">
                        {selected.item[item.key].toLocaleString("ko-KR")}
                        {item.unit}
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <p className="text-foreground/75">구를 가리키거나 누르면 모든 값이 보입니다.</p>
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
              {INDICATORS.map((item) => (
                <TableHead key={item.key}>{item.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {districts.map((item) => (
              <TableRow key={item.district}>
                <TableCell>{item.district}</TableCell>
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
