// 서울 CCTV 04 데이터 진단 및 전처리: 2021년 기준으로 세 자료를 자치구당 한 행으로 맞추는 과정. 수치는 backend/seoul/data 의 원본 파일 기준이다.

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SUMMARY = [
  { label: "공통 기준연도", value: "2021년" },
  { label: "병합 결과", value: "25개 구" },
  { label: "누락된 구", value: "0개" },
  { label: "중복된 구", value: "0개" },
];

const SOURCES = [
  { name: "범죄", rows: "125행", column: "시군구", method: "자치구별 5개 범죄 유형을 열로 펼치고 발생·검거 건수를 구분합니다." },
  { name: "CCTV", rows: "25행", column: "구분", method: "'계'와 하단 주석을 제외하고 2021년 누적 설치 대수만 남깁니다." },
  { name: "인구", rows: "26행", column: "구명", method: "서울시 합계 '계'를 빼고 자치구별 인구수 25개를 남깁니다." },
];

const SONGPA = [
  { label: "발생", value: "4,714건" },
  { label: "검거", value: "3,266건" },
  { label: "CCTV", value: "2,520대" },
  { label: "인구", value: "663,965명" },
];

const INDICATORS = [
  { title: "CCTV 밀도", formula: "설치 대수 ÷ 인구 × 1,000", example: "송파구 · 인구 1천 명당 3.80대" },
  { title: "범죄 발생률", formula: "발생 건수 ÷ 인구 × 10,000", example: "송파구 · 인구 1만 명당 71.00건" },
  { title: "전체 검거율", formula: "검거 건수 합 ÷ 발생 건수 합 × 100", example: "송파구 · 3,266 ÷ 4,714 × 100 ≈ 69.28%" },
  { title: "유형별 발생 지수", formula: "발생 건수 ÷ 해당 유형의 25개 구 최댓값", example: "송파구 · 강도 7건 ÷ 25건 = 0.28" },
];

export function CctvPreprocessing() {
  return (
    <>
      <h2 id="section-4" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">
        04 데이터 진단 및 전처리
      </h2>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {SUMMARY.map((item) => (
          <div key={item.label} className="rounded-xl border border-border p-4">
            <dt className="text-xs text-foreground/70">{item.label}</dt>
            <dd className="mt-1 text-lg font-bold">{item.value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mb-2 mt-8 font-semibold">1. 자료마다 한 행이 뜻하는 범위 맞추기</h3>
      <p className="mb-4 text-sm text-foreground/75">
        02의 세 파일에서 공통으로 제공하는 가장 최근 연도인 2021년을 선택합니다. 범죄 자료를 그대로 병합하면 같은 구의
        인구와 CCTV 대수가 다섯 번씩 반복됩니다. 먼저 자치구당 한 행으로 정리하세요.
      </p>
      <div className="rounded-2xl border border-border p-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>자료</TableHead>
              <TableHead>대상</TableHead>
              <TableHead>지역 열</TableHead>
              <TableHead>처리 방법</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SOURCES.map((source) => (
              <TableRow key={source.name}>
                <TableCell>{source.name}</TableCell>
                <TableCell>{source.rows}</TableCell>
                <TableCell>{source.column}</TableCell>
                <TableCell className="whitespace-normal">{source.method}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <h3 className="mb-2 mt-8 font-semibold">2. 병합 전에 결측과 중복 확인하기</h3>
      <p className="text-sm text-foreground/75">
        세 자료의 지역 열을 district로 통일하고 양끝 공백을 지웁니다. 숫자에 쉼표가 있으면 제거한 뒤 숫자형으로
        변환합니다. 빈칸은 0건과 구분하고, 같은 구와 범죄 유형이 두 번 나오면 원본을 확인합니다.
      </p>
      <p className="mb-4 mt-2 text-sm text-foreground/75">
        전체 범죄 자료에서 발견한 빈칸 3개는 2017년과 2020년에 있습니다. 2021년에는 25개 구 모두 5개 유형의 발생·검거
        건수가 있어 값을 대체하지 않았습니다.
      </p>
      <div className="rounded-2xl border border-border p-4 sm:p-5">
        <p className="font-semibold">병합 예시 · 송파구</p>
        <p className="mt-1 text-xs text-foreground/70">
          강간·강제추행 247건 · 강도 7건 · 살인 3건 · 절도 2,024건 · 폭력 2,433건
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 md:grid-cols-4">
          {SONGPA.map((item) => (
            <div key={item.label}>
              <dt className="text-xs text-foreground/70">{item.label}</dt>
              <dd className="mt-1 font-bold tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <h3 className="mb-4 mt-8 font-semibold">3. 05에서 비교할 지표 만들기</h3>
      <ul className="grid gap-3 md:grid-cols-2">
        {INDICATORS.map((item) => (
          <li key={item.title} className="rounded-xl border border-border p-4 text-sm">
            <p className="font-semibold">{item.title}</p>
            <p className="mt-1">{item.formula}</p>
            <p className="mt-1 text-xs text-foreground/70">{item.example}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-foreground/75">
        발생 지수는 범죄 유형별 규모 차이를 줄이기 위한 값입니다. 인구를 반영한 발생률과 구분하세요. 검거율은 발생
        건수가 0이면 계산하지 않고, 100%를 넘더라도 원래 값을 보존합니다.
      </p>
    </>
  );
}
