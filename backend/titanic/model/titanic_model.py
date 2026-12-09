# 타이타닉 모델: 프론트로 보내는 페이로드(응답) 형식을 정의한다.
from pydantic import BaseModel

class TitanicModel:
    def __init__(self):
     pass


class StatCard(BaseModel):
    label: str           # 카드 제목 (예: 학습 데이터)
    value: int | float   # 카드 값 (인원은 정수, 생존율은 소수)
    unit: str            # 단위 (명, %)
