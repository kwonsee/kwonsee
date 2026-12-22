from pathlib import Path

from ...domain.model.district_model import DistrictModel, SeoulDistrict
from ...domain.model.population_model import PopulationModel
from .cctv_service import CCTVSerice

DATA_PATH = Path(__file__).resolve().parents[2] / "data"
POPULATION_PATH = DATA_PATH / "population.csv"
BOUNDARY_PATH = DATA_PATH / "geo_data" / "seoul.json"

# 값 열 → 5분위 열
LEVEL_COLUMNS = {
    "crime_occurrence_count": "crime_occurrence_level",
    "crime_per_10k": "crime_per_10k_level",
    "crime_arrest_count": "crime_arrest_level",
    "cctv_count": "cctv_level",
    "population_count": "population_level",
}


class DistrictService:
    def get_districts(self) -> list[SeoulDistrict]:
        """구별 범죄·CCTV·인구 지표와 5분위, 지도 경계"""
        districts = CCTVSerice().get_cctv_crime_counts().merge(
            PopulationModel(POPULATION_PATH).get_population_counts(),
            on="district",
            validate="one_to_one",
        )
        districts["crime_per_10k"] = (
            districts["crime_occurrence_count"] / districts["population_count"] * 10_000
        )
        for column, level_column in LEVEL_COLUMNS.items():
            # 값이 낮은 구부터 5개씩 1~5로 나눈다
            rank = districts[column].rank(method="first").astype(int)
            districts[level_column] = (rank - 1) // 5 + 1
        districts["crime_per_10k"] = districts["crime_per_10k"].round(1)

        boundaries = DistrictModel(BOUNDARY_PATH).get_boundaries()
        return [
            SeoulDistrict(boundary=boundaries[row["district"]], **row)
            for row in districts.sort_values("district").to_dict("records")
        ]
