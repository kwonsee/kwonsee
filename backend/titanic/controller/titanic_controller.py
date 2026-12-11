# 타이타닉 컨트롤러: /titanic 주소로 들어온 요청을 받아 서비스 결과를 페이로드로 돌려준다.
from fastapi import APIRouter

from titanic.model.titanic_model import TitanicSummary
from titanic.service.titanic_service import TitanicService

router = APIRouter(prefix="/titanic")
service = TitanicService()


@router.get("")
def get_titanic() -> dict[str, int | float]:
    return TitanicService().extract_test_data()


@router.get("/stats", response_model=TitanicSummary)
def get_titanic_stats() -> TitanicSummary:
    return service.get_summary()


@router.get("/train")
def get_train_passengers():
    return None


@router.get("/test")
def get_titanic_passengers():
    return None

@router.get("/survivors")
def get_survivors():
    return None
