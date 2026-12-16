// 타이타닉 생존자 예측 콘텐츠 (실습 프로젝트 01)
// 통계 카드 값은 백엔드(GET /titanic/stats) 페이로드의 영문 키로 받고, 제목·단위는 DATA_SUMMARY 로 표시한다.

"use client";

import { ChevronDownIcon, MenuIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { TitanicIcon } from "@/components/icons";
import { TitanicFeatureTable } from "@/components/titanic-feature-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiGet, apiUrl } from "@/lib/api";

// 목차 (섹션 번호 01~05). 03 은 전처리를 적용한 뒤에만 열 수 있다
const SECTION_GROUPS = [
  {
    title: "데이터 준비",
    sections: [
      { id: 1, label: "데이터 탐색" },
      { id: 2, label: "데이터 진단 및 전처리" },
      { id: 3, label: "전처리 결과" },
    ],
  },
  {
    title: "모델 학습과 예측",
    sections: [
      { id: 4, label: "모델 학습" },
      { id: 5, label: "생존 예측" },
    ],
  },
];

// 통계 카드 표시 정보: key 는 백엔드 페이로드(backend/titanic/model/titanic_model.py 의 TitanicSummary) 영문 키와 같아야 한다.
const DATA_SUMMARY = [
  { label: "학습 데이터", key: "train_count", unit: "명", href: null },
  { label: "테스트 데이터", key: "test_count", unit: "명", href: "/titanic/test" },
  { label: "학습 데이터 생존자", key: "survivor_count", unit: "명", href: "/titanic/survivors" },
  { label: "학습 데이터 생존율", key: "survival_rate", unit: "%", href: null },
] as const;

// 백엔드 페이로드 형식 (GET /titanic/stats)
type TitanicSummary = Record<(typeof DATA_SUMMARY)[number]["key"], number>;

// 백엔드 페이로드 형식 (GET /titanic/scores, backend/titanic/model/processing_model.py 의 ModelScore)
type ModelScore = {
  name: string;
  accuracy: number;
};

// 백엔드 페이로드 형식 (POST /titanic/predict, backend/titanic/model/processing_model.py 의 PredictResult)
type PredictResult = {
  survived: 0 | 1;
};

const fieldClass = "h-12 w-full text-base md:text-base data-[size=default]:h-12";

export function TitanicDashboard() {
  const [summary, setSummary] = useState<TitanicSummary | null>(null);
  const [statsError, setStatsError] = useState(false);
  const [scores, setScores] = useState<ModelScore[] | null>(null);
  const [scoresError, setScoresError] = useState(false);
  const [showFeatures, setShowFeatures] = useState(true);
  // 전처리 성공 횟수: 1 이상이면 03 전처리 결과를 열 수 있다
  const [appliedCount, setAppliedCount] = useState(0);
  const [activeSection, setActiveSection] = useState(1);
  const [showToc, setShowToc] = useState(true);
  const tocRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const applied = appliedCount > 0;
  // 전처리 전 첫 화면은 01·02 를 이어서 보여 주고, 그 외에는 선택한 섹션 하나만 보여 준다
  const overview = !applied && activeSection <= 2;

  // 백엔드 전처리가 성공했을 때만 04 모델 학습으로 이동하고, 실패하면 02 전처리 화면에 머문다.
  function handleApplied(success: boolean) {
    setAppliedCount((prev) => (success ? prev + 1 : 0));
    setActiveSection(success ? 4 : 2);
  }

  function selectSection(id: number) {
    // 화면을 먼저 바꾼 뒤, 01·02 가 이어진 화면에서는 02 위치로 스크롤한다.
    flushSync(() => {
      setActiveSection(id);
      if (id === 2) setShowFeatures(true);
    });
    if (!applied && id === 2) featuresRef.current?.scrollIntoView({ block: "start" });
  }

  useEffect(() => {
    if (appliedCount > 0) tocRef.current?.scrollIntoView({ block: "start" });
  }, [appliedCount]);

  useEffect(() => {
    let ignore = false;
    async function loadStats() {
      try {
        const response = await apiGet("/titanic/stats");
        if (!response.ok) throw new Error("요청 실패");
        const payload: TitanicSummary = await response.json();
        if (!ignore) setSummary(payload);
      } catch {
        if (!ignore) setStatsError(true);
      }
    }
    async function loadScores() {
      try {
        const response = await apiGet("/titanic/scores");
        if (!response.ok) throw new Error("요청 실패");
        const payload: ModelScore[] = await response.json();
        if (!ignore) setScores(payload);
      } catch {
        if (!ignore) setScoresError(true);
      }
    }
    loadStats();
    loadScores();
    return () => {
      ignore = true;
    };
  }, []);
  const [sex, setSex] = useState("female");
  const [age, setAge] = useState("25");
  const [pclass, setPclass] = useState("1");
  const [prediction, setPrediction] = useState<PredictResult | null>(null);
  const [predicting, setPredicting] = useState(false);
  const [predictError, setPredictError] = useState(false);

  // 입력값을 백엔드로 보내고, 백엔드가 돌려준 예측 결과만 표시한다.
  async function handlePredict(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPredicting(true);
    setPredictError(false);
    setPrediction(null);
    try {
      const response = await fetch(apiUrl("/titanic/predict"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sex, age: Number(age), pclass: Number(pclass) }),
      });
      if (!response.ok) throw new Error("요청 실패");
      const payload: PredictResult = await response.json();
      setPrediction(payload);
    } catch {
      setPredictError(true);
    } finally {
      setPredicting(false);
    }
  }

  // 입력을 바꾸면 이전 입력의 결과가 남지 않도록 지운다.
  function changeInput(setValue: (value: string) => void, value: string) {
    setValue(value);
    setPrediction(null);
  }

  return (
    <>
    <div ref={tocRef} className="mb-5 scroll-mt-24">
      <div className="flex justify-end">
        <Button type="button" onClick={() => setShowToc((prev) => !prev)} aria-expanded={showToc}>
          {showToc ? <XIcon /> : <MenuIcon />}
          {showToc ? "목차 닫기" : "목차 보기"}
        </Button>
      </div>
      {showToc && (
        <nav
          aria-label="목차"
          className="mt-3 grid gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:grid-cols-2"
        >
          {SECTION_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-2 text-sm font-semibold">{group.title}</p>
              <ul className="mt-2">
                {group.sections.map((section) => {
                  const locked = section.id === 3 && !applied;
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => selectSection(section.id)}
                        aria-current={activeSection === section.id ? "step" : undefined}
                        className={`flex w-full cursor-pointer gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                          activeSection === section.id
                            ? "bg-foreground/10 font-semibold text-foreground"
                            : "text-foreground/70 enabled:hover:text-foreground"
                        }`}
                      >
                        <span>0{section.id}</span>
                        {section.label}
                        {locked && " (적용 후)"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      )}
    </div>
    <section
      aria-label="타이타닉 생존자 예측"
      className="rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-foreground/15 pb-5">
        <div className="flex items-start gap-3">
          <TitanicIcon className="mt-1 size-7 shrink-0" />
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">타이타닉 생존자 예측</h2>
            <p className="mt-1 text-sm text-foreground/80">Titanic · Machine Learning Project</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-foreground/10 px-3 py-1 text-sm text-foreground/90">
          실습 프로젝트 01
        </span>
      </div>

      <div className={overview ? "mt-5" : "mt-5 rounded-2xl border-2 border-emerald-700/50 p-4"}>
      {(overview || activeSection === 1) && <h3 className="mb-4 text-lg font-semibold">01 데이터 탐색</h3>}
      {(overview || activeSection === 1) && (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {summary &&
          DATA_SUMMARY.map((item) =>
            item.key === "train_count" ? (
              // 학습 데이터 카드는 누르면 아래에 피처 엔지니어링 테이블을 펼친다. (전처리 적용 후에는 02 로 이동)
              <button
                key={item.key}
                type="button"
                onClick={() => (applied ? setActiveSection(2) : setShowFeatures((prev) => !prev))}
                aria-expanded={applied ? undefined : showFeatures}
                className="cursor-pointer rounded-xl border border-foreground/15 p-3 text-left hover:bg-foreground/5"
              >
                <span className="flex items-center justify-between text-sm text-foreground/85">
                  {item.label}
                  <ChevronDownIcon className={`size-4 transition-transform ${showFeatures ? "rotate-180" : ""}`} />
                </span>
                <span className="mt-2 block text-xl font-bold">
                  {summary[item.key]}
                  {item.unit}
                </span>
              </button>
            ) : (
            <div key={item.key} className="rounded-xl border border-foreground/15 p-3">
              <p className="text-sm text-foreground/85">{item.label}</p>
              <p className="mt-2 text-xl font-bold">
                {item.href ? (
                  <Link href={item.href} className="hover:underline">
                    {summary[item.key]}
                    {item.unit}
                  </Link>
                ) : (
                  <>
                    {summary[item.key]}
                    {item.unit}
                  </>
                )}
              </p>
            </div>
            ),
          )}
      </div>
      )}
      {statsError && (overview || activeSection === 1) && (
        <p role="alert" className="mt-2 text-sm text-red-500">
          백엔드에 연결할 수 없어 통계를 불러오지 못했습니다.
        </p>
      )}
      {showFeatures && (
        // 다른 섹션을 볼 때도 고른 규칙과 결과가 남도록 없애지 않고 숨긴다.
        <div
          ref={featuresRef}
          hidden={!overview && activeSection !== 2 && activeSection !== 3}
          className={overview ? "mt-6 scroll-mt-20 border-t border-foreground/15 pt-6" : undefined}
        >
          <TitanicFeatureTable
            view={activeSection === 3 ? "result" : "rules"}
            onApplied={handleApplied}
          />
        </div>
      )}

        {activeSection === 4 && (
        <div>
          <h3 className="mb-4 text-lg font-semibold">04 모델 학습</h3>
          <h3 className="text-lg font-semibold">알고리즘 성능 비교</h3>
          <p className="mt-1 text-sm text-foreground/80">정확도 · 5-fold 교차검증 평균</p>
          {scoresError ? (
            <p role="alert" className="mt-4 text-sm text-red-500">
              백엔드에 연결할 수 없어 알고리즘 점수를 불러오지 못했습니다.
            </p>
          ) : (
            !scores && <p className="mt-4 text-sm text-foreground/70">모델을 학습해 점수를 계산하는 중입니다...</p>
          )}

          {scores && (
            <ul className="mt-4 flex flex-col gap-4">
              {scores.map((model) => {
                // 화면 표시용: LogisticRegression → Logistic Regression, 0.8137 → 81.4%
                const label = model.name.replace(/([a-z])([A-Z])/g, "$1 $2");
                const percent = model.accuracy * 100;
                return (
                  <li key={model.name}>
                    <div className="flex items-center justify-between text-sm">
                      <span>{label}</span>
                      <span>{percent.toFixed(1)}%</span>
                    </div>
                    <Progress value={percent} aria-label={`${label} 정확도`} className="mt-2 h-2 bg-foreground/10" />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        )}

        {activeSection === 5 && (
        <form
          className="flex flex-col gap-2"
          onSubmit={handlePredict}
        >
          <h3 className="mb-2 text-lg font-semibold">05 생존 예측</h3>
          <h3 className="text-lg font-semibold">나의 생존 가능성 예측</h3>
          <p className="text-sm text-foreground/80">내가 타이타닉에 탑승했다면?</p>

          <div className="mt-1 flex flex-col gap-2">
            <Label htmlFor="titanic-sex">성별</Label>
            <Select value={sex} onValueChange={(value) => changeInput(setSex, value)} disabled={predicting}>
              <SelectTrigger id="titanic-sex" className={fieldClass}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="female">여성</SelectItem>
                <SelectItem value="male">남성</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="titanic-age">나이</Label>
            <Input
              id="titanic-age"
              type="number"
              min={0}
              max={100}
              required
              disabled={predicting}
              value={age}
              onChange={(e) => changeInput(setAge, e.target.value)}
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="titanic-pclass">객실 등급</Label>
            <Select value={pclass} onValueChange={(value) => changeInput(setPclass, value)} disabled={predicting}>
              <SelectTrigger id="titanic-pclass" className={fieldClass}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1등석</SelectItem>
                <SelectItem value="2">2등석</SelectItem>
                <SelectItem value="3">3등석</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" variant="secondary" disabled={predicting} className="mt-2 h-12 text-lg">
            {predicting ? "예측 중..." : "생존 예측하기"}
          </Button>

          {predictError && (
            <p role="alert" className="text-sm text-red-500">
              백엔드에서 예측 결과를 받지 못했습니다.
            </p>
          )}
          {prediction && (
            <div role="status" className="rounded-lg border border-foreground/15 py-3 text-center">
              <p className="text-sm text-foreground/85">예측 결과</p>
              <p className={`mt-1 text-3xl font-bold ${prediction.survived === 1 ? "text-green-500" : "text-red-500"}`}>
                {prediction.survived === 1 ? "생존" : "사망"}
              </p>
            </div>
          )}
        </form>
        )}
      </div>
    </section>
    </>
  );
}
