import io
import threading
from functools import cache
from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # 화면 없이 그림 파일만 만든다

import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

from ...domain.model.analysis_model import SeoulChart
from ...domain.model.cctv_model import CCTVModel
from ...domain.model.crime_model import CRIME_NAMES, crimeModel
from ...domain.model.population_model import PopulationModel

DATA_PATH = Path(__file__).resolve().parents[2] / "data"
CRIME_PATH = DATA_PATH / "crime.csv"
CCTV_PATH = DATA_PATH / "cctv.xlsx"
POPULATION_PATH = DATA_PATH / "population.csv"

# 열 이름 앞부분 → 화면에 쓰는 범죄 이름
CRIME_LABELS = {prefix: name for name, prefix in CRIME_NAMES.items()}
HEATMAP_ORDER = ["sexual_assault", "robbery", "murder", "theft", "violence"]
# 범죄 자료가 2021년까지 있어 CCTV·인구도 2021년으로 맞춘다 (04 데이터 진단 및 전처리)
ANALYSIS_YEAR = 2021
DPI = 100

# 한글 글꼴: Windows(맑은 고딕) → macOS → Linux(나눔고딕) 순서로 찾는다
plt.rcParams["font.family"] = ["Malgun Gothic", "AppleGothic", "NanumGothic", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False
sns.set_theme(style="ticks", font=plt.rcParams["font.family"][0], rc={"axes.unicode_minus": False})

# pyplot 은 여러 요청이 동시에 그리면 섞이므로 한 번에 하나만 그린다
_draw_lock = threading.Lock()


def _load_districts() -> pd.DataFrame:
    """구별 유형별 발생·검거 건수, CCTV 누적 대수, 인구수 (모두 ANALYSIS_YEAR 기준)"""
    crime = crimeModel(CRIME_PATH).get_crime_counts()
    districts = (
        crime.merge(CCTVModel(CCTV_PATH).get_cctv_counts(ANALYSIS_YEAR), on="district", validate="one_to_one")
        .merge(
            PopulationModel(POPULATION_PATH).get_population_counts(ANALYSIS_YEAR),
            on="district",
            validate="one_to_one",
        )
    )
    districts["crime_occurrence_count"] = districts.filter(like="_occurrence_count").sum(axis=1)
    districts["crime_arrest_count"] = districts.filter(like="_arrest_count").sum(axis=1)
    districts["arrest_rate"] = districts["crime_arrest_count"] / districts["crime_occurrence_count"] * 100
    districts["crime_per_10k"] = districts["crime_occurrence_count"] / districts["population_count"] * 10_000
    districts["cctv_per_1k"] = districts["cctv_count"] / districts["population_count"] * 1_000
    for prefix in CRIME_LABELS:
        occurrence = districts[f"{prefix}_occurrence_count"]
        # 발생 지수: 해당 유형의 25개 구 최댓값을 1로 둔 값
        districts[f"{prefix}_index"] = occurrence / occurrence.max()
        # 유형별 검거율(%). 발생이 0건이면 계산하지 않는다
        districts[f"{prefix}_arrest_rate"] = (
            districts[f"{prefix}_arrest_count"] / occurrence.where(occurrence > 0) * 100
        )
    return districts.set_index("district")


def _correlation(left: pd.Series, right: pd.Series) -> float:
    return float(left.corr(right))


def _figure_png(figure: plt.Figure) -> tuple[bytes, int, int]:
    buffer = io.BytesIO()
    figure.savefig(buffer, format="png", dpi=DPI, bbox_inches="tight")
    plt.close(figure)
    image = buffer.getvalue()
    # PNG 머리글(IHDR)에서 너비·높이를 읽는다
    width = int.from_bytes(image[16:20], "big")
    height = int.from_bytes(image[20:24], "big")
    return image, width, height


def _crime_type_relation(districts: pd.DataFrame) -> tuple[plt.Figure, str]:
    columns = {"robbery_index": "강도", "murder_index": "살인", "violence_index": "폭력"}
    frame = districts[list(columns)].rename(columns=columns)
    names = list(frame.columns)
    # 대각선: 지수 분포(자치구 수), 나머지: 두 유형의 산점도와 회귀선
    figure, axes = plt.subplots(len(names), len(names), figsize=(7, 7))
    for row, y_name in enumerate(names):
        for column, x_name in enumerate(names):
            ax = axes[row][column]
            if row == column:
                sns.histplot(frame[x_name], ax=ax)
                ax.set_ylabel("자치구 수")
            else:
                sns.regplot(data=frame, x=x_name, y=y_name, ax=ax, scatter_kws={"s": 14})
                r = _correlation(frame[x_name], frame[y_name])
                ax.text(0.05, 0.88, f"r = {r:+.2f}", transform=ax.transAxes)
            ax.set_xlabel(x_name)
            if row != column:
                ax.set_ylabel(y_name)
    figure.tight_layout()
    r = _correlation(frame["강도"], frame["폭력"])
    description = (
        "강도·살인·폭력의 발생 지수를 비교합니다. 대각선은 구별 지수의 분포이고 나머지는 두 유형의 관계입니다. "
        f"강도와 폭력의 상관계수는 {r:+.2f}입니다."
    )
    return figure, description


POPULATION_CCTV = [("population_count", "인구수"), ("cctv_count", "CCTV")]


def _scatter_grid(
    districts: pd.DataFrame,
    rows: list[tuple[str, str]],
    columns: list[tuple[str, str]],
    figsize: tuple[float, float],
    r_as_title: bool = False,
) -> tuple[plt.Figure, dict[tuple[str, str], float]]:
    """rows(y) × columns(x) 산점도와 회귀선(음영은 95% 신뢰구간). (y, x) → 상관계수를 함께 돌려준다."""
    figure, axes = plt.subplots(len(rows), len(columns), figsize=figsize, squeeze=False)
    correlations = {}
    for row, (y_column, y_label) in enumerate(rows):
        for column, (x_column, x_label) in enumerate(columns):
            ax = axes[row][column]
            sns.regplot(data=districts, x=x_column, y=y_column, ax=ax, scatter_kws={"s": 16})
            r = _correlation(districts[x_column], districts[y_column])
            correlations[(y_column, x_column)] = r
            if r_as_title:
                ax.set_title(f"r = {r:+.2f}")
            else:
                ax.text(0.05, 0.9, f"r = {r:+.2f}", transform=ax.transAxes)
            ax.set_xlabel(x_label)
            ax.set_ylabel(y_label)
    figure.tight_layout()
    return figure, correlations


def _population_cctv_occurrence(districts: pd.DataFrame) -> tuple[plt.Figure, str]:
    rows = [("murder_index", "살인"), ("robbery_index", "강도")]
    figure, r = _scatter_grid(districts, rows, POPULATION_CCTV, (7.5, 7))
    description = (
        "살인과 강도의 발생 지수를 인구수, CCTV 대수와 비교합니다. "
        f"강도 발생 지수와의 상관계수는 인구 {r[('robbery_index', 'population_count')]:+.2f}, "
        f"CCTV 대수 {r[('robbery_index', 'cctv_count')]:+.2f}입니다."
    )
    return figure, description


def _population_cctv_arrest_rate(districts: pd.DataFrame) -> tuple[plt.Figure, str]:
    rows = [("murder_arrest_rate", "살인검거율"), ("violence_arrest_rate", "폭력검거율")]
    figure, r = _scatter_grid(districts, rows, POPULATION_CCTV, (7.5, 7))
    murder_cctv_r = r[("murder_arrest_rate", "cctv_count")]
    description = (
        "살인·폭력 검거율(%)과 인구수, CCTV 대수를 비교합니다. "
        f"CCTV 대수와 살인 검거율의 상관계수는 {murder_cctv_r:+.2f}"
        + ("로 선형 관계가 거의 보이지 않습니다." if abs(murder_cctv_r) < 0.1 else "입니다.")
    )
    return figure, description


def _population_adjustment(districts: pd.DataFrame) -> tuple[plt.Figure, str]:
    # 보정 전: CCTV 대수 vs 발생 건수 / 보정 후: 인구 1천 명당 CCTV vs 인구 1만 명당 발생
    figure, axes = plt.subplots(1, 2, figsize=(9, 3.8))
    pairs = [
        ("cctv_count", "CCTV (대)", "crime_occurrence_count", "발생 건수"),
        ("cctv_per_1k", "인구 1천 명당 CCTV (대)", "crime_per_10k", "인구 1만 명당 범죄 건수"),
    ]
    correlations = []
    for ax, (x_column, x_label, y_column, y_label) in zip(axes, pairs):
        sns.regplot(data=districts, x=x_column, y=y_column, ax=ax, scatter_kws={"s": 16})
        r = _correlation(districts[x_column], districts[y_column])
        correlations.append(r)
        ax.set_title(f"r = {r:+.2f}")
        ax.set_xlabel(x_label)
        ax.set_ylabel(y_label)
    figure.tight_layout()
    description = (
        f"CCTV 대수와 5대 범죄 발생 건수의 상관계수는 {correlations[0]:+.2f}입니다. "
        f"인구 1천 명당 CCTV 대수와 1만 명당 범죄 발생 건수로 바꾸면 {correlations[1]:+.2f}입니다."
    )
    return figure, description


def _heatmap(frame: pd.DataFrame, colorbar_label: str, value_format: str, vmax: float, cmap: str) -> plt.Figure:
    figure, ax = plt.subplots(figsize=(7.5, 9))
    sns.heatmap(
        frame, annot=True, fmt=value_format, cmap=cmap, vmin=0, vmax=vmax,
        linewidths=0.5, linecolor="white", cbar_kws={"label": colorbar_label}, ax=ax,
    )
    ax.set_xlabel("")
    ax.set_ylabel("")
    ax.tick_params(axis="y", rotation=0)
    figure.tight_layout()
    return figure


def _arrest_rate_heatmap(districts: pd.DataFrame) -> tuple[plt.Figure, str]:
    ordered = districts.sort_values("arrest_rate", ascending=False)
    frame = ordered[[f"{prefix}_arrest_rate" for prefix in HEATMAP_ORDER]]
    frame.columns = [CRIME_LABELS[prefix] for prefix in HEATMAP_ORDER]
    figure = _heatmap(frame, "검거율 (%)", ".1f", 100, "rocket")
    over_count = int((frame > 100).sum().sum())
    description = (
        "전체 검거율 순으로 정렬했습니다. 단위는 %이며 색상은 100%에서 가장 밝아집니다. "
        f"100%를 넘는 {over_count}개 셀도 수치는 그대로 표시합니다."
    )
    return figure, description


def _occurrence_index_heatmap(districts: pd.DataFrame) -> tuple[plt.Figure, str]:
    frame = districts[[f"{prefix}_index" for prefix in HEATMAP_ORDER]].copy()
    frame.columns = [CRIME_LABELS[prefix] for prefix in HEATMAP_ORDER]
    # 종합: 다섯 지수의 단순 평균. 큰 구부터 정렬한다
    frame["종합"] = frame.mean(axis=1)
    frame = frame.sort_values("종합", ascending=False)
    figure = _heatmap(frame, "상대 발생 지수", ".2f", 1, "rocket")
    description = (
        "유형별 최댓값을 1로 두고 밝을수록 발생 건수가 많게 표시했습니다. "
        "종합은 다섯 지수의 단순 평균이며 이 값이 큰 구부터 정렬했습니다."
    )
    return figure, description


# chart_id → (탭, 버튼 이름, 그리는 함수)
CHARTS = {
    "crime_type_relation": ("crime_correlation", "범죄 유형 간 관계", _crime_type_relation),
    "population_cctv_occurrence": ("crime_correlation", "인구·CCTV와 발생", _population_cctv_occurrence),
    "population_cctv_arrest_rate": ("crime_correlation", "인구·CCTV와 검거율", _population_cctv_arrest_rate),
    "population_adjustment": ("crime_correlation", "인구 보정 전후", _population_adjustment),
    "arrest_rate_heatmap": ("type_heatmap", "유형별 검거율", _arrest_rate_heatmap),
    "occurrence_index_heatmap": ("type_heatmap", "유형별 발생 지수", _occurrence_index_heatmap),
}


@cache
def _render(chart_id: str) -> tuple[bytes, int, int, str]:
    """그림과 설명을 한 번만 만들고 다시 쓴다 (원본 자료가 바뀌지 않으므로)."""
    with _draw_lock:
        figure, description = CHARTS[chart_id][2](_load_districts())
        image, width, height = _figure_png(figure)
    return image, width, height, description


class AnalysisService:
    def __init__(self):
        pass

    def get_charts(self) -> list[SeoulChart]:
        charts = []
        for chart_id, (group, label, _) in CHARTS.items():
            _, width, height, description = _render(chart_id)
            charts.append(
                SeoulChart(
                    chart_id=chart_id,
                    group=group,
                    label=label,
                    description=description,
                    image_path=f"/seoul/charts/{chart_id}.png",
                    width=width,
                    height=height,
                )
            )
        return charts

    def get_chart_image(self, chart_id: str) -> bytes | None:
        """없는 chart_id 면 None"""
        if chart_id not in CHARTS:
            return None
        return _render(chart_id)[0]
