from fastapi import APIRouter, Header

from spokes.admin.report.domain.report_model import DailyReport
from spokes.admin.report.interactors.report_service import ReportService

router = APIRouter(prefix="/admin/report")


@router.get("", response_model=DailyReport)
async def get_report(authorization: str | None = Header(default=None)) -> DailyReport:
    return await ReportService().get_report(authorization)
