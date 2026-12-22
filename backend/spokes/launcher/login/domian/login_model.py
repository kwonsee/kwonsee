from pydantic import BaseModel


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
    user: LoginUser
