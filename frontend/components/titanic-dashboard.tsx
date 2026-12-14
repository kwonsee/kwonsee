// 타이타닉 생존자 예측 콘텐츠 (실습 프로젝트 01)
// 통계 카드 값은 백엔드(GET /titanic/stats) 페이로드의 영문 키로 받고, 제목·단위는 DATA_SUMMARY 로 표시한다. 나머지 DUMMY_* 값은 백엔드 연동 시 교체한다.

"use client";

import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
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
import { apiGet } from "@/lib/api";

const STEPS = ["1. 데이터 탐색", "2. 전처리", "3. 모델 학습", "4. 생존 예측"];

// 통계 카드 표시 정보: key 는 백엔드 페이로드(backend/titanic/model/titanic_model.py 의 TitanicSummary) 영문 키와 같아야 한다.
const DATA_SUMMARY = [
  { label: "학습 데이터", key: "train_count", unit: "명", href: null },
  { label: "테스트 데이터", key: "test_count", unit: "명", href: "/titanic/test" },
  { label: "학습 데이터 생존자", key: "survivor_count", unit: "명", href: "/titanic/survivors" },
  { label: "학습 데이터 생존율", key: "survival_rate", unit: "%", href: null },
] as const;

// 백엔드 페이로드 형식 (GET /titanic/stats)
type TitanicSummary = Record<(typeof DATA_SUMMARY)[number]["key"], number>;

const DUMMY_MODELS = [
  { name: "Logistic Regression", accuracy: 79 },
  { name: "Decision Tree", accuracy: 77 },
  { name: "Random Forest", accuracy: 82 },
  { name: "KNN", accuracy: 75 },
];

const DUMMY_PREDICTION = "생존";

const fieldClass = "h-12 w-full text-base md:text-base data-[size=default]:h-12";

export function TitanicDashboard() {
  const [activeStep, setActiveStep] = useState(0);
  const [summary, setSummary] = useState<TitanicSummary | null>(null);
  const [statsError, setStatsError] = useState(false);
  const [showFeatures, setShowFeatures] = useState(false);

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
    loadStats();
    return () => {
      ignore = true;
    };
  }, []);
  const [sex, setSex] = useState("female");
  const [age, setAge] = useState("25");
  const [pclass, setPclass] = useState("1");

  return (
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

      <nav aria-label="진행 단계" className="grid grid-cols-2 gap-3 py-5 sm:grid-cols-4">
        {STEPS.map((step, index) => (
          <button
            key={step}
            type="button"
            onClick={() => setActiveStep(index)}
            aria-current={activeStep === index ? "step" : undefined}
            className={`cursor-pointer text-left text-base transition-colors ${
              activeStep === index ? "font-semibold text-foreground" : "text-foreground/70 hover:text-foreground"
            }`}
          >
            {step}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {summary &&
          DATA_SUMMARY.map((item) =>
            item.key === "train_count" ? (
              // 학습 데이터 카드는 누르면 아래에 피처 엔지니어링 테이블을 펼친다.
              <button
                key={item.key}
                type="button"
                onClick={() => setShowFeatures((prev) => !prev)}
                aria-expanded={showFeatures}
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
      {statsError && (
        <p role="alert" className="mt-2 text-sm text-red-500">
          백엔드에 연결할 수 없어 통계를 불러오지 못했습니다.
        </p>
      )}
      {showFeatures && <TitanicFeatureTable />}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-foreground/15 p-4">
          <h3 className="text-lg font-semibold">알고리즘 성능 비교</h3>
          <p className="mt-1 text-sm text-foreground/80">정확도 · 예시 데이터</p>

          <ul className="mt-4 flex flex-col gap-4">
            {DUMMY_MODELS.map((model) => (
              <li key={model.name}>
                <div className="flex items-center justify-between text-sm">
                  <span>{model.name}</span>
                  <span>{model.accuracy}%</span>
                </div>
                <Progress
                  value={model.accuracy}
                  aria-label={`${model.name} 정확도`}
                  className="mt-2 h-2 bg-foreground/10 [&>[data-slot=progress-indicator]]:bg-slate-500"
                />
              </li>
            ))}
          </ul>
        </div>

        <form
          className="flex flex-col gap-2 rounded-xl border border-foreground/15 p-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <h3 className="text-lg font-semibold">나의 생존 가능성 예측</h3>
          <p className="text-sm text-foreground/80">내가 타이타닉에 탑승했다면?</p>

          <div className="mt-1 flex flex-col gap-2">
            <Label htmlFor="titanic-sex">성별</Label>
            <Select value={sex} onValueChange={setSex}>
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
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="titanic-pclass">객실 등급</Label>
            <Select value={pclass} onValueChange={setPclass}>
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

          {/* 백엔드 연동 전: 프론트 단독으로 예측 결과를 만들지 않도록 버튼을 비활성화해 둔다. */}
          <Button
            type="submit"
            variant="secondary"
            disabled
            title="백엔드 연동 후 사용할 수 있습니다"
            className="mt-2 h-12 text-lg"
          >
            생존 예측하기
          </Button>

          <div className="rounded-lg border border-foreground/15 py-3 text-center">
            <p className="text-sm text-foreground/85">예측 결과 예시</p>
            <p className="mt-1 text-3xl font-bold text-green-500">{DUMMY_PREDICTION}</p>
          </div>
        </form>
      </div>
    </section>
  );
}
