# Admin 컨트롤러: /admin 주소로 들어온 요청을 받아 서비스 결과를 페이로드로 돌려준다.
from fastapi import APIRouter

from ..model.admin_model import AdminModel
from ..service.admin_service import AdminService

router = APIRouter(prefix="/admin")
service = AdminService()


@router.get("", response_model=AdminModel)
def get_admin() -> AdminModel:
    return service.fetch_initial_data()
