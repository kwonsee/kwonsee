from fastapi import APIRouter, Header, Query

from ..model.mail_model import MailPage
from ..service.mail_service import MailService

router = APIRouter(prefix="/mail")


@router.get("/list", response_model=MailPage)
async def list_mails(
    page: int = Query(1, ge=1),
    authorization: str | None = Header(default=None),
) -> MailPage:
    service = MailService()
    await service.verify_admin(authorization)
    return await service.list_mails(page)
