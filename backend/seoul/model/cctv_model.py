from pathlib import Path

import pandas as pd


class CCTVModel:
    def __init__(self, path: Path):
        self.path = path

    def get_cctv_counts(self) -> pd.DataFrame:
        """구별 2025년 CCTV 개수 (district, cctv_count)"""
        # 제목 2줄 다음인 3번째 줄이 열 이름이다
        cctv = pd.read_excel(self.path, header=2, usecols=["순번", "구분", "2025년"])
        # 합계(계) 행은 순번이, 아래쪽 안내문 행은 구분이 비어 있어 함께 제거된다
        cctv = cctv.dropna(subset=["순번", "구분"])
        cctv = cctv[["구분", "2025년"]].rename(
            columns={"구분": "district", "2025년": "cctv_count"}
        )
        return cctv.astype({"cctv_count": int}).reset_index(drop=True)
