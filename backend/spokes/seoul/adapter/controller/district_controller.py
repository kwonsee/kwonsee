# 서울 컨트롤러: /seoul 주소로 들어온 요청을 받아 서비스 결과를 페이로드로 돌려준다.
from fastapi import APIRouter

from ...app.service.district_service import DistrictService
from ...domain.model.district_model import SeoulDistrict

router = APIRouter(prefix="/seoul")
service = DistrictService()


@router.get("/districts", response_model=list[SeoulDistrict])
def get_districts() -> list[SeoulDistrict]:
    return service.get_districts()
