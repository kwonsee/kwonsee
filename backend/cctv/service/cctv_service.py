# Cctv 서비스: 데이터 조회와 가공을 담당한다 (비즈니스 로직).
from pathlib import Path

from ..model.cctv_model import CctvModel

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


class CctvService:
    def fetch_initial_data(self) -> CctvModel:
        # TODO: DATA_DIR 의 파일을 읽어 가공하는 로직 구현
        return CctvModel()
