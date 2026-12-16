// 타이타닉 피처 엔지니어링 테이블: 백엔드(GET /titanic/features)가 train.csv 로 계산한 진단 결과를 표시하고,
// 피처 사용 여부(체크박스)와 사람이 결정할 처리 방법(셀렉트)을 화면 상태로만 고른다. 한글 이름·라벨은 화면 표시용이다.

"use client";

import { LockIcon, SlidersHorizontalIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiGet, apiUrl } from "@/lib/api";

// 백엔드 페이로드 형식 (backend/titanic/model/titanic_model.py 의 FeatureProfile)
type FeatureProfile = {
  name: string;
  source_column: string;
  data_type: "int" | "float" | "string";
  scale: "nominal" | "ordinal" | "interval" | "ratio";
  missing_count: number | null;
  missing_rate: number | null;
  outlier_count: number | null;
  outlier_lower: number | null;
  outlier_upper: number | null;
  is_target: boolean;
  is_derived: boolean;
  recommended: boolean;
  treatment_options: string[];
};

const FEATURE_LABELS: Record<string, string> = {
  passenger_id: "승객 번호",
  survived: "생존 여부",
  pclass: "객실 등급",
  name: "이름",
  sex: "성별",
  age: "나이",
  sib_sp: "형제자매·배우자 수",
  parch: "부모·자녀 수",
  ticket: "승차권 번호",
  fare: "운임",
  cabin: "객실 번호",
  embarked: "승선항",
  title: "호칭",
  age_band: "나이대",
  fare_band: "운임 밴드",
  family_size: "가족 수",
  is_alone: "단독 탑승 여부",
  deck: "갑판",
  ticket_group_size: "동일 승차권 인원수",
  fare_per_person: "1인당 추정 운임",
};

// 처리 방법을 고르지 않는(선택지가 없는) 파생 피처가 어떻게 만들어지는지 보여 주는 문구
const DERIVED_METHOD_LABELS: Record<string, string> = {
  family_size: "가족 수 합산",
  is_alone: "단독 탑승 구분",
  deck: "객실 첫 문자 추출",
  ticket_group_size: "승차권별 집계",
  fare_per_person: "인원별 운임 배분",
};

// 백엔드 페이로드 형식 (backend/titanic/model/titanic_model.py 의 PreprocessResult)
type PreprocessResult = {
  original_row_count: number;
  row_count: number;
  dropped_row_count: number;
  selected_feature_count: number;
  excluded_feature_count: number;
  filled_missing_count: number;
  changed_row_indexes: number[];
  columns: string[];
  rows: Record<string, number | string | null>[];
};

const DATA_TYPE_LABELS: Record<FeatureProfile["data_type"], string> = {
  int: "정수",
  float: "실수",
  string: "문자열",
};

const SCALE_LABELS: Record<FeatureProfile["scale"], { label: string; kind: string }> = {
  nominal: { label: "명목", kind: "범주형" },
  ordinal: { label: "서열", kind: "범주형" },
  interval: { label: "등간", kind: "수치형" },
  ratio: { label: "비율", kind: "수치형" },
};

const TREATMENT_LABELS: Record<string, string> = {
  keep: "유지",
  fill_median: "중앙값 대체",
  fill_mode: "최빈값 대체",
  fill_unknown: "'Unknown' 대체",
  drop_rows: "결측 행 삭제",
  clip_outliers: "경계값으로 자르기",
  log_transform: "로그 변환",
  binning: "구간화",
  has_cabin_flag: "객실 유무(0/1)로 변환",
  label_encode: "라벨 인코딩",
};

const PAGE_SIZE = 20;

const SCALE_HELP = [
  "명목(Nominal): 이름표 역할만 합니다. 예) 성별, 승선항",
  "서열(Ordinal): 순서는 있지만 간격은 같지 않습니다. 예) 객실 등급",
  "등간(Interval): 간격이 같지만 절대 0이 없습니다. 예) 섭씨 온도",
  "비율(Ratio): 간격이 같고 절대 0이 있습니다. 예) 나이, 운임",
];

type TitanicFeatureTableProps = {
  view: "rules" | "result"; // rules: 02 만, result: 03 만 표시
  onApplied: (success: boolean) => void; // 백엔드 전처리 성공 여부를 알린다
};

