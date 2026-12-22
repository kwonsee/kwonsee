import httpx
from fastapi import HTTPException

MEMBER_TABLE = "users"


class SupabaseMailRepository:
    def __init__(self, supabase_url: str, supabase_secret_key: str):
        self.supabase_url = supabase_url
        self.supabase_secret_key = supabase_secret_key

    async def fetch_members(self) -> list[dict]:
        """public.users 테이블에서 이름·이메일·팀만 읽는다 (RLS 때문에 secret key 필요)."""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{self.supabase_url}/rest/v1/{MEMBER_TABLE}",
                    headers={"apikey": self.supabase_secret_key},
                    params={
                        "select": "id,name,email,team",
                        "order": "team.asc,name.asc",
                    },
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502, detail="회원 목록을 불러오지 못했습니다."
            ) from exc

        if response.status_code >= 400:
            raise HTTPException(
                status_code=502, detail="회원 목록을 불러오지 못했습니다."
            )
        rows = response.json()
        return rows if isinstance(rows, list) else []
