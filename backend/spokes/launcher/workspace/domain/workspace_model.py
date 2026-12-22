from typing import Literal

from pydantic import BaseModel


class WorkspaceModel:
    def __init__(self):
        pass


class WorkspaceAccess(BaseModel):
    # admin: ADMIN_EMAILS 의 관리자, member: 워크스페이스 팀(public.users.team)의 팀원
    access_level: Literal["admin", "member"]
    email: str


class WorkspaceMember(BaseModel):
    id: int
    name: str
    role: str
    is_me: bool


class WorkspaceTeam(BaseModel):
    team: str
    members: list[WorkspaceMember]
