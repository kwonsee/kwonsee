from fastapi import APIRouter

from ..domian.login_model import (
    GoogleCallbackRequest,
    GoogleLoginRequest,
    GoogleLoginStart,
    LoginResult,
)
from ..interactors.login_service import loginService, supabase_config

router = APIRouter(prefix="/login")


@router.get("") 
def login():
    return{"message":"Login successful"}


@router.post("/google")
def start_google_login(data: GoogleLoginRequest) -> GoogleLoginStart:
    return loginService(*supabase_config()).start_google_login(data.redirect_to)


@router.post("/google/callback")
async def finish_google_login(data: GoogleCallbackRequest) -> LoginResult:
    return await loginService(*supabase_config()).finish_google_login(
        data.auth_code, data.code_verifier
    )
