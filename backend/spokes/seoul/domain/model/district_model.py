import json
from pathlib import Path

from pydantic import BaseModel


class SeoulDistrict(BaseModel):
    # 구 하나의 지도 정보 (GET /seoul/districts). *_level 은 25개 구를 5개씩 나눈 5분위 (1 낮음 ~ 5 높음)
    district: str
    boundary: list[tuple[float, float]]  # 구 경계 [경도, 위도]
    crime_occurrence_count: int          # 5대 범죄 발생 건수 (2021년)
    crime_occurrence_level: int
    crime_per_10k: float                 # 인구 1만 명당 범죄 (2021년 범죄 ÷ 2025년 인구)
    crime_per_10k_level: int
    crime_arrest_count: int              # 5대 범죄 검거 건수 (2021년)
    crime_arrest_level: int
    cctv_count: int                      # CCTV 수 (2025년)
    cctv_level: int
    population_count: int                # 인구수 (2025년)
    population_level: int


class DistrictModel:
    def __init__(self, path: Path):
        self.path = path

    def get_boundaries(self) -> dict[str, list[tuple[float, float]]]:
        """구 이름별 경계 좌표. 자료: 통계청(KOSTAT) 2013년 경계, github.com/southkorea/southkorea-maps"""
        geo = json.loads(self.path.read_text(encoding="utf-8-sig"))
        return {
            feature["properties"]["name"]: feature["geometry"]["coordinates"][0]
            for feature in geo["features"]
        }
