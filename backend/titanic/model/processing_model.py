# 타이타닉 모델: 프론트로 보내는 페이로드(응답) 형식을 정의한다.
from typing import Literal

from pydantic import BaseModel, Field


class TitanicModel:
    def __init__(self):
     pass


class TitanicSummary(BaseModel):
    # 통계 카드 값 (영문 키는 프론트 DATA_SUMMARY 의 key 와 같아야 한다. 한글 제목·단위는 프론트가 표시한다)
    train_count: int       # 학습 데이터 인원
    test_count: int        # 테스트 데이터 인원
    survivor_count: int    # 학습 데이터 생존자 수
    survival_rate: float   # 학습 데이터 생존율(%)


class ModelScore(BaseModel):
    # 알고리즘 하나의 성능 (GET /titanic/scores)
    name: str         # 알고리즘 이름 (LearningStrategy.name)
    accuracy: float   # 5-fold 교차검증 평균 정확도 (0~1, 소수 넷째 자리)


class PredictRequest(BaseModel):
    # 생존 예측 입력 (POST /titanic/predict)
    sex: Literal["male", "female"]
    age: float = Field(ge=0, le=100)
    pclass: Literal[1, 2, 3]   # 객실 등급


class PredictResult(BaseModel):
    survived: int   # 예측 결과 (0 사망, 1 생존)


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


class FeatureProfile(BaseModel):
    # 피처 엔지니어링 테이블 한 행 (train.csv 열 하나 또는 파생 피처 하나의 진단 결과)
    name: str                                                  # API 필드명 (snake_case, 예: sib_sp)
    source_column: str                                         # 원본 CSV 열 이름 (예: SibSp), 파생 피처는 피처 이름
    data_type: Literal["int", "float", "string"]               # 자료형
    scale: Literal["nominal", "ordinal", "interval", "ratio"]  # 측정 척도 (명목·서열·등간·비율)
    missing_count: int | None                                  # 결측 건수 (파생 피처는 None)
    missing_rate: float | None                                 # 결측 비율(%)
    outlier_count: int | None                                  # IQR 1.5배 밖 이상치 후보 수 (계산 대상이 아니면 None)
    outlier_lower: float | None                                # 이상치 하한 (Q1 - 1.5 × IQR)
    outlier_upper: float | None                                # 이상치 상한 (Q3 + 1.5 × IQR)
    is_target: bool                                            # 정답 컬럼 여부 (Survived)
    is_derived: bool                                           # 파생 피처 여부
    recommended: bool                                          # 추천 선택 포함 여부
    treatment_options: list[str]                               # 사람이 고를 처리 방법 (비어 있으면 결정할 것 없음)


class FeatureSelection(BaseModel):
    # 전처리 요청의 피처 하나: 사용하기로 체크한 피처 이름과 고른 처리 방법
    name: str                      # FeatureProfile.name
    treatment: str | None = None   # FeatureProfile.treatment_options 중 하나 (선택지가 없는 피처는 None)


class PreprocessRequest(BaseModel):
    features: list[FeatureSelection]   # 사용하기로 체크한 피처만 담는다 (정답 컬럼 survived 는 항상 포함된다)


class PreprocessResult(BaseModel):
    # 전처리 결과 표: columns 순서대로 rows 의 키가 들어 있다
    original_row_count: int                          # 전처리 전 행 수
    row_count: int                                   # 전처리 후 행 수
    dropped_row_count: int                           # 결측 행 삭제로 빠진 행 수
    selected_feature_count: int                      # 사용한 피처 수 (정답 컬럼 제외, 파생 피처 포함)
    excluded_feature_count: int                      # 체크를 해제한 원본 피처 수 (정답 컬럼 제외)
    filled_missing_count: int                        # 대체(fill_*)로 채운 결측값 수
    changed_row_indexes: list[int]                   # 처리 방법 때문에 원본 열 값이 바뀐 행의 rows 위치
    columns: list[str]                               # 결과 열 이름 (FeatureProfile.name)
    rows: list[dict[str, int | float | str | None]]  # 결과 행
