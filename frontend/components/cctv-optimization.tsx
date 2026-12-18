// 서울 CCTV 08 Strategy 패턴에 추가할 최적화 알고리즘: 알고리즘 비교표와 정수계획법 수식 모델.

import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const ALGORITHMS = [
  { name: "Equal Allocation", description: "균등 배분", level: "초급" },
  { name: "Proportional Allocation", description: "인구 및 지표 비례 배분", level: "초급" },
  { name: "Weighted Allocation", description: "복합 가중치 배분", level: "초급" },
  { name: "Greedy Algorithm", description: "추정되는 추가 효과가 가장 큰 곳부터 배분", level: "중급" },
  { name: "Integer Programming", description: "정수 단위의 제약조건 기반 최적화", level: "중급" },
  { name: "Genetic Algorithm", description: "복수의 목적을 고려한 탐색", level: "고급" },
];

// 수식용 이탤릭 변수 (x_i, f_i)
function Variable({ name, index }: { name: string; index: ReactNode }) {
  return (
    <span>
      <i>{name}</i>
      <sub>
        <i>{index}</i>
      </sub>
    </span>
  );
}

// 위아래에 범위가 붙은 합 기호 (i = 1 부터 25 까지)
function Sum() {
  return (
    <span className="inline-flex flex-col items-center align-middle leading-none" aria-label="i가 1부터 25까지의 합">
      <span className="text-[10px]">25</span>
      <span className="text-3xl">∑</span>
      <span className="text-[10px]">
        <i>i</i> = 1
      </span>
    </span>
  );
}

function FormulaBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border p-4 sm:p-5">
      <p className="text-sm font-semibold">{title}</p>
      {children}
    </div>
  );
}

export function CctvOptimization() {
  return (
    <>
      <h2 id="section-8" className="mb-4 mt-5 scroll-mt-24 text-lg font-semibold">
        08 Strategy 패턴에 추가할 최적화 알고리즘
      </h2>
      <div className="rounded-2xl border border-border p-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>알고리즘</TableHead>
              <TableHead>설명</TableHead>
              <TableHead>난이도</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ALGORITHMS.map((algorithm) => (
              <TableRow key={algorithm.name}>
                <TableCell className="font-semibold">{algorithm.name}</TableCell>
                <TableCell className="whitespace-normal">{algorithm.description}</TableCell>
                <TableCell className="font-semibold">{algorithm.level}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <p className="mt-4 text-sm font-semibold">이번 수업의 핵심 알고리즘으로 정수계획법(Integer Programming)을 추천합니다.</p>
      <p className="mt-1 text-sm text-foreground/75">
        CCTV는 한 대씩 설치해야 하고, 전체 1,000대와 자치구별 배분 한도를 동시에 지켜야 하기 때문입니다.
      </p>

      <h3 className="mb-2 mt-8 border-t border-foreground/15 pt-6 font-semibold">수학적 최적화 모델</h3>
      <p className="mb-4 text-sm text-foreground/75">
        서울시 25개 자치구에 추가로 설치할 CCTV 대수를 각각 <Variable name="x" index="1" />,{" "}
        <Variable name="x" index="2" />, …, <Variable name="x" index="25" />로 정의합니다.
      </p>

      <div className="space-y-4">
        <FormulaBox title="제약조건">
          <div className="mt-3 space-y-4 text-center font-serif text-lg">
            <p>
              <Sum /> <Variable name="x" index="i" /> = 1000
            </p>
            <p>
              10 ≤ <Variable name="x" index="i" /> ≤ 150,&emsp;
              <Variable name="x" index="i" /> ∈ ℤ
            </p>
          </div>
        </FormulaBox>

        <FormulaBox title="목적함수">
          <p className="mt-3 text-center font-serif text-lg">
            Maximize&emsp;
            <Sum /> <Variable name="f" index="i" />(<Variable name="x" index="i" />)
          </p>
          <p className="mt-3 text-sm text-foreground/75">
            실습에서는 <span className="font-serif"><Variable name="f" index="i" />(<Variable name="x" index="i" />)</span>를
            05의 구별 치안 수요 점수에 추가 설치 대수를 곱한 값으로 둡니다.
          </p>
        </FormulaBox>
      </div>

      <p className="mt-4 text-sm text-foreground/75">
        이 기준에서는 25개 구에 10대씩 먼저 배분하고 남은 750대를 수요 점수가 높은 구부터 150대 한도까지 채우면 됩니다.
        이 점수는 배분 우선순위를 나타냅니다. 실제 범죄 감소 효과는 별도의 검증이 필요합니다.
      </p>
    </>
  );
}
