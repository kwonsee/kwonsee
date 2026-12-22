import os

import httpx
from fastapi import HTTPException

from ..domian.persona_model import PersonaModel


class PersonaService:
    def __init__(self):
        self.saju_base_url = (os.getenv("SAJU_BASE_URL") or "https://saju.kwonsee.com").strip().rstrip("/")

    async def check_status(self) -> PersonaModel:
        """사주 서버(persona)가 정상 응답하는지 확인한다. 정상이 아니면 502 로 실패 처리한다."""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{self.saju_base_url}/")
            payload = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(status_code=502, detail="사주 서버에 연결할 수 없습니다.") from exc

        if response.status_code != 200 or not isinstance(payload, dict) or payload.get("ok") is not True:
            raise HTTPException(status_code=502, detail="사주 서버가 정상 응답하지 않습니다.")
        return PersonaModel(ok=True)
