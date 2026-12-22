import math
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import HTTPException

from spokes.launcher.login.interactors.login_service import supabase_config
from spokes.launcher.mail.adapter.inbound.api.v1.schema.mail_schema import (
    MailItem,
    MailPage,
)

ENV_PATH = Path(__file__).resolve().parents[5] / ".env"
MAIL_TABLE = "mails"
MAIL_PAGE_SIZE = 20


class MailService:
    def __init__(self):
        self.supabase_url, self.supabase_key = supabase_config()
        load_dotenv(ENV_PATH, override=True)
        # 테이블은 RLS 로 막혀 있어 서버 전용 secret key 로만 읽고 쓴다.
        self.supabase_secret_key = (os.getenv("SUPABASE_SECRET_KEY") or "").strip()
        self.admin_emails = {
            email.strip().lower()
            for email in (os.getenv("ADMIN_EMAILS") or "").split(",")
            if email.strip()
        }

    def require_storage(self) -> None:
        """메일 목록 저장소(Supabase) 설정이 없으면 실패로 처리한다."""
        if not self.supabase_url or not self.supabase_secret_key:
            raise HTTPException(
                status_code=503,
                detail="메일 목록 저장 설정(SUPABASE_URL, SUPABASE_SECRET_KEY)이 필요합니다.",
            )

    def _table_url(self) -> str:
        return f"{self.supabase_url}/rest/v1/{MAIL_TABLE}"

    async def save_mail(self, reply_to: str, message: str, attachment_names: list[str]) -> None:
        """보낸 메일을 Supabase mails 테이블에 기록한다."""
        self.require_storage()
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    self._table_url(),
                    headers={"apikey": self.supabase_secret_key, "Prefer": "return=minimal"},
                    json={
                        "reply_to": reply_to,
                        "message": message,
                        "attachment_names": attachment_names,
                    },
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502,
                detail="메일은 전송되었지만 메일 목록에 저장하지 못했습니다.",
            ) from exc
        if response.status_code >= 400:
            raise HTTPException(
                status_code=502,
                detail="메일은 전송되었지만 메일 목록에 저장하지 못했습니다.",
            )

    async def verify_admin(self, authorization: str | None) -> None:
        """백엔드 로그인으로 받은 access_token 이 관리자 이메일인지 Supabase 에서 확인한다."""
        scheme, _, access_token = (authorization or "").partition(" ")
        if scheme.lower() != "bearer" or not access_token.strip():
            raise HTTPException(status_code=401, detail="메일 목록은 로그인한 뒤 볼 수 있습니다.")
        if not self.admin_emails:
            raise HTTPException(status_code=503, detail="관리자 설정(ADMIN_EMAILS)이 필요합니다.")
        if not self.supabase_url or not self.supabase_key:
            raise HTTPException(status_code=500, detail="Supabase 설정이 누락되었습니다.")

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{self.supabase_url}/auth/v1/user",
                    headers={
                        "apikey": self.supabase_key,
                        "Authorization": f"Bearer {access_token.strip()}",
                    },
                )
        except httpx.HTTPError as exc:
            raise HTTPException(status_code=502, detail="Supabase 인증 서버에 연결할 수 없습니다.") from exc

        if response.status_code != 200:
            raise HTTPException(status_code=401, detail="로그인이 만료되었습니다. 다시 로그인해 주세요.")
        email = str(response.json().get("email") or "").lower()
        if email not in self.admin_emails:
            raise HTTPException(status_code=403, detail="메일 목록은 관리자만 볼 수 있습니다.")

    async def list_mails(self, page: int) -> MailPage:
        """최신순으로 한 페이지(20개)의 메일과 전체 개수를 돌려준다."""
        self.require_storage()
        offset = (page - 1) * MAIL_PAGE_SIZE
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    self._table_url(),
                    headers={"apikey": self.supabase_secret_key, "Prefer": "count=exact"},
                    params={
                        "select": "id,reply_to,message,attachment_names,created_at",
                        "order": "created_at.desc,id.desc",
                        "limit": str(MAIL_PAGE_SIZE),
                        "offset": str(offset),
                    },
                )
        except httpx.HTTPError as exc:
            raise HTTPException(status_code=502, detail="메일 목록을 불러오지 못했습니다.") from exc

        # 범위를 벗어난 페이지는 416 으로 오므로 빈 목록으로 본다.
        if response.status_code == 416:
            rows: list[dict] = []
        elif response.status_code >= 400:
            raise HTTPException(status_code=502, detail="메일 목록을 불러오지 못했습니다.")
        else:
            rows = response.json()

        content_range = response.headers.get("content-range", "*/0")
        total_text = content_range.rsplit("/", 1)[-1]
        total_count = int(total_text) if total_text.isdigit() else 0

        return MailPage(
            items=[
                MailItem(
                    id=int(row["id"]),
                    reply_to=str(row["reply_to"]),
                    message=str(row["message"]),
                    attachment_names=[str(name) for name in row.get("attachment_names") or []],
                    created_at=str(row["created_at"]),
                )
                for row in rows
            ],
            page=page,
            page_size=MAIL_PAGE_SIZE,
            total_count=total_count,
            total_pages=max(1, math.ceil(total_count / MAIL_PAGE_SIZE)),
        )
