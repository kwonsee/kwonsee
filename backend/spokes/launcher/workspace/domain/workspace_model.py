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
# 팀원이 고를 수 있는 캐릭터 (frontend/components/pixel-character.tsx 의 LOOKS 에서 대표님만 뺀 것)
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


class WorkspaceTeam(BaseModel):
    team: str
    members: list[WorkspaceMember]
