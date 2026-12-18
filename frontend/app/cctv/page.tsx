// 서울 CCTV (/cctv, 실습 프로젝트 02): 지금은 01 데이터 수집, 02 데이터 탐색, 03 Geocoding API 실습, 04 데이터 진단 및 전처리, 05 자치구별 지표 비교, 06 프로젝트 아키텍처, 07 추천 디자인 패턴, 08 최적화 알고리즘, 09 지도 시각화가 있다.

import { ArrowRight, Bell, Cctv, ChartNoAxesCombined, ChevronRight, HandHeart, Siren } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CctvAiAgent } from "@/components/cctv-ai-agent";
import { CctvArchitecture } from "@/components/cctv-architecture";
import { CrimeCharts } from "@/components/crime-charts";
import { CctvDataExploration } from "@/components/cctv-data-exploration";
import { CctvDistrictComparison } from "@/components/cctv-district-comparison";
import { CctvDesignPatterns } from "@/components/cctv-design-patterns";
import { CctvGeocoding } from "@/components/cctv-geocoding";
import { CctvOptimization } from "@/components/cctv-optimization";
import { CctvPreprocessing } from "@/components/cctv-preprocessing";
import { CctvSection } from "@/components/cctv-section";
import { CctvToc } from "@/components/cctv-toc";
import { SeoulMap } from "@/components/seoul-map";
import { SimulationSettings } from "@/components/simulation-settings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import heroImage from "@/public/cctv-hero.svg";

const DATASETS = [
  {
    title: "서울시 5대 범죄 발생현황 통계",
    category: "안전",
    description:
      "서울시 자치구별로 살인·강도·강간·절도·폭력의 발생 건수와 검거 건수를 연도별로 비교할 수 있습니다.",
    tags: ["5대 범죄", "발생·검거", "연도별"],
    href: "https://data.seoul.go.kr/dataList/OA-759/S/1/datasetView.do",
    icon: Siren,
  },
  {
    title: "서울시 자치구별 CCTV 설치현황",
    category: "일반행정",
    description: "서울시 각 자치구에 범죄 예방과 수사를 위해 설치한 방범용 CCTV 대수를 확인할 수 있습니다.",
    tags: ["방범용 CCTV", "자치구별", "설치 대수"],
    href: "https://data.seoul.go.kr/dataList/OA-21097/F/1/datasetView.do",
    icon: ChartNoAxesCombined,
  },
  {
    title: "서울시 주민등록 세대 및 인구 통계",
    category: "인구/가구",
    description: "자치구별 세대 수와 성별 인구를 연도별로 확인하고, 인구 대비 CCTV 설치 대수를 계산해 보세요.",
    tags: ["세대 수", "성별 인구", "자치구별"],
    href: "https://data.seoul.go.kr/dataList/419/S/2/datasetView.do",
    icon: HandHeart,
  },
];

// 적용 기준은 backend/seoul/model 의 각 모델이 쓰는 연도와 같아야 한다.
const DATA_FILES = [
  { label: "범죄", period: "2021년", fileName: "crime.csv" },
  { label: "CCTV", period: "2025년 누적", fileName: "cctv.xlsx" },
  { label: "인구", period: "2025년", fileName: "population.csv" },
];

