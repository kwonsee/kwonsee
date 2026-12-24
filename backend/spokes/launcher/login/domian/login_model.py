from pydantic import BaseModel, Field


class loginModel:

    def __init__(self):
        pass


class GoogleLoginRequest(BaseModel):
    redirect_to: str       # 로그인 후 돌아올 프론트의 /auth/callback 주소


class GoogleLoginStart(BaseModel):
    authorize_url: str     # 브라우저가 이동할 구글 로그인 주소
    code_verifier: str     # 콜백에서 같은 브라우저인지 확인하는 일회용 값 (PKCE)


class GoogleCallbackRequest(BaseModel):
    auth_code: str
    code_verifier: str


class LoginUser(BaseModel):
    id: str
    email: str | None


class LoginResult(BaseModel):
    # POST /login 응답과 같은 구조
    ok: bool
    access_token: str
    refresh_token: str     # access_token 이 끝나기 전에 새로 받을 때 쓴다. 한 번 쓰면 바뀐다.
    expires_in: int        # access_token 이 유효한 시간(초)
    user: LoginUser


class LoginRefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=1)
