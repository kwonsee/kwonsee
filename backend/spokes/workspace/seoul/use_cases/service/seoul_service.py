import heapq
import math
from pathlib import Path

import numpy as np

from ...domain.builder.allocation_builder import AllocationBuilder
from ...domain.model.allocation_request import (
    AllocationConditionRequest,
    AllocationRequest,
)
from ...domain.model.allocation_result import AllocationResult, DistrictAllocation
from ...domain.model.cctv_model import CCTVModel
from ...domain.model.crime_model import crimeModel
from ...domain.model.population_model import PopulationModel
from ...domain.model.seoul_model import SeoulStateRequest, SeoulStateResponse

DATA_PATH = Path(__file__).resolve().parents[2] / "data"
CCTV_PATH = DATA_PATH / "cctv.xlsx"
CRIME_PATH = DATA_PATH / "crime.csv"
POPULATION_PATH = DATA_PATH / "population.csv"


def _marginal_gain(occurrence: int, base_cctv: int, allocated: int) -> float:
    """CCTV 1대를 더 줄 때 서울 예상 검거 건수가 늘어나는 정도 (기울기 b 는 모든 구에 같아 생략).

    구의 예상 검거율 = 현재 검거율 + b × ln(배분 후 CCTV 밀도 / 현재 CCTV 밀도)
                     = 현재 검거율 + b × ln(1 + 신규 / 현재 CCTV)   (인구는 그대로라 약분된다)
    서울 예상 검거율은 구별 발생 건수로 가중한 평균이므로 1대의 효과는 발생 건수 × ln 증가분이다.
    """
    return occurrence * (math.log1p((allocated + 1) / base_cctv) - math.log1p(allocated / base_cctv))


class SeoulService:
    def __init__(self):
        pass

    def update_state(self, request: SeoulStateRequest) -> SeoulStateResponse:
        """요청 본문을 AllocationBuilder 로 SeoulModel 프로퍼티에 넣고, 넣은 값을 돌려준다."""
        seoul_model = (
            AllocationBuilder()
            .set_district(request.district.strip())
            .set_cctv_count(request.cctv_count)
            .set_crime_occurrence_count(request.crime_occurrence_count)
            .set_crime_arrest_count(request.crime_arrest_count)
            .set_population_count(request.population_count)
            .build()
        )
        return SeoulStateResponse(
            district=seoul_model.district,
            cctv_count=seoul_model.cctv_count,
            crime_occurrence_count=seoul_model.crime_occurrence_count,
            crime_arrest_count=seoul_model.crime_arrest_count,
            population_count=seoul_model.population_count,
        )

    def optimize_allocation(self, request: AllocationConditionRequest) -> AllocationResult:
        """전송된 배분 조건을 AllocationRequest 프로퍼티에 넣고, 서울 예상 검거율이 가장 높아지는 구별 배분 대수를 계산한다.

        가정: 검거율은 인구 1천 명당 CCTV 대수의 로그에 비례해 늘어난다.
              기울기 b 는 25개 구의 검거율(2021)을 ln(인구 1천 명당 CCTV, 2025)로 회귀해 구한다 (실습용 추정).
        제약: 구별 최소 ≤ 배분 ≤ 구별 최대, 배분 합 = 신규 설치 목표.
        구별 효과가 오목하고 서로 독립이므로, 1대씩 한계 효과가 가장 큰 구에 주는 방법이 정확한 최적해다.
        """
        condition = AllocationRequest()
        condition.year = request.year
        condition.total_cctv = request.total_cctv
        condition.minimum_per_district = request.minimum_per_district
        condition.maximum_per_district = request.maximum_per_district
        condition.strategy = request.strategy

        districts = (
            crimeModel(CRIME_PATH).get_crime_counts()
            .merge(CCTVModel(CCTV_PATH).get_cctv_counts(), on="district", validate="one_to_one")
            .merge(PopulationModel(POPULATION_PATH).get_population_counts(), on="district", validate="one_to_one")
        )
        districts["occurrence"] = districts.filter(like="_occurrence_count").sum(axis=1)
        districts["arrest"] = districts.filter(like="_arrest_count").sum(axis=1)
        districts["arrest_rate"] = districts["arrest"] / districts["occurrence"] * 100
        cctv_per_1k = districts["cctv_count"] / districts["population_count"] * 1_000
        slope = float(np.polyfit(np.log(cctv_per_1k), districts["arrest_rate"], 1)[0])

        rows = districts.to_dict("records")
        allocated = {row["district"]: condition.minimum_per_district for row in rows}
        base = {row["district"]: (row["occurrence"], row["cctv_count"]) for row in rows}
        heap = [
            (-_marginal_gain(*base[district], count), district)
            for district, count in allocated.items()
            if count < condition.maximum_per_district
        ]
        heapq.heapify(heap)
        remaining = condition.total_cctv - condition.minimum_per_district * len(rows)
        while remaining > 0 and heap:
            _, district = heapq.heappop(heap)
            allocated[district] += 1
            remaining -= 1
            if allocated[district] < condition.maximum_per_district:
                heapq.heappush(heap, (-_marginal_gain(*base[district], allocated[district]), district))

        districts["allocated_count"] = districts["district"].map(allocated)
        districts["expected_arrest_rate"] = districts["arrest_rate"] + slope * np.log1p(
            districts["allocated_count"] / districts["cctv_count"]
        )
        # 5분위: 같은 대수는 같은 단계, 가장 많이 받은 구는 5단계
        districts["allocated_level"] = (districts["allocated_count"].rank(method="max").astype(int) - 1) // 5 + 1
        total_occurrence = districts["occurrence"].sum()
        seoul_arrest_rate = districts["arrest"].sum() / total_occurrence * 100
        expected_seoul_arrest_rate = (districts["expected_arrest_rate"] * districts["occurrence"]).sum() / total_occurrence

        allocations = [
            DistrictAllocation(
                district=row["district"],
                cctv_count=int(row["cctv_count"]),
                allocated_count=int(row["allocated_count"]),
                allocated_level=int(row["allocated_level"]),
                crime_arrest_rate=round(float(row["arrest_rate"]), 2),
                expected_arrest_rate=round(float(row["expected_arrest_rate"]), 2),
            )
            for row in districts.to_dict("records")
        ]
        allocations.sort(key=lambda item: (-item.allocated_count, item.district))
        return AllocationResult(
            year=condition.year,
            total_cctv=condition.total_cctv,
            minimum_per_district=condition.minimum_per_district,
            maximum_per_district=condition.maximum_per_district,
            strategy=condition.strategy,
            seoul_arrest_rate=round(float(seoul_arrest_rate), 2),
            expected_seoul_arrest_rate=round(float(expected_seoul_arrest_rate), 2),
            allocations=allocations,
        )
