from datetime import UTC, datetime

import httpx
from fastapi import HTTPException

from spokes.admin.game.domain.game_model import (
    GamePrompt,
    GamePromptList,
    GamePromptRequest,
)
from spokes.workspace.teamroom.interactors.workspace_service import WorkspaceService

PROMPT_TABLE = "game_prompts"


class GameService:
    def __init__(self):
        # 로그인 확인과 Supabase 설정은 기존 워크스페이스 서비스를 그대로 쓴다.
        self.workspace_service = WorkspaceService()

    async def _request(
        self,
        method: str,
        params: dict | None = None,
        json: dict | None = None,
    ) -> list[dict]:
        """game_prompts 를 읽거나 바꾸고, 해당하는 행을 돌려준다."""
        service = self.workspace_service
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.request(
                    method,
                    f"{service.supabase_url}/rest/v1/{PROMPT_TABLE}",
                    headers={
                        "apikey": service.supabase_secret_key,
                        "Prefer": "return=representation",
                    },
                    params=params,
                    json=json,
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502, detail="Supabase 서버에 연결할 수 없습니다."
            ) from exc
        if response.status_code >= 400:
            raise HTTPException(
                status_code=502, detail="프롬프트를 처리하지 못했습니다."
            )
        return response.json()

    async def _list(self) -> GamePromptList:
        rows = await self._request(
            "GET",
            params={"select": "id,title,content,updated_at", "order": "id.asc"},
        )
        return GamePromptList(prompts=[GamePrompt(**row) for row in rows])

    async def get_prompts(self, authorization: str | None) -> GamePromptList:
        await self.workspace_service.require_admin(authorization)
        return await self._list()

    async def create_prompt(
        self, authorization: str | None, data: GamePromptRequest
    ) -> GamePromptList:
        await self.workspace_service.require_admin(authorization)
        await self._request("POST", json=self._to_row(data))
        return await self._list()

    async def update_prompt(
        self, authorization: str | None, prompt_id: int, data: GamePromptRequest
    ) -> GamePromptList:
        await self.workspace_service.require_admin(authorization)
        rows = await self._request(
            "PATCH",
            params={"id": f"eq.{prompt_id}"},
            json=self._to_row(data),
        )
        self._require_found(rows)
        return await self._list()

    async def delete_prompt(
        self, authorization: str | None, prompt_id: int
    ) -> GamePromptList:
        await self.workspace_service.require_admin(authorization)
        rows = await self._request("DELETE", params={"id": f"eq.{prompt_id}"})
        self._require_found(rows)
        return await self._list()

    @staticmethod
    def _to_row(data: GamePromptRequest) -> dict:
        return {**data.model_dump(), "updated_at": datetime.now(UTC).isoformat()}

    @staticmethod
    def _require_found(rows: list[dict]) -> None:
        if not rows:
            raise HTTPException(
                status_code=404, detail="이미 삭제되었거나 없는 프롬프트입니다."
            )
