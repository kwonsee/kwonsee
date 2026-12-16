# 피처 작업 모델: 프론트로 보내는 업로드 결과(응답) 형식을 정의한다.
from pydantic import BaseModel


class featureModel:
    def __init__(self):
        pass


class UploadedFile(BaseModel):
    # 저장한 CSV·엑셀(.xlsx, .xls) 파일 하나 (엑셀은 첫 시트 기준)
    file_name: str        # 저장된 파일 이름 (launcher/feature/data 아래)
    size_bytes: int       # 파일 크기 (바이트)
    row_count: int        # 헤더를 뺀 데이터 행 수
    columns: list[str]    # 헤더(첫 행)의 열 이름 (비어 있으면 'Unnamed: 열 번호')
    preview_rows: list[list[str]]   # 미리보기: 빈 행을 뺀 앞 20행 (columns 와 같은 순서)
    csv_file_name: str | None = None   # 엑셀이면 첫 시트를 바꿔 함께 저장한 UTF-8 CSV 사본 이름 (CSV 는 None)


class FeatureUploadResult(BaseModel):
    files: list[UploadedFile]   # 요청에 담긴 순서대로
