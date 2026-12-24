from datetime import UTC, datetime, timedelta
from typing import get_args
from uuid import uuid4

import httpx
from fastapi import HTTPException, UploadFile

from spokes.launcher.mail.use_cases.interactors.mail_interactor import MailService
from spokes.workspace.teamroom.domain.workspace_model import (
    MeetingFile,
    MeetingMessage,
    MeetingMessages,
    WorkshopCharacter,
    WorkshopPasswordResult,
    WorkshopRoom,
    WorkspaceAccess,
    WorkspaceMember,
    WorkspaceTeam,
)

# 워크스페이스에 들어올 수 있는 팀 (public.users.team 값)
WORKSPACE_TEAM = "2팀"
MEMBER_TABLE = "users"
PRESENCE_TABLE = "workshop_presence"
MESSAGE_TABLE = "workshop_messages"
READ_TABLE = "workshop_message_reads"
# 이 시간 동안 소식이 없으면 나간 것으로 본다. 숨겨진 탭은 1분에 한 번만 알릴 수 있어 그보다 길게 둔다.
ONLINE_SECONDS = 90
# 작업장 자리 배정: public.users.id -> (방, 맡은 일)
WORKSHOP_SEATS: dict[int, tuple[WorkshopRoom, str]] = {
    1: ("AA", "아키텍트"),
    2: ("DBA", "DBA"),
    4: ("DEV", "디벨로퍼"),
    3: ("FE", "퍼블리셔"),
}
# 중앙 회의실의 범위 (frontend/components/workshop-scene.tsx 의 MeetingRoom 과 같은 그림 좌표)
MEETING_ROOM_X = (538, 902)
MEETING_ROOM_Y = (262, 634)
# 회의실 채팅에 보여 줄 지난 대화
MEETING_HISTORY_HOURS = 24
MEETING_HISTORY_LIMIT = 50
# 회의실 채팅에 올린 파일을 두는 Supabase Storage 의 비공개 보관함
FILE_BUCKET = "workshop-files"
# Vercel 이 한 번에 받는 크기(4.5MB)보다 작게 둔다.
MEETING_FILE_MAX_BYTES = 4 * 1024 * 1024
DEFAULT_FILE_TYPE = "application/octet-stream"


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
        if response.status_code == 429 or response.status_code >= 500:
            raise HTTPException(
                status_code=502,
                detail="로그인을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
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
                "select": "id,name,email,role,workshop_name,workshop_character,workshop_job_title",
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

    async def require_admin(self, authorization: str | None) -> None:
        access = await self.get_access(authorization)
        if access.access_level != "admin":
            raise HTTPException(status_code=403, detail="관리자만 이용할 수 있습니다.")

    async def get_team(self, authorization: str | None) -> WorkspaceTeam:
        """워크스페이스 팀원의 이름·역할을 돌려준다. 이메일은 내보내지 않는다."""
        access = await self.get_access(authorization)
        return await self._build_team(await self._team_rows(), access.email)

    async def _online_rows(self) -> dict[int, dict]:
        """지금 접속해 있는 팀원의 위치를 팀원 번호로 찾을 수 있게 돌려준다."""
        since = datetime.now(UTC) - timedelta(seconds=ONLINE_SECONDS)
        response = await self._get(
            f"{self.supabase_url}/rest/v1/{PRESENCE_TABLE}",
            headers={"apikey": self.supabase_secret_key},
            params={
                "select": "member_id,x,y",
                "last_seen_at": f"gte.{since.isoformat()}",
            },
        )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=502, detail="접속 상태를 불러오지 못했습니다."
            )
        return {int(row["member_id"]): row for row in response.json()}

    async def _build_team(self, rows: list[dict], login_email: str) -> WorkspaceTeam:
        online_rows = await self._online_rows()
        members = []
        for row in rows:
            if row.get("id") is None:
                continue
            member_id = int(row["id"])
            workshop_room, job_title = WORKSHOP_SEATS.get(member_id, (None, None))
            character = row.get("workshop_character")
            presence = online_rows.get(member_id)
            members.append(
                WorkspaceMember(
                    id=member_id,
                    name=str(row.get("workshop_name") or row.get("name") or ""),
                    role=str(row.get("role") or ""),
                    is_me=str(row.get("email") or "").strip().lower() == login_email,
                    workshop_room=workshop_room,
                    job_title=row.get("workshop_job_title") or job_title,
                    workshop_character=(
                        character if character in get_args(WorkshopCharacter) else None
                    ),
                    is_online=presence is not None,
                    x=presence["x"] if presence else None,
                    y=presence["y"] if presence else None,
                    is_in_meeting=self._is_in_meeting(presence),
                )
            )
        is_admin = login_email in self.admin_emails
        return WorkspaceTeam(
            team=WORKSPACE_TEAM,
            members=members,
            is_meeting_open=any(
                member.is_in_meeting and (member.is_me or is_admin)
                for member in members
            ),
        )

    @staticmethod
    def _is_in_meeting(presence: dict | None) -> bool:
        """접속한 팀원의 위치가 중앙 회의실 안인지 확인한다."""
        if presence is None or presence["x"] is None or presence["y"] is None:
            return False
        return (
            MEETING_ROOM_X[0] <= presence["x"] <= MEETING_ROOM_X[1]
            and MEETING_ROOM_Y[0] <= presence["y"] <= MEETING_ROOM_Y[1]
        )

    async def _join_meeting(
        self, authorization: str | None
    ) -> tuple[int | None, dict[int, str]]:
        """회의실 채팅을 쓸 수 있는지 확인하고, 내 번호(관리자는 None)와 팀원들의 이름을 돌려준다."""
        email = await self._login_email(authorization)
        team = await self._build_team(await self._team_rows(), email)
        if not team.is_meeting_open:
            raise HTTPException(
                status_code=403,
                detail="중앙 회의실에 들어가야 대화할 수 있습니다.",
            )
        my_id = next((member.id for member in team.members if member.is_me), None)
        return my_id, {member.id: member.name for member in team.members}

    async def _meeting_messages(
        self, my_id: int | None, names: dict[int, str]
    ) -> MeetingMessages:
        since = datetime.now(UTC) - timedelta(hours=MEETING_HISTORY_HOURS)
        response = await self._get(
            f"{self.supabase_url}/rest/v1/{MESSAGE_TABLE}",
            headers={"apikey": self.supabase_secret_key},
            params={
                "select": "id,member_id,content,created_at,file_path,file_name,file_type,file_size",
                "created_at": f"gte.{since.isoformat()}",
                "order": "id.desc",
                "limit": str(MEETING_HISTORY_LIMIT),
            },
        )
        if response.status_code >= 400:
            raise HTTPException(status_code=502, detail="대화를 불러오지 못했습니다.")
        last_reads = await self._last_reads()
        return MeetingMessages(
            messages=[
                MeetingMessage(
                    id=row["id"],
                    sender_name=self._chat_name(row["member_id"], names),
                    is_mine=row["member_id"] == my_id,
                    content=row["content"],
                    created_at=row["created_at"],
                    read_by=[
                        self._chat_name(reader_id, names)
                        for reader_id, last_read_id in last_reads.items()
                        if reader_id != row["member_id"] and last_read_id >= row["id"]
                    ],
                    file=(
                        MeetingFile(
                            name=row["file_name"],
                            size=row["file_size"],
                            is_image=row["file_type"] != DEFAULT_FILE_TYPE,
                        )
                        if row["file_path"]
                        else None
                    ),
                )
                for row in reversed(response.json())
            ]
        )

    @staticmethod
    def _chat_name(member_id: int | None, names: dict[int, str]) -> str:
        return "관리자" if member_id is None else names.get(member_id, "이전 팀원")

    async def _last_reads(self) -> dict[int | None, int]:
        """사람마다 마지막으로 읽은 메시지 번호. 관리자의 번호는 None 이다."""
        response = await self._get(
            f"{self.supabase_url}/rest/v1/{READ_TABLE}",
            headers={"apikey": self.supabase_secret_key},
            params={"select": "member_id,last_read_message_id", "order": "id.asc"},
        )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=502, detail="읽음 표시를 불러오지 못했습니다."
            )
        return {
            row["member_id"]: row["last_read_message_id"] for row in response.json()
        }

    async def get_meeting_messages(self, authorization: str | None) -> MeetingMessages:
        my_id, names = await self._join_meeting(authorization)
        return await self._meeting_messages(my_id, names)

    async def send_meeting_message(
        self, authorization: str | None, content: str
    ) -> MeetingMessages:
        """로그인한 본인의 이름으로 메시지를 남기고, 최근 대화를 돌려준다."""
        my_id, names = await self._join_meeting(authorization)
        response = await self._write(
            "POST",
            MESSAGE_TABLE,
            prefer="return=minimal",
            json={"member_id": my_id, "content": content},
        )
        if response.status_code >= 400:
            raise HTTPException(status_code=502, detail="메시지를 보내지 못했습니다.")
        return await self._meeting_messages(my_id, names)

    async def _storage(
        self,
        method: str,
        file_path: str,
        content: bytes | None = None,
        content_type: str | None = None,
    ) -> httpx.Response:
        headers = {
            "apikey": self.supabase_secret_key,
            "Authorization": f"Bearer {self.supabase_secret_key}",
        }
        if content_type:
            headers["Content-Type"] = content_type
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                return await client.request(
                    method,
                    f"{self.supabase_url}/storage/v1/object/{FILE_BUCKET}/{file_path}",
                    headers=headers,
                    content=content,
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502, detail="파일 보관함에 연결할 수 없습니다."
            ) from exc

    @staticmethod
    def _file_type(data: bytes) -> str:
        """화면에 바로 보여 줄 이미지인지 파일 내용으로 확인한다. 이름이나 보낸 쪽이 알린 종류는 믿지 않는다."""
        if data.startswith(b"\x89PNG\r\n\x1a\n"):
            return "image/png"
        if data.startswith(b"\xff\xd8\xff"):
            return "image/jpeg"
        if data.startswith((b"GIF87a", b"GIF89a")):
            return "image/gif"
        if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
            return "image/webp"
        return DEFAULT_FILE_TYPE

    async def send_meeting_file(
        self, authorization: str | None, file: UploadFile, content: str
    ) -> MeetingMessages:
        """파일을 비공개 보관함에 두고, 로그인한 본인의 이름으로 메시지를 남긴다."""
        my_id, names = await self._join_meeting(authorization)
        data = await file.read(MEETING_FILE_MAX_BYTES + 1)
        if not data:
            raise HTTPException(status_code=400, detail="빈 파일은 올릴 수 없습니다.")
        if len(data) > MEETING_FILE_MAX_BYTES:
            raise HTTPException(
                status_code=413, detail="파일은 한 개에 4MB까지 올릴 수 있습니다."
            )
        file_name = "".join(c for c in file.filename or "" if c.isprintable())
        file_type = self._file_type(data)
        file_path = uuid4().hex
        response = await self._storage("POST", file_path, data, file_type)
        if response.status_code >= 400:
            raise HTTPException(status_code=502, detail="파일을 저장하지 못했습니다.")
        response = await self._write(
            "POST",
            MESSAGE_TABLE,
            prefer="return=minimal",
            json={
                "member_id": my_id,
                "content": content.strip(),
                "file_path": file_path,
                "file_name": file_name[-200:] or "파일",
                "file_type": file_type,
                "file_size": len(data),
            },
        )
        if response.status_code >= 400:
            await self._storage("DELETE", file_path)
            raise HTTPException(status_code=502, detail="메시지를 보내지 못했습니다.")
        return await self._meeting_messages(my_id, names)

    async def get_meeting_file(
        self, authorization: str | None, message_id: int
    ) -> tuple[bytes, str]:
        """대화에 보이는 메시지의 파일만 내려 준다."""
        await self._join_meeting(authorization)
        since = datetime.now(UTC) - timedelta(hours=MEETING_HISTORY_HOURS)
        response = await self._get(
            f"{self.supabase_url}/rest/v1/{MESSAGE_TABLE}",
            headers={"apikey": self.supabase_secret_key},
            params={
                "select": "file_path,file_type",
                "id": f"eq.{message_id}",
                "created_at": f"gte.{since.isoformat()}",
                "file_path": "not.is.null",
            },
        )
        if response.status_code >= 400:
            raise HTTPException(status_code=502, detail="파일을 불러오지 못했습니다.")
        rows = response.json()
        if not rows:
            raise HTTPException(status_code=404, detail="파일을 찾을 수 없습니다.")
        stored = await self._storage("GET", rows[0]["file_path"])
        if stored.status_code >= 400:
            raise HTTPException(status_code=502, detail="파일을 불러오지 못했습니다.")
        return stored.content, rows[0]["file_type"]

    async def read_meeting_messages(
        self, authorization: str | None, last_read_message_id: int
    ) -> MeetingMessages:
        """로그인한 본인이 이 번호의 메시지까지 읽었다고 남긴다."""
        my_id, names = await self._join_meeting(authorization)
        response = await self._write(
            "POST",
            READ_TABLE,
            prefer="resolution=merge-duplicates,return=minimal",
            params={"on_conflict": "member_id"},
            json={
                "member_id": my_id,
                "last_read_message_id": last_read_message_id,
                "read_at": datetime.now(UTC).isoformat(),
            },
        )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=502, detail="읽음 표시를 저장하지 못했습니다."
            )
        return await self._meeting_messages(my_id, names)

    async def delete_meeting_message(
        self, authorization: str | None, message_id: int
    ) -> MeetingMessages:
        """로그인한 본인이 보낸 메시지만 지운다. 관리자도 자기 메시지만 지울 수 있다."""
        my_id, names = await self._join_meeting(authorization)
        response = await self._write(
            "DELETE",
            MESSAGE_TABLE,
            prefer="return=representation",
            params={
                "id": f"eq.{message_id}",
                "member_id": "is.null" if my_id is None else f"eq.{my_id}",
                "select": "id,file_path",
            },
        )
        if response.status_code >= 400:
            raise HTTPException(status_code=502, detail="메시지를 지우지 못했습니다.")
        deleted = response.json()
        if not deleted:
            raise HTTPException(
                status_code=404, detail="내가 보낸 메시지만 지울 수 있습니다."
            )
        if deleted[0]["file_path"]:
            response = await self._storage("DELETE", deleted[0]["file_path"])
            if response.status_code >= 400:
                raise HTTPException(
                    status_code=502,
                    detail="메시지는 지웠지만 파일을 보관함에서 지우지 못했습니다.",
                )
        return await self._meeting_messages(my_id, names)

    @staticmethod
    def _find_me(rows: list[dict], login_email: str) -> dict:
        for row in rows:
            if str(row.get("email") or "").strip().lower() == login_email:
                return row
        raise HTTPException(
            status_code=403, detail="작업장에 자리가 있는 팀원만 이용할 수 있습니다."
        )

    async def _write(
        self,
        method: str,
        table: str,
        prefer: str,
        params: dict | None = None,
        json: dict | None = None,
    ) -> httpx.Response:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                return await client.request(
                    method,
                    f"{self.supabase_url}/rest/v1/{table}",
                    headers={"apikey": self.supabase_secret_key, "Prefer": prefer},
                    params=params,
                    json=json,
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502, detail="Supabase 서버에 연결할 수 없습니다."
            ) from exc

    async def update_presence(
        self, authorization: str | None, x: int | None, y: int | None, is_leaving: bool
    ) -> WorkspaceTeam:
        """로그인한 팀원 본인의 접속 시각과 위치를 남기고, 모두의 상태를 돌려준다."""
        email = await self._login_email(authorization)
        rows = await self._team_rows()
        member_id = int(self._find_me(rows, email)["id"])
        if is_leaving:
            response = await self._write(
                "DELETE",
                PRESENCE_TABLE,
                prefer="return=minimal",
                params={"member_id": f"eq.{member_id}"},
            )
        else:
            response = await self._write(
                "POST",
                PRESENCE_TABLE,
                prefer="resolution=merge-duplicates,return=minimal",
                json={
                    "member_id": member_id,
                    "x": x,
                    "y": y,
                    "last_seen_at": datetime.now(UTC).isoformat(),
                },
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=502, detail="접속 상태를 저장하지 못했습니다."
            )
        return await self._build_team(rows, email)

    async def update_profile(
        self,
        authorization: str | None,
        name: str,
        character: WorkshopCharacter,
        job_title: str | None,
    ) -> WorkspaceTeam:
        """로그인한 팀원 본인의 작업장 이름·캐릭터·직책만 바꾼다. 원래 이름(name)은 건드리지 않는다."""
        email = await self._login_email(authorization)
        me = self._find_me(await self._team_rows(), email)
        values = {
            "workshop_name": None if name == me.get("name") else name,
            "workshop_character": character,
        }
        if job_title is not None:
            _, default_title = WORKSHOP_SEATS.get(int(me["id"]), (None, None))
            values["workshop_job_title"] = (
                None if job_title in ("", default_title) else job_title
            )
        response = await self._write(
            "PATCH",
            MEMBER_TABLE,
            prefer="return=representation",
            params={"id": f"eq.{int(me['id'])}", "select": "id"},
            json=values,
        )
        if response.status_code >= 400 or not response.json():
            raise HTTPException(
                status_code=502, detail="이름과 캐릭터를 저장하지 못했습니다."
            )
        return await self.get_team(authorization)

    async def _auth_request(
        self,
        method: str,
        path: str,
        headers: dict[str, str],
        params: dict[str, str] | None = None,
        json: dict[str, str] | None = None,
    ) -> httpx.Response:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                return await client.request(
                    method,
                    f"{self.supabase_url}/auth/v1{path}",
                    headers=headers,
                    params=params,
                    json=json,
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502, detail="Supabase 인증 서버에 연결할 수 없습니다."
            ) from exc

    @staticmethod
    def _password_error_message(payload: object) -> str:
        if not isinstance(payload, dict):
            return "비밀번호를 변경하지 못했습니다."
        message = str(
            payload.get("error_description")
            or payload.get("msg")
            or payload.get("message")
            or payload.get("error_code")
            or payload.get("error")
            or ""
        ).lower()
        if "same_password" in message or "different from the old password" in message:
            return "새 비밀번호는 현재 비밀번호와 달라야 합니다."
        if "weak_password" in message or "at least 6" in message:
            return "비밀번호는 6자 이상이어야 합니다."
        return "비밀번호를 변경하지 못했습니다."

    async def update_password(
        self,
        authorization: str | None,
        current_password: str,
        new_password: str,
    ) -> WorkshopPasswordResult:
        """현재 비밀번호를 확인한 뒤 Supabase Auth 사용자 비밀번호를 변경한다."""
        access = await self.get_access(authorization)
        if current_password == new_password:
            raise HTTPException(
                status_code=400, detail="새 비밀번호는 현재 비밀번호와 달라야 합니다."
            )

        verify_response = await self._auth_request(
            "POST",
            "/token",
            headers={"apikey": self.supabase_key, "Content-Type": "application/json"},
            params={"grant_type": "password"},
            json={"email": access.email, "password": current_password},
        )
        try:
            verify_payload = verify_response.json()
        except ValueError:
            verify_payload = {}

        if (
            verify_response.status_code != 200
            or not isinstance(verify_payload, dict)
            or not verify_payload.get("access_token")
        ):
            raise HTTPException(
                status_code=401, detail="현재 비밀번호가 올바르지 않습니다."
            )

        update_response = await self._auth_request(
            "PUT",
            "/user",
            headers={
                "apikey": self.supabase_key,
                "Authorization": f"Bearer {verify_payload['access_token']}",
                "Content-Type": "application/json",
            },
            json={"password": new_password},
        )
        if update_response.status_code >= 400:
            try:
                error_payload = update_response.json()
            except ValueError:
                error_payload = {}
            status_code = 400 if update_response.status_code < 500 else 502
            raise HTTPException(
                status_code=status_code,
                detail=self._password_error_message(error_payload),
            )

        return WorkshopPasswordResult(ok=True, detail="비밀번호가 변경되었습니다.")
