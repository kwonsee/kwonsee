// 서울 CCTV 02 데이터 탐색: 분석 구조도와 파일별 프로파일링. 수치는 backend/seoul/data 의 원본 파일 기준이다.

import { ArrowDown, Camera, ShieldAlert, Users, type LucideIcon } from "lucide-react";

const SOURCES = [
  { title: "Crime", description: "범죄 현황", icon: ShieldAlert },
  { title: "CCTV", description: "설치 현황", icon: Camera },
  { title: "Population", description: "등록인구", icon: Users },
];

const METRICS = ["범죄 발생률", "범죄 검거율", "인구 대비 CCTV 비율", "CCTV와 범죄의 상관관계"];

type Profile = {
  title: string;
  icon: LucideIcon;
  rows: [string, string][];
  note: string;
  total: string;
};

const PROFILES: Profile[] = [
  {
    title: "Crime · 범죄 현황",
    icon: ShieldAlert,
    rows: [
      ["기간", "2014~2021년"],
      ["크기", "1,000행 × 5열"],
      ["행 구분 기준", "기준년 · 시군구 · 범죄별"],
      ["주요 수치", "발생(건), 검거(건)"],
      ["결측값", "발생 1개 · 검거 2개"],
      ["중복 행", "0행"],
    ],
    note: "2021년 125행을 자치구별로 묶어 5개 범죄 유형의 발생 건수와 검거 건수를 각각 더합니다.",
    total: "발생 80,445건 · 검거 58,012건",
  },
  {
    title: "CCTV · 설치 현황",
    icon: Camera,
    rows: [
      ["기간", "2015~2025년"],
      ["크기", "25행 × 13열"],
      ["행 구분 기준", "구분(자치구)"],
      ["주요 수치", "연도별 누적 설치 대수"],
      ["결측값", "없음"],
      ["중복 행", "0행"],
    ],
    note: "서울시 합계인 '계' 행을 제외한 25개 구의 자료입니다. 매년 누적한 값이므로 2021년 열만 사용합니다.",
    total: "누적 74,408대",
  },
  {
    title: "Population · 등록인구",
    icon: Users,
    rows: [
      ["기간", "1991~2025년"],
      ["크기", "898행 × 7열"],
      ["행 구분 기준", "통계연도 · 구명"],
      ["주요 수치", "세대수, 인구수, 남녀 인구수"],
      ["결측값", "없음"],
      ["중복 행", "0행"],
    ],
    note: "2021년 26행에서 서울시 합계인 '계'를 빼고 25개 구의 인구수를 사용합니다. 남녀 인구수의 합과 대조해 보세요.",
    total: "등록인구 9,736,027명",
  },
];

function Arrow() {
  return <ArrowDown className="mx-auto my-2 size-4 text-foreground/50" aria-hidden="true" />;
}

export function CctvDataExploration() {
  return (
    <>
      <h2 id="section-2" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">
        02 데이터 탐색
      </h2>

      <h3 className="mb-3 font-semibold">최종 프로젝트 데이터 분석 구조</h3>
      <div className="rounded-2xl border border-border p-4 text-center text-sm sm:p-5">
        <ul className="grid grid-cols-3 gap-2 sm:gap-3">
          {SOURCES.map((source) => (
            <li key={source.title} className="rounded-xl bg-blue-50 px-2 py-4 dark:bg-blue-950/50">
              <source.icon className="mx-auto size-5 text-blue-700 dark:text-blue-300" aria-hidden="true" />
              <p className="mt-2 font-semibold">{source.title}</p>
              <p className="text-xs text-foreground/70">{source.description}</p>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="mx-[16.5%] h-3 rounded-b-md border-x border-b border-foreground/40" />
        <Arrow />

        <p className="font-semibold">Data Preprocessing</p>
        <p className="text-xs text-foreground/70">컬럼 정리 · 자치구 이름 통일 · 결측치 처리</p>
        <Arrow />

        <div className="rounded-xl bg-muted px-3 py-5">
          <p className="font-semibold">Data Merge</p>
          <p className="text-xs text-foreground/70">자치구를 공통 키로 병합</p>
          <code className="mt-2 inline-block max-w-full overflow-x-auto rounded bg-card px-2 py-1 text-left text-xs">
            pd.merge(crime, cctv, on=&quot;district&quot;).merge(population, on=&quot;district&quot;)
          </code>
        </div>
        <Arrow />

        <div className="rounded-xl bg-emerald-50 px-3 py-5 dark:bg-emerald-950/50">
          <p className="font-semibold">서울시 범죄 데이터 분석</p>
          <p className="text-xs text-foreground/70">25개 자치구 통합 데이터</p>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {METRICS.map((metric) => (
            <li key={metric} className="rounded-full border border-border px-3 py-2 text-xs">
              {metric}
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-4 text-sm text-foreground/75">
        같은 연도의 자료를 고른 뒤 자치구 이름을 맞추고 각 자료를 자치구별 한 행으로 정리합니다. 자치구명(district)으로
        병합한 뒤 25개 구가 한 번씩 나오는지 확인하세요.
      </p>
      <p className="mt-2 text-sm text-foreground/75">
        <strong className="text-foreground">해석할 때 주의하세요.</strong> 공식 범죄 통계는 경찰관서 주소지를 기준으로
        자치구를 분류하므로 실제 사건 발생지와 다를 수 있습니다. CCTV 설치 대수와 범죄 발생률 사이에 상관관계가 있어도
        인과관계를 단정할 수 없습니다.
      </p>

      <h3 className="mb-2 mt-8 border-t border-foreground/15 pt-6 font-semibold">데이터별 프로파일링</h3>
      <p className="mb-4 text-sm text-foreground/75">
        범죄 자료는 2021년까지 있어 세 파일의 공통 기간 중 가장 최근인 2021년을 사용합니다. 지역 열에 자치구가 있으면
        04로, 경찰서 이름만 있다면 03으로 이동하세요.
      </p>
      <ul className="grid gap-4 md:grid-cols-3">
        {PROFILES.map((profile) => (
          <li key={profile.title} className="flex flex-col rounded-2xl border border-border p-4">
            <h4 className="flex items-center gap-2 font-semibold">
              <profile.icon className="size-4" aria-hidden="true" />
              {profile.title}
            </h4>
            <dl className="mt-3 text-xs">
              {profile.rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 border-b border-border py-2">
                  <dt className="text-foreground/70">{label}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mb-4 mt-3 text-xs text-foreground/75">{profile.note}</p>
            <div className="mt-auto rounded-xl bg-muted px-3 py-2">
              <p className="text-[11px] text-foreground/70">2021년 서울시 합계</p>
              <p className="text-sm font-semibold">{profile.total}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
