// 05 자치구별 지표 비교: 산점도로 상관관계를 읽고, 히트맵으로 25개 구를 비교한다.
// 그래프는 백엔드(GET /seoul/charts)가 그린 그림을 CrimeCharts 로 보여 준다.

import { CrimeCharts } from "@/components/crime-charts";

export function CctvDistrictComparison() {
  return (
    <>
      <h2 id="section-5" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">
        05 자치구별 지표 비교
      </h2>

      <h3 className="mb-2 font-semibold">1. 산점도로 상관관계 읽기</h3>
      <p className="text-sm text-foreground/80">
        04에서 정리한 2021년 서울 25개 구를 비교합니다. 점 하나는 자치구 한 곳, 선은 선형 회귀선, 음영은 회귀선의 95%
        신뢰구간입니다.
      </p>
      <p className="mb-3 mt-1 text-sm text-foreground/80">
        피어슨 상관계수 r이 +1에 가까우면 두 값이 함께 커지고, −1에 가까우면 한 값이 커질 때 다른 값은 작아지는 경향이
        있습니다. 0에 가까울수록 선형 관계가 약합니다.
      </p>
      <CrimeCharts group="crime_correlation" />
      <p className="mt-4 text-sm text-foreground/80">
        <strong className="text-foreground">상관관계와 인과관계</strong> · 사건이 많은 곳에 CCTV를 더 설치했을 수도
        있습니다. 한 해의 상관계수만으로 설치 효과를 판단할 수 없습니다. 설치 전후의 변화와 유동인구 등 다른 요인을 함께
        살펴보세요.
      </p>

      <hr className="my-8 border-border" />

      <h3 className="mb-2 font-semibold">2. 히트맵으로 25개 구 비교하기</h3>
      <p className="mb-3 text-sm text-foreground/80">
        행은 자치구, 열은 범죄 유형입니다. 같은 열을 위아래로 읽고 두 화면에서 구별 순서가 어떻게 달라지는지
        확인하세요.
      </p>
      <CrimeCharts group="type_heatmap" />
      <p className="mt-4 text-sm text-foreground/80">
        <strong className="text-foreground">종로구의 485.3%는 왜 나올까요?</strong> 강간·강제추행 발생 156건에 검거
        757건을 나눈 값입니다.{" "}
        <a
          href="https://data.seoul.go.kr/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          서울시 통계
        </a>
        는 경찰관서 주소지 기준이며 서울지방경찰청의 검거 건수도 종로구에 포함됩니다. 이 비율을 개별 사건의 해결
        확률로 해석하지 마세요.
      </p>

      <div className="mt-4 rounded-2xl border border-border p-4 text-sm">
        <p className="font-semibold">어떤 구에 먼저 배분할까요?</p>
        <p className="mt-2 text-foreground/80">
          인구 대비 발생률 40%, CCTV 부족도 30%, 인구수 20%, 검거율 보완 필요도 10%로 가중치를 정해 봅니다. 각 지표의
          최솟값을 0, 최댓값을 1로 맞추고, CCTV 밀도와 검거율은 낮을수록 점수가 높도록 1에서 뺍니다.
        </p>
        <p className="mt-2 text-foreground/80">
          각 점수에 가중치를 곱해 더한 값이 구별 치안 수요 점수입니다. 가중치는 실습용 가정입니다. 비중을 바꾸면 어느
          구의 우선순위가 달라질까요?
        </p>
      </div>

      <p className="mt-6 text-xs text-foreground/60">
        자료는 01의 서울시 공개 파일을 사용했습니다. Seaborn 범죄 분석 실습을 참고해 2021년 기준으로 다시 그렸습니다.
      </p>
    </>
  );
}
