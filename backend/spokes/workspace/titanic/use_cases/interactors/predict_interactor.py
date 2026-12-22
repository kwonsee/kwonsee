# 생존 예측 서비스: 화면에서 입력한 성별·나이·객실 등급으로 생존 여부를 예측한다 (비즈니스 로직).
# 입력이 3개뿐이라 같은 3개 피처만으로 학습한 모델을 쓴다. (5-fold 교차검증 정확도: SVM 0.7912 로 가장 높음)
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from ...domain.entities.processing_model import PredictRequest, PredictResult
from ...domain.entities.titanic_model import TitanicModel
from ...domain.strategies.svm_strategy import SVMStrategy
from .extract_interactor import read_train


class predictService:
    FEATURE_COLUMNS = ("Gender", "Pclass", "AgeGroup")

    def __init__(self):
        self.estimator: Pipeline | None = None

    def predict(self, data: PredictRequest) -> PredictResult:
        if self.estimator is None:
            self.estimator = self.train()   # 첫 요청에서 한 번만 학습한다

        passenger = TitanicModel(
            passenger_id=0, survived=None, pclass=data.pclass, name="", gender=data.sex, age=data.age,
            sib_sp=0, parch=0, ticket="", fare=None, cabin=None, embarked=None,
        )
        survived = self.estimator.predict(self.to_frame([passenger]))[0]
        return PredictResult(survived=int(survived))

    def train(self) -> Pipeline:
        passengers = [TitanicModel.from_row(row) for row in read_train()]
        preprocessing = ColumnTransformer([
            ("nominal", OneHotEncoder(), ["Gender"]),
            ("ordinal", StandardScaler(), ["Pclass", "AgeGroup"]),
        ])
        pipeline = Pipeline([
            ("preprocessing", preprocessing),
            ("model", SVMStrategy().create_model()),
        ])
        return pipeline.fit(self.to_frame(passengers), [p.survived for p in passengers])

    def to_frame(self, passengers: list[TitanicModel]) -> pd.DataFrame:
        # 학습과 예측에 같은 인코딩(TitanicModel.to_features)을 쓰고, 입력받는 3개 피처만 남긴다.
        return pd.DataFrame(
            [p.to_features() for p in passengers], columns=list(self.FEATURE_COLUMNS)
        )
