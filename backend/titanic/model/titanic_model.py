# 타이타닉 모델: 프론트로 보내는 페이로드(응답) 형식을 정의한다.
from pydantic import BaseModel


class TitanicModel:
    def __init__(self):
     pass


class TitanicSummary(BaseModel):
    # 통계 카드 값 (영문 키는 프론트 DATA_SUMMARY 의 key 와 같아야 한다. 한글 제목·단위는 프론트가 표시한다)
    train_count: int       # 학습 데이터 인원
    test_count: int        # 테스트 데이터 인원
    survivor_count: int    # 학습 데이터 생존자 수
    survival_rate: float   # 학습 데이터 생존율(%)


class TrainPassenger(BaseModel):
    # train.csv 한 행 (CSV 열 이름을 snake_case 영문 키로 바꾼 형식)
    passenger_id: int            # PassengerId
    survived: int                # Survived (0 사망, 1 생존)
    pclass: int                  # Pclass (객실 등급 1~3)
    name: str                    # Name
    sex: str                     # Sex (male, female)
    age: float | None            # Age (비어 있으면 None)
    sib_sp: int                  # SibSp (함께 탄 형제·배우자 수)
    parch: int                   # Parch (함께 탄 부모·자녀 수)
    ticket: str                  # Ticket
    fare: float | None           # Fare (비어 있으면 None)
    cabin: str | None            # Cabin (비어 있으면 None)
    embarked: str | None         # Embarked (탑승 항구 C, Q, S)


class TestPassenger(BaseModel):
    # test.csv 한 행 (CSV 열 이름을 snake_case 영문 키로 바꾼 형식)
    passenger_id: int            # PassengerId
    pclass: int                  # Pclass (객실 등급 1~3)
    name: str                    # Name
    sex: str                     # Sex (male, female)
    age: float | None            # Age (비어 있으면 None)
    sib_sp: int                  # SibSp (함께 탄 형제·배우자 수)
    parch: int                   # Parch (함께 탄 부모·자녀 수)
    ticket: str                  # Ticket
    fare: float | None           # Fare (비어 있으면 None)
    cabin: str | None            # Cabin (비어 있으면 None)
    embarked: str | None         # Embarked (탑승 항구 C, Q, S)
    train_survival_rate: float   # 학습 데이터 생존율(%)