export default function CctvPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col break-keep px-4 pb-10 pt-2 sm:px-6">
      <nav aria-label="현재 위치" className="mb-3 flex items-center gap-1.5 text-sm">
        <Link href="/" className="text-foreground/70 hover:text-foreground hover:underline">
          홈
        </Link>
        <ChevronRight className="size-3.5 text-foreground/50" aria-hidden="true" />
        <span aria-current="page" className="font-semibold">
          서울 CCTV
        </span>
      </nav>

      <Image
        src={heroImage}
        alt="남산타워와 한강 다리가 보이는 서울 야경을 비추는 CCTV"
        priority
        className="h-48 w-full rounded-2xl object-cover object-right sm:h-auto"
      />

      <CctvToc />

      <section
        aria-label="서울 CCTV 데이터 분석"
        className="rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-foreground/15 pb-5">
          <div className="flex items-start gap-3">
            <Cctv className="mt-1 size-8 shrink-0 text-emerald-700 dark:text-emerald-400" strokeWidth={1.75} />
            <div>
              <h1 className="text-xl font-bold sm:text-2xl">내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?</h1>
              <p className="mt-1 text-sm text-foreground/80">Seoul CCTV · Data Analysis Project</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-foreground/10 px-3 py-1 text-sm text-foreground/90">
            실습 프로젝트 02
          </span>
        </div>

        <CctvSection id={1} isDefault>
          <h2 id="section-1" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">01 데이터 수집</h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {DATASETS.map((dataset) => (
              <li key={dataset.title} className="flex flex-col overflow-hidden rounded-2xl border border-border">
                <div className="flex h-40 items-center justify-center bg-muted">
                  <span className="flex size-24 items-center justify-center rounded-full border border-foreground/20 bg-card">
                    <dataset.icon
                      className="size-11 text-emerald-700 dark:text-emerald-400"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-center text-xs text-foreground/70">
                    <span className="font-semibold text-foreground">{dataset.category}</span> · 서울 데이터 허브
                  </p>
                  <h3 className="mt-3 text-center font-bold">{dataset.title}</h3>
                  <p className="mt-2 text-sm text-foreground/75">{dataset.description}</p>
                  <ul className="mb-8 mt-3 flex flex-wrap gap-1.5">
                    {dataset.tags.map((tag) => (
                      <li key={tag} className="rounded-md bg-muted px-2 py-1 text-xs text-foreground/80">
                        {tag}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={dataset.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${dataset.title} 데이터 원문 보기`}
                    className="mt-auto inline-flex items-center gap-1.5 self-start text-sm font-semibold underline underline-offset-4 hover:text-foreground/70"
                  >
                    데이터 원문 보기
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-5 rounded-2xl border border-border p-4 sm:p-5">
            <h3 className="flex items-center gap-2 font-semibold">
              <Bell className="size-4" aria-hidden="true" />
              알림
            </h3>
            <p className="mt-3 text-sm font-semibold">
              2021년 범죄와 2025년 CCTV·인구 자료로 2027년의 가상 배분안을 설계합니다.
            </p>
            <p className="mb-3 mt-1 text-sm text-foreground/75">
              자료마다 기준 연도가 다릅니다. 2021년의 범죄 수준이 유지된다고 가정하고 서울 25개 구에 신규 CCTV 1,000대를
              배분해 보세요.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>데이터</TableHead>
                  <TableHead>적용 기준</TableHead>
                  <TableHead>추천 파일명</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {DATA_FILES.map((file) => (
                  <TableRow key={file.fileName}>
                    <TableCell>{file.label}</TableCell>
                    <TableCell>{file.period}</TableCell>
                    <TableCell>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{file.fileName}</code>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CctvSection>

        <CctvSection id={2}>
          <CctvDataExploration />
        </CctvSection>

        <CctvSection id={3}>
          <CctvGeocoding />
        </CctvSection>

        <CctvSection id={4}>
          <CctvPreprocessing />
        </CctvSection>

        <CctvSection id={5}>
          <CctvDistrictComparison />
        </CctvSection>

        <CctvSection id={6}>
          <CctvArchitecture />
        </CctvSection>

        <CctvSection id={7}>
          <CctvDesignPatterns />
        </CctvSection>

        <CctvSection id={8}>
          <CctvOptimization />
        </CctvSection>

        <CctvSection id={9}>
          <h2 id="section-9" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">
            09 지도 시각화
          </h2>
          <SimulationSettings />
          <Tabs defaultValue="district-map">
            <TabsList>
              <TabsTrigger value="district-map" className="px-3">
                자치구 지도
              </TabsTrigger>
              <TabsTrigger value="crime-correlation" className="px-3">
                범죄 상관관계
              </TabsTrigger>
              <TabsTrigger value="type-heatmap" className="px-3">
                유형별 히트맵
              </TabsTrigger>
            </TabsList>
            <TabsContent value="district-map" className="mt-3">
              <SeoulMap />
            </TabsContent>
            <TabsContent value="crime-correlation" className="mt-3">
              <CrimeCharts group="crime_correlation" />
            </TabsContent>
            <TabsContent value="type-heatmap" className="mt-3">
              <CrimeCharts group="type_heatmap" />
            </TabsContent>
          </Tabs>
          <CctvAiAgent />
        </CctvSection>
      </section>
    </main>
  );
}
