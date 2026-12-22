from typing import Literal

from pydantic import BaseModel, Field, model_validator

DISTRICT_COUNT = 25  # 서울시 자치구 수

# strategy 폴더의 배분 전략과 같은 이름
StrategyName = Literal["equal", "proportional", "weighted", "greedy", "integer_programming"]


class AllocationConditionRequest(BaseModel):
    """시뮬레이션 설정 화면에서 보낸 배분 조건 (POST /seoul/allocation/conditions 요청 본문)"""
    year: int = Field(ge=2000, le=2100)                # 배분 연도
    total_cctv: int = Field(gt=0)                      # 신규 설치 목표(대)
    minimum_per_district: int = Field(ge=0)            # 자치구별 최소(대)
    maximum_per_district: int = Field(gt=0)            # 자치구별 최대(대)
    strategy: StrategyName                             # 배분 전략

    @model_validator(mode="after")
    def check_range(self) -> "AllocationConditionRequest":
        if self.minimum_per_district > self.maximum_per_district:
            raise ValueError("자치구별 최소는 최대보다 클 수 없습니다.")
        if self.minimum_per_district * DISTRICT_COUNT > self.total_cctv:
            raise ValueError("25개 구에 최소 대수를 주면 신규 설치 목표를 넘습니다.")
        if self.maximum_per_district * DISTRICT_COUNT < self.total_cctv:
            raise ValueError("25개 구에 최대 대수를 줘도 신규 설치 목표에 못 미칩니다.")
        return self


class AllocationConditionResponse(BaseModel):
    """AllocationRequest 프로퍼티에 넣은 배분 조건 (POST /seoul/allocation/conditions 응답)"""
    year: int
    total_cctv: int
    minimum_per_district: int
    maximum_per_district: int
    strategy: StrategyName
    district_count: int


class AllocationRequest:
    """배분 조건 하나. 요청 본문의 값을 프로퍼티로 담는다."""

    def __init__(self):
        self._year: int | None = None
        self._total_cctv: int | None = None
        self._minimum_per_district: int | None = None
        self._maximum_per_district: int | None = None
        self._strategy: str | None = None

    @property
    def year(self) -> int | None:
        return self._year

    @year.setter
    def year(self, year: int) -> None:
        self._year = year

    @property
    def total_cctv(self) -> int | None:
        return self._total_cctv

    @total_cctv.setter
    def total_cctv(self, total_cctv: int) -> None:
        self._total_cctv = total_cctv

    @property
    def minimum_per_district(self) -> int | None:
        return self._minimum_per_district

    @minimum_per_district.setter
    def minimum_per_district(self, minimum_per_district: int) -> None:
        self._minimum_per_district = minimum_per_district

    @property
    def maximum_per_district(self) -> int | None:
        return self._maximum_per_district

    @maximum_per_district.setter
    def maximum_per_district(self, maximum_per_district: int) -> None:
        self._maximum_per_district = maximum_per_district

    @property
    def strategy(self) -> str | None:
        return self._strategy

    @strategy.setter
    def strategy(self, strategy: str) -> None:
        self._strategy = strategy
