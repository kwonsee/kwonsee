from pathlib import Path

import pandas as pd


class PopulationModel:
    def __init__(self, path: Path):
        self.path = path

    def get_population_counts(self) -> pd.DataFrame:
        """구별 2025년 인구수 (district, population_count)"""
        # 첫 줄은 한글 제목이라 건너뛰고, 둘째 줄의 영문 열 이름을 쓴다
        population = pd.read_csv(self.path, skiprows=[0])
        # 2025년만 남기고 서울시 합계(계) 행은 제거한다
        population = population[
            (population["stats_yr"] == 2025) & (population["sigungu_nm"] != "계")
        ]
        population = population[["sigungu_nm", "popl_cnt"]].rename(
            columns={"sigungu_nm": "district", "popl_cnt": "population_count"}
        )
        return population.reset_index(drop=True)
