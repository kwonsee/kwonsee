from ...domain.model.allocation_request import (
    DISTRICT_COUNT,
    AllocationConditionRequest,
    AllocationConditionResponse,
    AllocationRequest,
)


class AllocationService:
    def __init__(self):
        pass

    def check_conditions(self, request: AllocationConditionRequest) -> AllocationConditionResponse:
        """요청 본문의 배분 조건을 AllocationRequest 프로퍼티에 넣고, 넣은 값을 돌려준다."""
        allocation_request = AllocationRequest()
        allocation_request.year = request.year
        allocation_request.total_cctv = request.total_cctv
        allocation_request.minimum_per_district = request.minimum_per_district
        allocation_request.maximum_per_district = request.maximum_per_district
        allocation_request.strategy = request.strategy

        return AllocationConditionResponse(
            year=allocation_request.year,
            total_cctv=allocation_request.total_cctv,
            minimum_per_district=allocation_request.minimum_per_district,
            maximum_per_district=allocation_request.maximum_per_district,
            strategy=allocation_request.strategy,
            district_count=DISTRICT_COUNT,
        )
