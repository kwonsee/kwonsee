from typing import get_args

import httpx
from fastapi import HTTPException

from spokes.launcher.mail.use_cases.interactors.mail_interactor import MailService
from spokes.launcher.workspace.domain.workspace_model import (
    WorkshopCharacter,
    WorkshopRoom,
    WorkspaceAccess,
    WorkspaceMember,
    WorkspaceTeam,
)

# 워크스페이스에 들어올 수 있는 팀 (public.users.team 값)
WORKSPACE_TEAM = "2팀"
MEMBER_TABLE = "users"
# 작업장 자리 배정: public.users.id -> (방, 맡은 일)
WORKSHOP_SEATS: dict[int, tuple[WorkshopRoom, str]] = {
    1: ("AA", "아키텍트"),
    2: ("DBA", "DBA"),
    4: ("DEV", "디벨로퍼"),
    3: ("FE", "퍼블리셔"),
}


class WorkspaceService:
    def __init__(self):
        # Supabase 설정과 관리자 이메일은 기존 메일 서비스가 읽은 값을 그대로 쓴다.
        mail_service = MailService()
        self.supabase_url = mail_service.supabase_url
        self.supabase_key = mail_service.supabase_key
        self.supabase_secret_key = mail_service.supabase_secret_key
        self.admin_emails = mail_service.admin_emails

    async def _get(
        self, url: str, headers: dict, params: dict | None = None
    ) -> httpx.Response:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                return await client.get(url, headers=headers, params=params)
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502, detail="Supabase 서버에 연결할 수 없습니다."
            ) from exc

    async def _login_email(self, authorization: str | None) -> str:
        """백엔드 로그인으로 받은 access_token 의 이메일을 Supabase 에서 확인한다."""
        scheme, _, access_token = (authorization or "").partition(" ")
        if scheme.lower() != "bearer" or not access_token.strip():
            raise HTTPException(
                status_code=401, detail="로그인한 뒤 이용할 수 있습니다."
            )
        if (
            not self.supabase_url
            or not self.supabase_key
            or not self.supabase_secret_key
        ):
            raise HTTPException(
                status_code=503, detail="Supabase 설정이 누락되었습니다."
            )

        response = await self._get(
            f"{self.supabase_url}/auth/v1/user",
            headers={
                "apikey": self.supabase_key,
                "Authorization": f"Bearer {access_token.strip()}",
            },
        )
        if response.status_code != 200:
            raise HTTPException(
                status_code=401, detail="로그인이 만료되었습니다. 다시 로그인해 주세요."
            )
        email = str(response.json().get("email") or "").strip().lower()
        if not email:
            raise HTTPException(
                status_code=401, detail="로그인한 계정의 이메일을 확인할 수 없습니다."
            )
        return email

    async def _team_rows(self) -> list[dict]:
        """public.users 에서 워크스페이스 팀원만 읽는다 (RLS 때문에 secret key 사용)."""
        response = await self._get(
            f"{self.supabase_url}/rest/v1/{MEMBER_TABLE}",
            headers={"apikey": self.supabase_secret_key},
            params={
                "select": "id,name,email,role,workshop_name,workshop_character",
                "team": f"eq.{WORKSPACE_TEAM}",
                "order": "id.asc",
            },
        )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=502, detail="팀원 목록을 불러오지 못했습니다."
            )
        rows = response.json()
        return rows if isinstance(rows, list) else []

    async def get_access(self, authorization: str | None) -> WorkspaceAccess:
        """관리자면 admin, 워크스페이스 팀원이면 member. 둘 다 아니면 403 으로 막는다."""
        email = await self._login_email(authorization)
        if email in self.admin_emails:
            return WorkspaceAccess(access_level="admin", email=email)
        team_emails = {
            str(row.get("email") or "").strip().lower()
            for row in await self._team_rows()
        }
        if email in team_emails:
            return WorkspaceAccess(access_level="member", email=email)
        raise HTTPException(status_code=403, detail="이 계정은 로그인 권한이 없습니다.")

    async def get_team(self, authorization: str | None) -> WorkspaceTeam:
        """워크스페이스 팀원의 이름·역할을 돌려준다. 이메일은 내보내지 않는다."""
        access = await self.get_access(authorization)
        members = []
        for row in await self._team_rows():
            if row.get("id") is None:
                continue
            member_id = int(row["id"])
            workshop_room, job_title = WORKSHOP_SEATS.get(member_id, (None, None))
            character = row.get("workshop_character")
            members.append(
                WorkspaceMember(
                    id=member_id,
                    name=str(row.get("workshop_name") or row.get("name") or ""),
                    role=str(row.get("role") or ""),
                    is_me=str(row.get("email") or "").strip().lower() == access.email,
                    workshop_room=workshop_room,
                    job_title=job_title,
                    workshop_character=(
                        character if character in get_args(WorkshopCharacter) else None
                    ),
                )
            )
        return WorkspaceTeam(team=WORKSPACE_TEAM, members=members)

    async def update_profile(
        self, authorization: str | None, name: str, character: WorkshopCharacter
    ) -> WorkspaceTeam:
        """로그인한 팀원 본인의 작업장 이름과 캐릭터만 바꾼다. 원래 이름(name)은 건드리지 않는다."""
        access = await self.get_access(authorization)
        me = next(
            (
                row
                for row in await self._team_rows()
                if str(row.get("email") or "").strip().lower() == access.email
            ),
            None,
        )
        if me is None:
            raise HTTPException(
                status_code=403, detail="작업장에 자리가 있는 팀원만 바꿀 수 있습니다."
            )

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.patch(
                    f"{self.supabase_url}/rest/v1/{MEMBER_TABLE}",
                    headers={
                        "apikey": self.supabase_secret_key,
                        "Prefer": "return=representation",
                    },
                    params={"id": f"eq.{int(me['id'])}", "select": "id"},
                    json={
                        "workshop_name": None if name == me.get("name") else name,
                        "workshop_character": character,
                    },
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502, detail="Supabase 서버에 연결할 수 없습니다."
            ) from exc
        if response.status_code >= 400 or not response.json():
            raise HTTPException(
                status_code=502, detail="이름과 캐릭터를 저장하지 못했습니다."
            )
        return await self.get_team(authorization)
