from ..model.seoul_model import SeoulModel


class AllocationBuilder:
    """SeoulModel(merge.csv 한 행)을 단계별로 조립하는 빌더.

    model = (
        AllocationBuilder()
        .set_district("강남구")
        .set_cctv_count(7364)
        .set_crime_occurrence_count(6146)
        .set_crime_arrest_count(4397)
        .set_population_count(562508)
        .set_police_station_1(37.5094352, 127.0669578)
        .build()
    )
    """

    def __init__(self):
        self._seoul_model = SeoulModel()

    def set_district(self, district: str) -> "AllocationBuilder":
        self._seoul_model.district = district
        return self

    def set_cctv_count(self, cctv_count: int) -> "AllocationBuilder":
        self._seoul_model.cctv_count = cctv_count
        return self

    def set_crime_occurrence_count(self, crime_occurrence_count: int) -> "AllocationBuilder":
        self._seoul_model.crime_occurrence_count = crime_occurrence_count
        return self

    def set_crime_arrest_count(self, crime_arrest_count: int) -> "AllocationBuilder":
        self._seoul_model.crime_arrest_count = crime_arrest_count
        return self

    def set_population_count(self, population_count: int) -> "AllocationBuilder":
        self._seoul_model.population_count = population_count
        return self

    def set_police_station_1(self, latitude_1: float | None, longitude_1: float | None) -> "AllocationBuilder":
        self._seoul_model.latitude_1 = latitude_1
        self._seoul_model.longitude_1 = longitude_1
        return self

    def set_police_station_2(self, latitude_2: float | None, longitude_2: float | None) -> "AllocationBuilder":
        self._seoul_model.latitude_2 = latitude_2
        self._seoul_model.longitude_2 = longitude_2
        return self

    def build(self) -> SeoulModel:
        # 구 이름과 네 가지 수치는 필수다. 경찰서 좌표는 없는 구가 있어 선택이다.
        required_fields = [
            "district",
            "cctv_count",
            "crime_occurrence_count",
            "crime_arrest_count",
            "population_count",
        ]
        missing_fields = [name for name in required_fields if getattr(self._seoul_model, name) is None]
        if missing_fields:
            raise ValueError(f"필수 값이 없습니다: {', '.join(missing_fields)}")
        return self._seoul_model
