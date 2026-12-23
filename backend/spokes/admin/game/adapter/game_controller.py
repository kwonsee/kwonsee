from fastapi import APIRouter, Header

from spokes.admin.game.domain.game_model import GamePromptList, GamePromptRequest
from spokes.admin.game.interactors.game_service import GameService

router = APIRouter(prefix="/admin/game")


@router.get("/prompts", response_model=GamePromptList)
async def get_prompts(
    authorization: str | None = Header(default=None),
) -> GamePromptList:
    return await GameService().get_prompts(authorization)


@router.post("/prompts", response_model=GamePromptList)
async def create_prompt(
    data: GamePromptRequest,
    authorization: str | None = Header(default=None),
) -> GamePromptList:
    return await GameService().create_prompt(authorization, data)


@router.post("/prompts/{prompt_id}", response_model=GamePromptList)
async def update_prompt(
    prompt_id: int,
    data: GamePromptRequest,
    authorization: str | None = Header(default=None),
) -> GamePromptList:
    return await GameService().update_prompt(authorization, prompt_id, data)


@router.post("/prompts/{prompt_id}/delete", response_model=GamePromptList)
async def delete_prompt(
    prompt_id: int,
    authorization: str | None = Header(default=None),
) -> GamePromptList:
    return await GameService().delete_prompt(authorization, prompt_id)
