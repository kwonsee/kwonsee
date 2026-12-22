from fastapi import HTTPException

from spokes.admin.mail.adapter.inbound.api.v1.schema.mail_schema import (
    AddressBook,
    AddressBookMember,
)
from spokes.admin.mail.adapter.outbound.repository.supabase_mail_repository import (
    SupabaseMailRepository,
)
from spokes.launcher.mail.use_cases.interactors.mail_interactor import MailService


class MailInteractor:
    def __init__(self):
        # 관리자 확인과 Supabase 설정(SUPABASE_URL, SUPABASE_SECRET_KEY)은 기존 메일 서비스를 그대로 쓴다.
        self.mail_service = MailService()

    async def verify_admin(self, authorization: str | None) -> None:
        await self.mail_service.verify_admin(authorization)

    async def get_address_book(self) -> AddressBook:
        """public.users 회원의 이름·이메일·팀을 팀·이름 순으로 돌려준다."""
        supabase_url = self.mail_service.supabase_url
        supabase_secret_key = self.mail_service.supabase_secret_key
        if not supabase_url or not supabase_secret_key:
            raise HTTPException(
                status_code=503,
                detail="회원 목록 설정(SUPABASE_URL, SUPABASE_SECRET_KEY)이 필요합니다.",
            )

        rows = await SupabaseMailRepository(
            supabase_url, supabase_secret_key
        ).fetch_members()
        members = [
            AddressBookMember(
                id=int(row["id"]),
                name=str(row.get("name") or ""),
                email=str(row["email"]),
                team=str(row.get("team") or ""),
            )
            for row in rows
            if row.get("id") is not None and row.get("email")
        ]
        return AddressBook(items=members, total_count=len(members))
