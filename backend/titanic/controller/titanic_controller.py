# 타이타닉 컨트롤러: /titanic 주소로 들어온 요청을 받아 서비스 결과를 페이로드로 돌려준다.
from fastapi import APIRouter

from titanic.model.titanic_model import TestPassenger, TitanicSummary
from titanic.service.titanic_service import TitanicService

router = APIRouter(prefix="/titanic")
service = TitanicService()


@router.get("", response_model=list[TestPassenger])
def get_titanic() -> list[TestPassenger]:
    # test.csv 전체 행(snake_case 영문 키)에 학습 데이터 생존율(train_survival_rate)을 더해 돌려준다.
    return service.extract_test_data_with_survival_rate()


@router.get("/stats", response_model=TitanicSummary)
def get_titanic_stats() -> TitanicSummary:
    # 통계 카드 계산은 서비스가 맡고, 컨트롤러는 결과를 그대로 돌려준다.
    return service.get_summary()
