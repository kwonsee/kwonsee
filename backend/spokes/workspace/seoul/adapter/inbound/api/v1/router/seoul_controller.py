# 서울 상태 컨트롤러: 지도에서 바꾼 값을 받아 검증하고 서비스 결과를 돌려준다.
from fastapi import APIRouter, HTTPException, Response

from spokes.workspace.seoul.domain.model.allocation_request import (
    AllocationConditionRequest,
    AllocationConditionResponse,
)
from spokes.workspace.seoul.domain.model.allocation_result import AllocationResult
from spokes.workspace.seoul.domain.model.analysis_model import SeoulChart
from spokes.workspace.seoul.domain.model.seoul_model import (
    SeoulStateRequest,
    SeoulStateResponse,
)
from spokes.workspace.seoul.use_cases.service.allocation_service import (
    AllocationService,
)
from spokes.workspace.seoul.use_cases.service.analysis_service import AnalysisService
from spokes.workspace.seoul.use_cases.service.seoul_service import SeoulService

router = APIRouter(prefix="/seoul")
service = SeoulService()
allocation_service = AllocationService()
analysis_service = AnalysisService()


@router.get("/charts", response_model=list[SeoulChart])
def get_charts() -> list[SeoulChart]:
    return analysis_service.get_charts()


@router.get("/charts/{chart_id}.png")
def get_chart_image(chart_id: str) -> Response:
    image = analysis_service.get_chart_image(chart_id)
    if image is None:
        raise HTTPException(status_code=404, detail="없는 그래프입니다.")
    return Response(content=image, media_type="image/png")


@router.post("/state", response_model=SeoulStateResponse)
def post_state(request: SeoulStateRequest) -> SeoulStateResponse:
    return service.update_state(request)


@router.post("/allocation", response_model=AllocationResult)
def post_allocation(request: AllocationConditionRequest) -> AllocationResult:
    return service.optimize_allocation(request)


@router.post("/allocation/conditions", response_model=AllocationConditionResponse)
def post_allocation_conditions(request: AllocationConditionRequest) -> AllocationConditionResponse:
    return allocation_service.check_conditions(request)
