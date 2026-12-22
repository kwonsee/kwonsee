# 타이타닉 컨트롤러: /titanic 주소로 들어온 요청을 받아 서비스 결과를 페이로드로 돌려준다.
from fastapi import APIRouter, HTTPException

from ......domain.entities.processing_model import (
    FeatureProfile,
    ModelScore,
    PredictRequest,
    PredictResult,
    PreprocessRequest,
    PreprocessResult,
    TestPassenger,
    TitanicSummary,
)
from ......use_cases.interactors.extract_interactor import TitanicService
from ......use_cases.interactors.predict_interactor import predictService
from ......use_cases.interactors.titanic_interactor import (
    TitanicService as LearningService,
)

router = APIRouter(prefix="/titanic")
service = TitanicService()
learning_service = LearningService()
predict_service = predictService()


@router.get("", response_model=list[TestPassenger])
def get_titanic() -> list[TestPassenger]:
    return service.extract_test_data_with_survival_rate()


@router.get("/stats", response_model=TitanicSummary)
def get_titanic_stats() -> TitanicSummary:
    return service.get_summary()


@router.get("/scores", response_model=list[ModelScore])
def get_model_scores() -> list[ModelScore]:
    return learning_service.get_model_scores()


@router.get("/features", response_model=list[FeatureProfile])
def get_feature_profiles() -> list[FeatureProfile]:
    return service.get_feature_profiles()


@router.post("/preprocess", response_model=PreprocessResult)
def preprocess(data: PreprocessRequest) -> PreprocessResult:
    try:
        return service.preprocess(data)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/train")
def get_train_passengers():
    return None


@router.get("/test")
def get_titanic_passengers():
    return None

@router.get("/survivors")
def get_survivors():
    return None



@router.post("/predict", response_model=PredictResult)
def predict(data: PredictRequest) -> PredictResult:
    return predict_service.predict(data)