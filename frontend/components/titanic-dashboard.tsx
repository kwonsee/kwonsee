// 타이타닉 생존자 예측 콘텐츠 (실습 프로젝트 01)
// 통계 카드(제목·값·단위)는 백엔드(GET /titanic/stats) 페이로드로 받는다. 나머지 DUMMY_* 값은 백엔드 연동 시 교체한다.

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { TitanicIcon } from "@/components/site-header";
import { apiGet } from "@/lib/api";

const STEPS = ["1. 데이터 탐색", "2. 전처리", "3. 모델 학습", "4. 생존 예측"];

// 백엔드 페이로드 형식 (backend/titanic/model/titanic_model.py 의 StatCard)
type StatCard = {
  label: string;
  value: number;
  unit: string;
};

const DUMMY_MODELS = [
  { name: "Logistic Regression", accuracy: 79 },
  { name: "Decision Tree", accuracy: 77 },
  { name: "Random Forest", accuracy: 82 },
  { name: "KNN", accuracy: 75 },
];

const DUMMY_PREDICTION = "생존";

const fieldClass =
  "h-12 w-full rounded-lg border border-foreground/15 bg-transparent px-3 text-base text-foreground outline-none focus:border-foreground/40";

export function TitanicDashboard() {
  const [activeStep, setActiveStep] = useState(0);
  const [statCards, setStatCards] = useState<StatCard[]>([]);
  const [statsError, setStatsError] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function loadStats() {
      try {
        const response = await apiGet("/titanic/stats");
        if (!response.ok) throw new Error("요청 실패");
        const payload: StatCard[] = await response.json();
        if (!ignore) setStatCards(payload);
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

      <nav aria-label="진행 단계" className="grid grid-cols-2 gap-2 py-5 sm:grid-cols-4">
        {STEPS.map((step, index) => (
          <button
            key={step}
            type="button"
            onClick={() => setActiveStep(index)}
            aria-current={activeStep === index ? "step" : undefined}
            className={`cursor-pointer text-left text-base transition-colors sm:text-center sm:first:text-left sm:last:text-right ${
              activeStep === index ? "font-semibold text-foreground" : "text-foreground/70 hover:text-foreground"
            }`}
          >
            {step}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {statCards.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-foreground/15 p-3">
            <p className="text-sm text-foreground/85">{stat.label}</p>
            <p className="mt-2 text-xl font-bold">
              {stat.value}
              {stat.unit}
            </p>
          </div>
        ))}
      </div>
      {statsError && (
        <p role="alert" className="mt-2 text-sm text-red-500">
          백엔드에 연결할 수 없어 통계를 불러오지 못했습니다.
        </p>
      )}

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
                <div className="mt-2 h-2 rounded-full bg-foreground/10">
                  <div
                    className="h-2 rounded-full bg-slate-500"
                    style={{ width: `${model.accuracy}%` }}
                  />
                </div>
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

          <label className="mt-1 flex flex-col gap-2 text-sm">
            성별
            <span className="relative">
              <select value={sex} onChange={(e) => setSex(e.target.value)} className={`${fieldClass} appearance-none`}>
                <option value="female" className="bg-popover">여성</option>
                <option value="male" className="bg-popover">남성</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-foreground/70" />
            </span>
          </label>

          <label className="flex flex-col gap-2 text-sm">
            나이
            <input
              type="number"
              min={0}
              max={100}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-2 text-sm">
            객실 등급
            <span className="relative">
              <select value={pclass} onChange={(e) => setPclass(e.target.value)} className={`${fieldClass} appearance-none`}>
                <option value="1" className="bg-popover">1등석</option>
                <option value="2" className="bg-popover">2등석</option>
                <option value="3" className="bg-popover">3등석</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-foreground/70" />
            </span>
          </label>

          {/* 백엔드 연동 전: 프론트 단독으로 예측 결과를 만들지 않도록 버튼을 비활성화해 둔다. */}
          <button
            type="submit"
            disabled
            title="백엔드 연동 후 사용할 수 있습니다"
            className="mt-2 h-12 rounded-lg bg-secondary text-lg font-medium text-secondary-foreground disabled:cursor-not-allowed"
          >
            생존 예측하기
          </button>

          <div className="rounded-lg border border-foreground/15 py-3 text-center">
            <p className="text-sm text-foreground/85">예측 결과 예시</p>
            <p className="mt-1 text-3xl font-bold text-green-500">{DUMMY_PREDICTION}</p>
          </div>
        </form>
      </div>
    </section>
  );
}
