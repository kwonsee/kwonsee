// 서울 CCTV 03 Geocoding API 실습 (선택): 경찰서 이름만 있는 자료를 자치구로 바꾸는 흐름을 설명한다. 외부 API는 호출하지 않는다.

import { ArrowDown } from "lucide-react";
import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const DATA_FIELDS = [
  ["경찰서 명칭", "서울종로경찰서"],
  ["주소", "API 조회 결과"],
  ["위도", "API 조회 결과"],
  ["경도", "API 조회 결과"],
  ["자치구", "종로구"],
];

const TECHNOLOGIES = [
  ["Google Places API", "경찰서 이름으로 주소와 위치 검색"],
  ["Google Geocoding API", "주소를 위도·경도로 변환"],
  ["Pandas", "경찰서별 자료를 자치구별로 집계"],
  ["Folium", "분석 결과를 지도에 시각화"],
];

// highlight: 경찰서별 자료에서만 추가되는 단계
const FLOW = [
  { step: "Extract", description: "범죄·CCTV·인구 자료 수집", highlight: false },
  { step: "Preprocessing", description: "원본 데이터 전처리", highlight: false },
  { step: "Geocoding", description: "Google Maps API로 경찰서 위치 조회", highlight: true },
  { step: "Aggregation", description: "경찰서별 데이터를 자치구별로 집계", highlight: true },
  { step: "Integration", description: "자치구명으로 세 자료 병합", highlight: false },
  { step: "Analysis", description: "통계 및 상관관계 분석", highlight: false },
  { step: "Optimization", description: "2027년 CCTV 최적 배분", highlight: false },
  { step: "Visualization", description: "Folium 지도와 분석 결과 출력", highlight: false },
];

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
      {children}
    </a>
  );
}

function TwoColumnTable({ headers, rows }: { headers: [string, string]; rows: string[][] }) {
  return (
    <div className="rounded-2xl border border-border p-2">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{headers[0]}</TableHead>
            <TableHead>{headers[1]}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([name, value]) => (
            <TableRow key={name}>
              <TableCell>{name}</TableCell>
              <TableCell className="whitespace-normal">{value}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function CctvGeocoding() {
  return (
    <>
      <h2 id="section-3" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">
        03 Geocoding API 실습 (선택)
      </h2>
      <p className="text-sm text-foreground/75">
        PinkWink 실습처럼 경찰서별 범죄 자료에 경찰서 이름만 있다면 먼저 주소를 찾고 자치구를 확인합니다. 주소를 위도와
        경도로 바꾸는 과정을 <strong className="text-foreground">지오코딩(Geocoding)</strong>이라고 합니다. 이번 자료에는
        이미 자치구가 있으므로 위치 조회를 건너뛰고 04에서 전처리를 진행해도 됩니다.
      </p>

      <h3 className="mb-2 mt-8 font-semibold">1. Google Maps API의 역할</h3>
      <p className="mb-4 text-sm text-foreground/75">
        이름만 알 때는{" "}
        <ExternalLink href="https://developers.google.com/maps/documentation/places/web-service/text-search">
          Places API의 Text Search
        </ExternalLink>
        로 주소와 좌표를 찾습니다. 주소가 있고 좌표가 필요할 때는{" "}
        <ExternalLink href="https://developers.google.com/maps/documentation/geocoding/overview">Geocoding API</ExternalLink>
        를 사용합니다. 검색 결과에 좌표가 있으면 다시 변환할 필요가 없습니다.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <TwoColumnTable headers={["데이터", "예시"]} rows={DATA_FIELDS} />
        <TwoColumnTable headers={["기술", "역할"]} rows={TECHNOLOGIES} />
      </div>

      <h3 className="mb-4 mt-8 font-semibold">2. 경찰서별 자료의 분석 흐름</h3>
      <ol className="rounded-2xl border border-border p-3 text-sm sm:p-4">
        {FLOW.map((item, index) => (
          <li key={item.step}>
            {index > 0 && (
              <div aria-hidden="true" className="grid grid-cols-[8rem_1fr] gap-3 px-3 sm:grid-cols-[1fr_1fr]">
                <span />
                <ArrowDown className="ml-8 size-3.5 text-foreground/40" />
              </div>
            )}
            <div
              className={`grid grid-cols-[8rem_1fr] gap-3 rounded-lg px-3 py-2 sm:grid-cols-[1fr_1fr] ${
                item.highlight ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200" : ""
              }`}
            >
              <span className="font-semibold">{item.step}</span>
              <span>{item.description}</span>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mb-3 mt-8 font-semibold">3. 실습 전 확인할 사항</h3>
      <div className="space-y-3 rounded-2xl border border-border p-4 text-sm text-foreground/75 sm:p-5">
        <p>
          <strong className="text-foreground">집계 기준</strong> · 서울시 5대 범죄 통계는 경찰관서 주소지 기준으로
          자치구를 분류합니다. 경찰서 좌표를 실제 사건 발생 위치로 해석하지 마세요. 외부 API를 연결하는 방법은 06의
          Adapter 설계에서 살펴봅니다.
        </p>
        <p>
          <strong className="text-foreground">학생 결제 금지</strong> · 이 위젯은 API를 호출하지 않습니다. 학생은 결제
          수단을 등록하지 않고 예시로 학습합니다.
        </p>
        <p>
          실제 연동에는 결제 설정이 필요합니다. Google 표준 종량제의 월 무료 한도는 Geocoding 10,000건, Text Search Pro
          5,000건입니다. 요청 횟수에 따라 요금 등급이 달라지고 한도 초과 시 비용이 발생하므로 강사는 실습 전에{" "}
          <ExternalLink href="https://developers.google.com/maps/billing-and-pricing/pricing">공식 요금표</ExternalLink>와
          남은 사용량을 확인하세요.
        </p>
      </div>
    </>
  );
}
