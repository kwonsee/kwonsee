from pathlib import Path

import pandas as pd

from ...domain.model.cctv_model import CCTVModel
from ...domain.model.crime_model import crimeModel

CCTV_PATH = Path(__file__).resolve().parents[2] / "data" / "cctv.xlsx"
CRIME_PATH = Path(__file__).resolve().parents[2] / "data" / "crime.csv"


class CCTVSerice:
    def __init__(self):
        pass

    def get_cctv_crime_counts(self) -> pd.DataFrame:
        """구별 CCTV 개수(2025년)와 5대 범죄 전체의 발생·검거 건수(2021년)"""
        crime = crimeModel(CRIME_PATH).get_crime_counts()
        crime_totals = pd.DataFrame(
            {
                "district": crime["district"],
                "crime_occurrence_count": crime.filter(like="_occurrence_count").sum(axis=1),
                "crime_arrest_count": crime.filter(like="_arrest_count").sum(axis=1),
            }
        )
        # validate: 구가 중복되면 잘못 합치지 않고 오류를 낸다
        return CCTVModel(CCTV_PATH).get_cctv_counts().merge(
            crime_totals, on="district", validate="one_to_one"
        )
