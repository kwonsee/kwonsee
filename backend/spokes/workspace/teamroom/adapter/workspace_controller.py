from typing import Annotated

from fastapi import APIRouter, File, Form, Header, Response, UploadFile

from spokes.workspace.teamroom.domain.workspace_model import (
    MeetingMessageRequest,
    MeetingMessages,
    MeetingReadRequest,
    WorkshopPasswordRequest,
    WorkshopPasswordResult,
    WorkshopPresenceRequest,
    WorkshopProfileRequest,
    WorkspaceAccess,
    WorkspaceTeam,
)
from spokes.workspace.teamroom.interactors.workspace_service import WorkspaceService

router = APIRouter(prefix="/workspace")


@router.get("/me", response_model=WorkspaceAccess)
async def get_access(
    authorization: str | None = Header(default=None),
) -> WorkspaceAccess:
    return await WorkspaceService().get_access(authorization)


@router.get("/team", response_model=WorkspaceTeam)
async def get_team(authorization: str | None = Header(default=None)) -> WorkspaceTeam:
    return await WorkspaceService().get_team(authorization)


@router.post("/presence", response_model=WorkspaceTeam)
async def update_presence(
    data: WorkshopPresenceRequest,
    authorization: str | None = Header(default=None),
) -> WorkspaceTeam:
    return await WorkspaceService().update_presence(
        authorization, data.x, data.y, data.is_leaving
    )


@router.get("/meeting-messages", response_model=MeetingMessages)
async def get_meeting_messages(
    authorization: str | None = Header(default=None),
) -> MeetingMessages:
    return await WorkspaceService().get_meeting_messages(authorization)


@router.post("/meeting-messages", response_model=MeetingMessages)
async def send_meeting_message(
    data: MeetingMessageRequest,
    authorization: str | None = Header(default=None),
) -> MeetingMessages:
    return await WorkspaceService().send_meeting_message(authorization, data.content)


@router.post("/meeting-messages/files", response_model=MeetingMessages)
async def send_meeting_file(
    file: Annotated[UploadFile, File()],
    content: Annotated[str, Form(max_length=500)] = "",
    authorization: str | None = Header(default=None),
) -> MeetingMessages:
    return await WorkspaceService().send_meeting_file(authorization, file, content)


@router.get("/meeting-messages/{message_id}/file")
async def get_meeting_file(
    message_id: int,
    authorization: str | None = Header(default=None),
) -> Response:
    data, media_type = await WorkspaceService().get_meeting_file(
        authorization, message_id
    )
    return Response(
        content=data,
        media_type=media_type,
        headers={
            "Content-Disposition": "attachment",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
        },
    )


@router.post("/meeting-messages/read", response_model=MeetingMessages)
async def read_meeting_messages(
    data: MeetingReadRequest,
    authorization: str | None = Header(default=None),
) -> MeetingMessages:
    return await WorkspaceService().read_meeting_messages(
        authorization, data.last_read_message_id
    )


@router.post("/meeting-messages/{message_id}/delete", response_model=MeetingMessages)
async def delete_meeting_message(
    message_id: int,
    authorization: str | None = Header(default=None),
) -> MeetingMessages:
    return await WorkspaceService().delete_meeting_message(authorization, message_id)


@router.post("/profile", response_model=WorkspaceTeam)
async def update_profile(
    data: WorkshopProfileRequest,
    authorization: str | None = Header(default=None),
) -> WorkspaceTeam:
    return await WorkspaceService().update_profile(
        authorization, data.name, data.workshop_character, data.job_title
    )


@router.post("/password", response_model=WorkshopPasswordResult)
async def update_password(
    data: WorkshopPasswordRequest,
    authorization: str | None = Header(default=None),
) -> WorkshopPasswordResult:
    return await WorkspaceService().update_password(
        authorization, data.current_password, data.new_password
    )
