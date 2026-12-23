// 보고 에이전트: 백엔드(GET /admin/report)가 모아 준 전일 삼성전자 주가와 서울 날씨를 보여 준다.
"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { PixelCharacter, SPRITE_HEIGHT, SPRITE_WIDTH } from "@/components/pixel-character";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/api";
import { useSessionStore } from "@/stores/session-store";

// 백엔드 페이로드 형식 (backend/spokes/admin/report/domain/report_model.py 의 DailyReport)
type ReportStatus = "reported" | "no_report" | "unavailable";
type StockReport = {
  status: ReportStatus;
  message: string | null;
  trade_date: string | null;
  close_price: number | null;
  change_price: number | null;
  change_rate: number | null;
  open_price: number | null;
  high_price: number | null;
  low_price: number | null;
  volume: number | null;
};
type DailyWeather = {
  date: string;
  description: string;
  max_temperature: number;
  min_temperature: number;
  precipitation: number;
};
type WeatherReport = { status: ReportStatus; message: string | null; yesterday: DailyWeather | null; today: DailyWeather | null };
type DailyReportData = { report_date: string; stock: StockReport; weather: WeatherReport };
type ReportResult = { report: DailyReportData; error: null } | { report: null; error: string };

async function loadReport(accessToken: string): Promise<ReportResult> {
  try {
    const response = await fetch(apiUrl("/admin/report"), { headers: { Authorization: `Bearer ${accessToken}` } });
    const payload: unknown = await response.json().catch(() => null);
    if (response.ok && payload) return { report: payload as DailyReportData, error: null };
    const detail = (payload as { detail?: unknown } | null)?.detail;
    return { report: null, error: typeof detail === "string" && detail ? detail : "보고를 불러오지 못했습니다." };
  } catch {
    return { report: null, error: "백엔드 서버에 연결할 수 없어 보고를 불러오지 못했습니다." };
  }
}

const formatDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });
const formatNumber = (value: number | null) => (value === null ? "-" : value.toLocaleString("ko-KR"));

const cardClass = "space-y-4 rounded-2xl border border-sky-200/15 bg-neutral-900/70 p-5";

function StockCard({ stock }: { stock: StockReport }) {
  const change = stock.change_price ?? 0;
  // 국내 증시 관례대로 오르면 빨강, 내리면 파랑이다.
  const changeClass = change > 0 ? "text-red-400" : change < 0 ? "text-blue-400" : "text-neutral-300";
  const sign = change > 0 ? "▲" : change < 0 ? "▼" : "";

  return (
    <section aria-labelledby="stock-title" className={cardClass}>
      <h2 id="stock-title" className="font-bold text-sky-300">
        삼성전자 주가 {stock.trade_date && <span className="text-sm font-normal text-neutral-400">{formatDate(stock.trade_date)} 정규장</span>}
      </h2>
      {stock.status === "reported" ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-3xl font-bold">{formatNumber(stock.close_price)}원</span>
            <span className={`font-semibold ${changeClass}`}>
              {sign} {formatNumber(Math.abs(change))}원 ({change > 0 ? "+" : ""}
              {stock.change_rate?.toFixed(2)}%)
            </span>
          </p>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[
              ["시가", `${formatNumber(stock.open_price)}원`],
              ["고가", `${formatNumber(stock.high_price)}원`],
              ["저가", `${formatNumber(stock.low_price)}원`],
              ["거래량", `${formatNumber(stock.volume)}주`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-neutral-950 p-3">
                <dt className="text-xs text-neutral-400">{label}</dt>
                <dd className="mt-1 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="text-neutral-300">{stock.message}</p>
      )}
    </section>
  );
}

function WeatherDay({ label, weather }: { label: string; weather: DailyWeather }) {
  return (
    <div className="rounded-xl bg-neutral-950 p-4">
      <p className="text-xs text-neutral-400">
        {label} · {formatDate(weather.date)}
      </p>
      <p className="mt-1 text-xl font-bold">{weather.description}</p>
      <p className="mt-1 text-sm text-neutral-300">
        최저 {weather.min_temperature}° / 최고 {weather.max_temperature}°
      </p>
      <p className="text-sm text-neutral-300">강수량 {weather.precipitation}mm</p>
    </div>
  );
}

export function DailyReport() {
  const accessToken = useSessionStore((state) => state.session?.accessToken ?? "");
  // null 이면 불러오는 중이다.
  const [result, setResult] = useState<ReportResult | null>(null);

  useEffect(() => {
    let ignore = false;
    void loadReport(accessToken).then((next) => {
      if (!ignore) setResult(next);
    });
    return () => {
      ignore = true;
    };
  }, [accessToken]);

  async function refresh() {
    setResult(null);
    setResult(await loadReport(accessToken));
  }

  const report = result?.report;

  return (
    <main className="flex-1 break-keep bg-neutral-950 px-4 py-8 text-neutral-100 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-sky-300">
          <ArrowLeft className="size-4" aria-hidden="true" />
          라운지로 돌아가기
        </Link>

        <section className="flex flex-wrap items-center gap-5 rounded-2xl border border-sky-200/15 bg-neutral-900/70 p-5">
          <svg viewBox={`0 0 ${SPRITE_WIDTH} ${SPRITE_HEIGHT}`} className="h-[108px] w-24 shrink-0" aria-hidden="true">
            <PixelCharacter character="map" shirt="#3b7dd8" />
          </svg>
          <div className="flex-1">
            <p className="text-xs text-sky-200/70">분석실</p>
            <h1 className="text-2xl font-bold text-sky-300">보고 에이전트</h1>
            <p className="mt-1 text-sm text-neutral-400" aria-live="polite">
              {result === null
                ? "보고를 준비하고 있습니다."
                : report
                  ? `${formatDate(report.report_date)} 보고드립니다.`
                  : "보고를 준비하지 못했습니다."}
            </p>
          </div>
          <Button variant="secondary" onClick={refresh} disabled={result === null}>
            <RefreshCw aria-hidden="true" />
            다시 보고
          </Button>
        </section>

        {result?.error && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {result.error}
          </p>
        )}
        {report && (
          <>
            <StockCard stock={report.stock} />
            <section aria-labelledby="weather-title" className={cardClass}>
              <h2 id="weather-title" className="font-bold text-sky-300">
                서울 날씨
              </h2>
              {report.weather.yesterday && report.weather.today ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <WeatherDay label="전일" weather={report.weather.yesterday} />
                  <WeatherDay label="오늘 예보" weather={report.weather.today} />
                </div>
              ) : (
                <p className="text-neutral-300">{report.weather.message}</p>
              )}
            </section>
            <p className="text-xs text-neutral-500">자료: 다음 금융(주가), Open-Meteo(날씨). 투자 판단용이 아닌 참고 자료입니다.</p>
          </>
        )}
      </div>
    </main>
  );
}
