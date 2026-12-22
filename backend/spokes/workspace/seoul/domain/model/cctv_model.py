from pathlib import Path

import pandas as pd


class CCTVModel:
    def __init__(self, path: Path):
        self.path = path

    def get_cctv_counts(self, year: int = 2025) -> pd.DataFrame:
        """구별 year 년 CCTV 누적 개수 (district, cctv_count). 기본은 2025년"""
        year_column = f"{year}년"
        # 제목 2줄 다음인 3번째 줄이 열 이름이다
        cctv = pd.read_excel(self.path, header=2, usecols=["순번", "구분", year_column])
        # 합계(계) 행은 순번이, 아래쪽 안내문 행은 구분이 비어 있어 함께 제거된다
        cctv = cctv.dropna(subset=["순번", "구분"])
        cctv = cctv[["구분", year_column]].rename(
            columns={"구분": "district", year_column: "cctv_count"}
        )
        return cctv.astype({"cctv_count": int}).reset_index(drop=True)
