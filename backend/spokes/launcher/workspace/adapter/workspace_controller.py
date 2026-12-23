from fastapi import APIRouter, Header

from spokes.launcher.workspace.domain.workspace_model import (
    WorkshopProfileRequest,
    WorkspaceAccess,
    WorkspaceTeam,
)
from spokes.launcher.workspace.interactors.workspace_service import WorkspaceService

router = APIRouter(prefix="/workspace")


@router.get("/me", response_model=WorkspaceAccess)
async def get_access(
    authorization: str | None = Header(default=None),
) -> WorkspaceAccess:
    return await WorkspaceService().get_access(authorization)


@router.get("/team", response_model=WorkspaceTeam)
async def get_team(authorization: str | None = Header(default=None)) -> WorkspaceTeam:
    return await WorkspaceService().get_team(authorization)


@router.post("/profile", response_model=WorkspaceTeam)
async def update_profile(
    data: WorkshopProfileRequest,
    authorization: str | None = Header(default=None),
) -> WorkspaceTeam:
    return await WorkspaceService().update_profile(
        authorization, data.name, data.workshop_character
    )
