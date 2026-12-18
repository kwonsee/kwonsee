from pydantic import BaseModel, Field


class SeoulStateRequest(BaseModel):
    """지도 상세 카드에서 막대로 바꾼 값 (POST /seoul/state 요청 본문)"""
    district: str = Field(min_length=1)
    cctv_count: int = Field(ge=0)
    crime_occurrence_count: int = Field(ge=0)
    crime_arrest_count: int = Field(ge=0)
    population_count: int = Field(ge=0)


class SeoulStateResponse(BaseModel):
    """SeoulModel 프로퍼티에 넣은 값 (POST /seoul/state 응답)"""
    district: str
    cctv_count: int
    crime_occurrence_count: int
    crime_arrest_count: int
    population_count: int


class SeoulModel:
    """merge.csv 한 행 (구 하나). 열 이름은 merge.csv 둘째 줄의 영문 이름과 같다."""

    def __init__(self):
        self._district: str | None = None                # 구
        self._cctv_count: int | None = None              # CCTV 개수 (2025)
        self._crime_occurrence_count: int | None = None  # 5대 범죄 발생 건수 합계 (2021)
        self._crime_arrest_count: int | None = None      # 5대 범죄 검거 건수 합계 (2021)
        self._population_count: int | None = None        # 인구수 (2025)
        self._latitude_1: float | None = None            # 경찰서1 위도
        self._longitude_1: float | None = None           # 경찰서1 경도
        self._latitude_2: float | None = None            # 경찰서2 위도 (경찰서가 하나인 구는 None)
        self._longitude_2: float | None = None           # 경찰서2 경도 (경찰서가 하나인 구는 None)

    @property
    def district(self) -> str | None:
        return self._district

    @district.setter
    def district(self, district: str) -> None:
        self._district = district

    @property
    def cctv_count(self) -> int | None:
        return self._cctv_count

    @cctv_count.setter
    def cctv_count(self, cctv_count: int) -> None:
        self._cctv_count = cctv_count

    @property
    def crime_occurrence_count(self) -> int | None:
        return self._crime_occurrence_count

    @crime_occurrence_count.setter
    def crime_occurrence_count(self, crime_occurrence_count: int) -> None:
        self._crime_occurrence_count = crime_occurrence_count

    @property
    def crime_arrest_count(self) -> int | None:
        return self._crime_arrest_count

    @crime_arrest_count.setter
    def crime_arrest_count(self, crime_arrest_count: int) -> None:
        self._crime_arrest_count = crime_arrest_count

    @property
    def population_count(self) -> int | None:
        return self._population_count

    @population_count.setter
    def population_count(self, population_count: int) -> None:
        self._population_count = population_count

    @property
    def latitude_1(self) -> float | None:
        return self._latitude_1

    @latitude_1.setter
    def latitude_1(self, latitude_1: float | None) -> None:
        self._latitude_1 = latitude_1

    @property
    def longitude_1(self) -> float | None:
        return self._longitude_1

    @longitude_1.setter
    def longitude_1(self, longitude_1: float | None) -> None:
        self._longitude_1 = longitude_1

    @property
    def latitude_2(self) -> float | None:
        return self._latitude_2

    @latitude_2.setter
    def latitude_2(self, latitude_2: float | None) -> None:
        self._latitude_2 = latitude_2

    @property
    def longitude_2(self) -> float | None:
        return self._longitude_2

    @longitude_2.setter
    def longitude_2(self, longitude_2: float | None) -> None:
        self._longitude_2 = longitude_2
