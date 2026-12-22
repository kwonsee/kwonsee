from fastapi import APIRouter, Header

from spokes.admin.mail.adapter.inbound.api.v1.schema.mail_schema import AddressBook
from spokes.admin.mail.use_cases.interactors.mail_interactor import MailInteractor

router = APIRouter(prefix="/admin/mail")


@router.get("/address-book", response_model=AddressBook)
async def get_address_book(
    authorization: str | None = Header(default=None),
) -> AddressBook:
    interactor = MailInteractor()
    await interactor.verify_admin(authorization)
    return await interactor.get_address_book()
