import base64
import hashlib
import os
import secrets
from pathlib import Path
from urllib.parse import urlencode

import httpx
from dotenv import load_dotenv
from fastapi import HTTPException

from ..domian.login_model import GoogleLoginStart, LoginResult, LoginUser

ENV_PATH = Path(__file__).resolve().parents[4] / ".env"

# Supabase 의 Redirect URLs 와 같아야 한다
GOOGLE_REDIRECT_URLS = {
    "http://127.0.0.1:5173/auth/callback",
    "http://localhost:5173/auth/callback",
    "https://www.kwonsee.com/auth/callback",
}


def supabase_config() -> tuple[str, str]:
    load_dotenv(ENV_PATH, override=True)
    url = (os.getenv("SUPABASE_URL") or os.getenv("SUPABASE_URl") or "").strip().rstrip("/")
    key = (
        os.getenv("SUPABASE_KEY")
        or os.getenv("SUPABASE_PUBLISHABLE_KEY")
        or os.getenv("SUPABASE_ANON_KEY")
        or ""
    ).strip()
    return url, key


class loginService:
    def __init__(self, supabase_url: str, supabase_key: str):
        if not supabase_url or not supabase_key:
            raise HTTPException(status_code=500, detail="Supabase 설정이 누락되었습니다.")
        self.supabase_url = supabase_url
        self.supabase_key = supabase_key

    def start_google_login(self, redirect_to: str) -> GoogleLoginStart:
        """구글 로그인 주소와 PKCE 검증값을 만든다."""
        if redirect_to not in GOOGLE_REDIRECT_URLS:
            raise HTTPException(status_code=400, detail="허용되지 않은 로그인 주소입니다.")

        code_verifier = secrets.token_urlsafe(48)
        digest = hashlib.sha256(code_verifier.encode()).digest()
        query = urlencode(
            {
                "provider": "google",
                "redirect_to": redirect_to,
                "code_challenge": base64.urlsafe_b64encode(digest).decode().rstrip("="),
                "code_challenge_method": "s256",
            }
        )
        return GoogleLoginStart(
            authorize_url=f"{self.supabase_url}/auth/v1/authorize?{query}",
            code_verifier=code_verifier,
        )

    async def finish_google_login(self, auth_code: str, code_verifier: str) -> LoginResult:
        """콜백으로 받은 코드를 Supabase 에서 확인하고 세션으로 바꾼다."""
        response = await self._request_token(
            "pkce", {"auth_code": auth_code, "code_verifier": code_verifier}
        )
        return self._login_result(
            response, "Google 로그인에 실패했습니다. 다시 시도해 주세요."
        )

    async def refresh_login(self, refresh_token: str) -> LoginResult:
        """로그인이 끝나기 전에 새 토큰을 받는다. 거절되면 401, 일시적인 문제면 502 를 돌려준다."""
        response = await self._request_token(
            "refresh_token", {"refresh_token": refresh_token}
        )
        if response.status_code == 429 or response.status_code >= 500:
            raise HTTPException(
                status_code=502,
                detail="로그인을 연장하지 못했습니다. 잠시 후 다시 시도합니다.",
            )
        return self._login_result(
            response, "로그인이 만료되었습니다. 다시 로그인해 주세요."
        )

    async def _request_token(self, grant_type: str, body: dict) -> httpx.Response:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                return await client.post(
                    f"{self.supabase_url}/auth/v1/token",
                    params={"grant_type": grant_type},
                    headers={"apikey": self.supabase_key},
                    json=body,
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502,
                detail="Supabase 인증 서버에 연결할 수 없습니다.",
            ) from exc

    @staticmethod
    def _login_result(response: httpx.Response, error_detail: str) -> LoginResult:
        try:
            payload = response.json()
        except ValueError:
            payload = None

        user = payload.get("user") if isinstance(payload, dict) else None
        if (
            response.status_code != 200
            or not isinstance(user, dict)
            or not user.get("id")
            or not payload.get("access_token")
            or not payload.get("refresh_token")
        ):
            raise HTTPException(
                status_code=401,
                detail=error_detail,
            )
        return LoginResult(
            ok=True,
            access_token=payload["access_token"],
            refresh_token=payload["refresh_token"],
            expires_in=payload["expires_in"],
            user=LoginUser(id=user["id"], email=user.get("email")),
        )
