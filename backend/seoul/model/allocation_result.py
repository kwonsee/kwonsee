from pydantic import BaseModel

from .allocation_request import StrategyName


class DistrictAllocation(BaseModel):
    """구 하나의 배분 결과 (배분 대수가 많은 순서 = 순위)"""
    district: str
    cctv_count: int                # 현재 CCTV(대, 2025년 누적)
    allocated_count: int           # 신규 배분(대)
    allocated_level: int           # 신규 배분 5분위 (1 낮음 ~ 5 높음, 같은 대수는 같은 단계)
    crime_arrest_rate: float       # 현재 검거율(%, 2021년 5대 범죄)
    expected_arrest_rate: float    # 신규 배분 후 예상 검거율(%)


class AllocationResult(BaseModel):
    """예상 검거율을 극대화하는 구별 배분 결과 (POST /seoul/allocation 응답)"""
    year: int
    total_cctv: int
    minimum_per_district: int
    maximum_per_district: int
    strategy: StrategyName
    seoul_arrest_rate: float           # 서울 현재 검거율(%)
    expected_seoul_arrest_rate: float  # 서울 예상 검거율(%)
    allocations: list[DistrictAllocation]
