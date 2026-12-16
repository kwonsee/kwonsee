# Cctv 컨트롤러: /cctv 주소로 들어온 요청을 받아 서비스 결과를 페이로드로 돌려준다.
from fastapi import APIRouter

from ..model.cctv_model import CctvModel
from ..service.cctv_service import CctvService

router = APIRouter(prefix="/cctv")
service = CctvService()


@router.get("", response_model=CctvModel)
def get_cctv() -> CctvModel:
    return service.fetch_initial_data()
