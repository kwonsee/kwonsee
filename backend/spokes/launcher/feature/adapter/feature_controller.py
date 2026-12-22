# 피처 작업 컨트롤러: /feature 주소로 들어온 요청을 받아 서비스 결과를 페이로드로 돌려준다.
from fastapi import APIRouter, File, HTTPException, UploadFile

from spokes.launcher.feature.domian.feature_model import FeatureUploadResult
from spokes.launcher.feature.use_cases.feature_service import featureService

router = APIRouter(prefix="/feature")
service = featureService()


@router.post("/upload", response_model=FeatureUploadResult)
async def upload_feature_files(files: list[UploadFile] = File(...)) -> FeatureUploadResult:
    uploads = [(file.filename or "", await file.read()) for file in files]
    try:
        return service.save_csv_files(uploads)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
