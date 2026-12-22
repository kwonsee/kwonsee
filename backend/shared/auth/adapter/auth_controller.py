# Auth 컨트롤러: /auth 주소로 들어온 요청을 받아 서비스 결과를 페이로드로 돌려준다.
from fastapi import APIRouter

from ..domain.auth_model import AuthModel
from ..interactors.auth_service import AuthService

router = APIRouter(prefix="/auth")
service = AuthService()


@router.get("", response_model=AuthModel)
def get_auth() -> AuthModel:
    return service.fetch_initial_data()
