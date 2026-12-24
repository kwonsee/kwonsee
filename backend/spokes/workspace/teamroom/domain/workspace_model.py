from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints


class WorkspaceModel:
    def __init__(self):
        pass


class WorkspaceAccess(BaseModel):
    # admin: ADMIN_EMAILS 의 관리자, member: 워크스페이스 팀(public.users.team)의 팀원
    access_level: Literal["admin", "member"]
    email: str


WorkshopRoom = Literal["AA", "DBA", "DEV", "FE"]
# 팀원이 고를 수 있는 캐릭터 (frontend/components/pixel-character.tsx 의 LOOKS 에서 대표님과 개발실 직원을 뺀 것)
WorkshopCharacter = Literal[
    "titanic", "feature", "cctv", "map", "persona", "chatbot", "mail", "guide"
]


class WorkspaceMember(BaseModel):
    id: int
    name: str
    role: str
    is_me: bool
    # 작업장에서 앉는 방과 맡은 일. 방이 정해지지 않은 팀원은 None 이다.
    workshop_room: WorkshopRoom | None
    job_title: str | None
    # 직접 고른 캐릭터. 고르지 않았으면 None 이다.
    workshop_character: WorkshopCharacter | None
    # 작업장 접속 상태. x, y 는 그림 좌표이고 None 이면 자기 자리에 앉아 있다.
    is_online: bool
    x: int | None
    y: int | None
    # 중앙 회의실 안에 있으면 True. 회의 테이블 위에 이 팀원의 종이가 놓인다.
    is_in_meeting: bool


class WorkshopPresenceRequest(BaseModel):
    x: int | None = Field(default=None, ge=0, le=1440)
    y: int | None = Field(default=None, ge=0, le=800)
    # 로그아웃하거나 창을 닫을 때 True
    is_leaving: bool = False


class WorkshopProfileRequest(BaseModel):
    name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8)
    ]
    workshop_character: WorkshopCharacter
    # 캐릭터 위에 보일 직책. 빈 글자면 자리의 기본 직책으로 되돌리고, 보내지 않으면 그대로 둔다.
    job_title: (
        Annotated[str, StringConstraints(strip_whitespace=True, max_length=10)] | None
    ) = None


class WorkspaceTeam(BaseModel):
    team: str
    members: list[WorkspaceMember]
    # 회의실 채팅을 쓸 수 있으면 True. 팀원은 본인이, 관리자는 팀원이 한 명이라도 중앙 회의실에 있을 때다.
    is_meeting_open: bool


class MeetingMessageRequest(BaseModel):
    content: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)
    ]


class MeetingFile(BaseModel):
    name: str
    size: int
    # 대화에 바로 보여 줄 수 있는 이미지면 True
    is_image: bool


class MeetingMessage(BaseModel):
    id: int
    sender_name: str
    is_mine: bool
    content: str
    created_at: datetime
    # 이 메시지를 읽은 사람들의 이름. 보낸 사람은 넣지 않는다.
    read_by: list[str]
    # 함께 올린 파일. 없으면 None 이다.
    file: MeetingFile | None


class MeetingReadRequest(BaseModel):
    last_read_message_id: int = Field(ge=1)


class MeetingMessages(BaseModel):
    messages: list[MeetingMessage]


class WorkshopPasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=6, max_length=128)


class WorkshopPasswordResult(BaseModel):
    ok: bool
    detail: str