export function TitanicFeatureTable({ view, onApplied }: TitanicFeatureTableProps) {
  const [features, setFeatures] = useState<FeatureProfile[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [used, setUsed] = useState<Record<string, boolean>>({});
  const [treatments, setTreatments] = useState<Record<string, string>>({});
  const [hideExcluded, setHideExcluded] = useState(false);
  const [showScaleHelp, setShowScaleHelp] = useState(false);
  const [result, setResult] = useState<PreprocessResult | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  // 전처리를 적용하면 02 규칙 테이블을 한 줄 요약으로 접는다 ('규칙 수정'으로 다시 연다)
  const [editing, setEditing] = useState(true);
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadFeatures() {
      try {
        const response = await apiGet("/titanic/features");
        if (!response.ok) throw new Error("요청 실패");
        const payload: FeatureProfile[] = await response.json();
        if (ignore) return;
        setFeatures(payload);
        // 처음에는 원본 피처를 모두 쓰고, 파생 피처는 쓰지 않는다. 처리 방법은 첫 번째 선택지(원본은 '유지')로 둔다.
        setUsed(Object.fromEntries(payload.map((f) => [f.name, !f.is_target && !f.is_derived])));
        setTreatments(
          Object.fromEntries(
            payload
              .filter((f) => !f.is_derived && f.treatment_options.length > 0)
              .map((f) => [f.name, f.treatment_options[0]]),
          ),
        );
      } catch {
        if (!ignore) setLoadError(true);
      }
    }
    loadFeatures();
    return () => {
      ignore = true;
    };
  }, []);

  const originals = features.filter((f) => !f.is_derived);
  const derived = features.filter((f) => f.is_derived);
  const selectedCount = originals.filter((f) => !f.is_target && used[f.name]).length;
  const excludedCount = originals.filter((f) => !f.is_target && !used[f.name]).length;
  const targetCount = originals.filter((f) => f.is_target).length;
  const derivedSelectedCount = derived.filter((f) => used[f.name]).length;

  const selectAll = () =>
    setUsed(Object.fromEntries(features.map((f) => [f.name, !f.is_target])));
  const selectRecommended = () =>
    setUsed(Object.fromEntries(features.map((f) => [f.name, f.recommended])));

  const isVisible = (f: FeatureProfile) => f.is_target || !hideExcluded || used[f.name];
  const featureLabel = (name: string) => {
    const profile = features.find((f) => f.name === name);
    return `${FEATURE_LABELS[name] ?? name}(${profile?.source_column ?? name})`;
  };

  // 접힌 02 영역에 보여 줄 적용 규칙 요약 (유지가 아닌 처리 방법·추가한 파생 피처·제외한 피처)
  const ruleSummary = [
    ...originals
      .filter((f) => used[f.name] && treatments[f.name] && treatments[f.name] !== "keep")
      .map((f) => `${FEATURE_LABELS[f.name] ?? f.name}: ${TREATMENT_LABELS[treatments[f.name]] ?? treatments[f.name]}`),
    ...(derivedSelectedCount > 0 ? [`파생 피처 ${derivedSelectedCount}개 추가`] : []),
    ...(excludedCount > 0 ? [`${excludedCount}개 피처 제외`] : []),
  ].join(" · ") || "모든 피처 유지";

  // 결과 표: '변경된 행만'이면 백엔드가 알려 준 행만 보이고, 20행씩 나눠 보여 준다 (화면 표시용)
  const visibleRows = result
    ? onlyChanged
      ? result.changed_row_indexes.map((index) => result.rows[index])
      : result.rows
    : [];
  const pageCount = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
  const pageRows = visibleRows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  // 체크한 피처와 고른 처리 방법을 백엔드로 보내고, 백엔드가 돌려준 전처리 결과만 표시한다.
  async function applyPreprocess() {
    setApplying(true);
    setApplyError(null);
    try {
      const response = await fetch(apiUrl("/titanic/preprocess"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          features: features
            .filter((f) => !f.is_target && used[f.name])
            .map((f) => ({ name: f.name, treatment: treatments[f.name] ?? null })),
        }),
      });
      if (!response.ok) {
        const payload: { detail?: unknown } = await response.json().catch(() => ({}));
        throw new Error(typeof payload.detail === "string" ? payload.detail : "전처리 요청에 실패했습니다.");
      }
      const payload: PreprocessResult = await response.json();
      setResult(payload);
      setOnlyChanged(false);
      setPage(0);
      setEditing(false);
      onApplied(true);
    } catch (error) {
      setResult(null);
      onApplied(false);
      setApplyError(error instanceof Error ? error.message : "전처리 요청에 실패했습니다.");
    } finally {
      setApplying(false);
    }
  }

  const renderRow = (f: FeatureProfile) => (
    <TableRow key={f.name}>
      <TableCell>
        {f.is_target ? (
          <LockIcon aria-label="정답 컬럼은 선택할 수 없습니다" className="size-4 text-foreground/60" />
        ) : (
          <Checkbox
            checked={used[f.name] ?? false}
            onCheckedChange={(checked) => setUsed((prev) => ({ ...prev, [f.name]: checked === true }))}
            aria-label={`${FEATURE_LABELS[f.name] ?? f.name} 사용`}
          />
        )}
      </TableCell>
      <TableCell className={f.is_target ? "text-foreground/60" : undefined}>
        {FEATURE_LABELS[f.name] ?? f.name}({f.source_column})
      </TableCell>
      <TableCell>{DATA_TYPE_LABELS[f.data_type]}</TableCell>
      <TableCell>
        {SCALE_LABELS[f.scale].label}{" "}
        <span className="text-xs text-foreground/60">{SCALE_LABELS[f.scale].kind}</span>
      </TableCell>
      <TableCell>
        {f.missing_count === null ? "—" : `${f.missing_count}건 · ${f.missing_rate}%`}
      </TableCell>
      <TableCell>
        {f.outlier_count === null ? (
          "—"
        ) : (
          <>
            <p>{f.outlier_count}건</p>
            <p className="text-xs text-foreground/60">
              {f.outlier_lower} 미만 · {f.outlier_upper} 초과
            </p>
          </>
        )}
      </TableCell>
      <TableCell>
        {f.is_target ? (
          <span className="font-semibold">정답 컬럼</span>
        ) : f.treatment_options.length === 0 ? (
          (DERIVED_METHOD_LABELS[f.name] ?? "유지")
        ) : (
          <Select
            value={treatments[f.name] ?? ""}
            onValueChange={(value) => setTreatments((prev) => ({ ...prev, [f.name]: value }))}
            disabled={!used[f.name]}
          >
            <SelectTrigger aria-label={`${FEATURE_LABELS[f.name] ?? f.name} 처리 방법`} className="w-40">
              <SelectValue placeholder="방법 선택" />
            </SelectTrigger>
            <SelectContent>
              {f.treatment_options.map((option) => (
                <SelectItem key={option} value={option}>
                  {TREATMENT_LABELS[option] ?? option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </TableCell>
    </TableRow>
  );

  return (
    <div>
      {view === "rules" && (
      <>
      <h3 className="text-lg font-semibold">02 데이터 진단 및 전처리</h3>
      {!editing && result ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-y border-foreground/15 py-3">
          <p className="text-sm text-foreground/85">{ruleSummary}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
            규칙 수정
          </Button>
        </div>
      ) : (
      <>
      <p className="mt-1 text-sm text-foreground/80">
        검색 조건과 관계없이 train.csv 전체를 사용합니다. 나이와 운임은 결측값을 뺀 값 중 Q1 − 1.5 × IQR 미만 또는
        Q3 + 1.5 × IQR 초과를 이상치 후보로 표시합니다. IQR은 3사분위수와 1사분위수의 차이입니다.
      </p>

      <div className="mt-4 rounded-xl border border-foreground/15 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">측정 척도 · 명-서-등-비 (NOIR)</p>
            <p className="mt-1 text-sm text-foreground/80">
              원본에는 등간척도가 없습니다. 객실 등급은 분석 목적에 따라 순서를 반영하거나 그룹만 구분할 수 있습니다.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowScaleHelp((prev) => !prev)}
            aria-expanded={showScaleHelp}
          >
            <SlidersHorizontalIcon />
            측정 척도 설명
          </Button>
        </div>
        {showScaleHelp && (
          <ul className="mt-3 list-disc pl-5 text-sm text-foreground/80">
            {SCALE_HELP.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
      </div>

      {loadError && (
        <p role="alert" className="mt-4 text-sm text-red-500">
          백엔드에 연결할 수 없어 피처 정보를 불러오지 못했습니다.
        </p>
      )}

      {features.length > 0 && (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-foreground/80">
              원본 {originals.length}개 · <span className="font-semibold text-foreground">선택 피처 {selectedCount}개</span>{" "}
              · 제외 {excludedCount}개 · 정답 {targetCount}개
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={selectAll}>
                전체 선택
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={selectRecommended}>
                추천 선택
              </Button>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={hideExcluded} onCheckedChange={(checked) => setHideExcluded(checked === true)} />
                제외한 컬럼 숨기기
              </label>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-foreground/15">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>사용</TableHead>
                  <TableHead>컬럼</TableHead>
                  <TableHead>자료형</TableHead>
                  <TableHead>측정 척도</TableHead>
                  <TableHead>결측 건수·비율</TableHead>
                  <TableHead>이상치 후보</TableHead>
                  <TableHead>처리 방법</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {originals.filter(isVisible).map(renderRow)}
                {derived.length > 0 && (
                  <TableRow className="bg-foreground/5 hover:bg-foreground/5">
                    <TableCell colSpan={7}>
                      <span className="font-semibold">파생 피처 · {derivedSelectedCount}개 선택</span>{" "}
                      <span className="text-xs text-foreground/60">
                        체크한 파생 피처는 전처리 결과에 새 열로 추가됩니다.
                      </span>
                    </TableCell>
                  </TableRow>
                )}
                {derived.filter(isVisible).map(renderRow)}
              </TableBody>
            </Table>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-foreground/70">
              추천 선택은 승객 번호, 이름, 승차권 번호, 객실 번호를 제외합니다. 체크를 해제한 열은 학습 입력과 결과
              표에서 빠지며 원본은 유지됩니다.
            </p>
            <Button type="button" onClick={applyPreprocess} disabled={applying} className="ml-auto">
              {applying ? "전처리 중..." : "전처리 적용"}
            </Button>
          </div>

          {applyError && (
            <p role="alert" className="mt-3 text-sm text-red-500">
              {applyError}
            </p>
          )}
        </>
      )}
      </>
      )}
      </>
      )}

      {result && view === "result" && (
        <div>
          <h3 className="text-lg font-semibold">03 전처리 결과</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "처리 전", value: `${result.original_row_count}명` },
              { label: "처리 후", value: `${result.row_count}명` },
              { label: "선택 피처", value: `${result.selected_feature_count}개` },
              { label: "제외 피처", value: `${result.excluded_feature_count}개` },
            ].map((card) => (
              <div key={card.label} className="rounded-xl border border-foreground/15 p-3">
                <p className="text-sm text-foreground/85">{card.label}</p>
                <p className="mt-2 text-xl font-bold">{card.value}</p>
              </div>
            ))}
          </div>

          <details className="mt-3 rounded-xl border border-foreground/15 p-3 text-sm">
            <summary className="cursor-pointer">피처별 분석 척도 · 객실 등급은 서열척도로 적용</summary>
            <ul className="mt-2 grid gap-1 text-foreground/80 sm:grid-cols-2">
              {result.columns.map((column) => {
                const profile = features.find((f) => f.name === column);
                return (
                  <li key={column}>
                    {featureLabel(column)}: {profile ? `${SCALE_LABELS[profile.scale].label}척도` : "—"}
                  </li>
                );
              })}
            </ul>
          </details>

          <p className="mt-3 text-sm text-foreground/70">
            채운 결측값 {result.filled_missing_count}건
            {result.dropped_row_count > 0 && ` · 삭제한 행 ${result.dropped_row_count}건`}
          </p>

          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={onlyChanged ? "outline" : "default"}
              onClick={() => {
                setOnlyChanged(false);
                setPage(0);
              }}
            >
              전체 결과
            </Button>
            <Button
              type="button"
              size="sm"
              variant={onlyChanged ? "default" : "outline"}
              onClick={() => {
                setOnlyChanged(true);
                setPage(0);
              }}
            >
              변경된 행만
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p>
              {visibleRows.length}명 · {page + 1} / {pageCount} 페이지
            </p>
            <p className="text-foreground/60">↔ 좌우로 스크롤해 모든 열을 확인하세요.</p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                이전
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= pageCount - 1}
                onClick={() => setPage(page + 1)}
              >
                다음
              </Button>
            </div>
          </div>

          <div className="mt-2 rounded-xl border border-foreground/15">
            <Table>
              <TableHeader>
                <TableRow>
                  {result.columns.map((column) => (
                    <TableHead key={column}>{featureLabel(column)}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((row, index) => (
                  <TableRow key={page * PAGE_SIZE + index}>
                    {result.columns.map((column) => (
                      <TableCell key={column} className={column === "name" ? "min-w-48 whitespace-normal" : undefined}>
                        {row[column] ?? <span className="text-foreground/50">결측</span>}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
