# Auth 모델: 프론트로 보내는 페이로드(응답) 형식을 정의한다.
from pydantic import BaseModel


class AuthModel(BaseModel):
    title: str = "Auth"
    count: int = 0
