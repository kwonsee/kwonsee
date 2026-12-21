from pathlib import Path

import pandas as pd

# 범죄별(crmn) 값 → 열 이름 앞부분
CRIME_NAMES = {
    "살인": "murder",
    "강도": "robbery",
    "강간·강제추행": "sexual_assault",
    "절도": "theft",
    "폭력": "violence",
}


class crimeModel:
    def __init__(self, path: Path):
        self.path = path

    def get_crime_counts(self) -> pd.DataFrame:
        """구별 2021년 5대 범죄의 발생 건수(*_occurrence_count)와 검거 건수(*_arrest_count)"""
        # 첫 줄은 한글 제목이라 건너뛰고, 둘째 줄의 영문 열 이름을 쓴다
        crime = pd.read_csv(self.path, skiprows=[0])
        crime = crime[crime["yr"] == 2021].rename(columns={"signgu": "district"})
        crime = crime.pivot(
            index="district", columns="crmn", values=["ocrn_cnt", "arst_cnt"]
        )

        columns = {}
        for crime_name, prefix in CRIME_NAMES.items():
            columns[f"{prefix}_occurrence_count"] = crime[("ocrn_cnt", crime_name)]
            columns[f"{prefix}_arrest_count"] = crime[("arst_cnt", crime_name)]
        return pd.DataFrame(columns).astype(int).reset_index()
