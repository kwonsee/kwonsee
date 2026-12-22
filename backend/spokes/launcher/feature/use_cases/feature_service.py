# 피처 작업 서비스: 업로드한 CSV·엑셀(.xlsx, .xls) 파일을 검사하고 launcher/feature/data 에 저장한다 (비즈니스 로직).
import csv
import io
import re
import zipfile
from pathlib import Path

import openpyxl
import xlrd
from openpyxl.utils.exceptions import InvalidFileException

from spokes.launcher.feature.domian.feature_model import (
    FeatureUploadResult,
    UploadedFile,
)

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
MAX_FILE_BYTES = 10 * 1024 * 1024  # 파일 하나 최대 10MB
PREVIEW_ROW_COUNT = 20  # 업로드 결과에 보여 줄 앞쪽 행 수
# 엑셀이 아니거나 깨진 파일을 열 때 각 라이브러리가 내는 예외
XLSX_OPEN_ERRORS = (zipfile.BadZipFile, InvalidFileException, KeyError, OSError, ValueError)
XLS_OPEN_ERRORS = (xlrd.XLRDError, zipfile.BadZipFile, OSError, ValueError)


class featureService:
    def __init__(self):
        pass

    def save_csv_files(self, uploads: list[tuple[str, bytes]]) -> FeatureUploadResult:
        # (원래 파일 이름, 내용) 목록을 모두 검사한 뒤 저장한다. 하나라도 잘못되면 아무것도 저장하지 않는다 (ValueError).
        if not uploads:
            raise ValueError("업로드할 파일이 없습니다.")

        checked = [self.check_file(name, content) for name, content in uploads]

        # 한 번에 올린 파일끼리 저장 이름(엑셀의 CSV 사본 포함)이 겹치면 서로 덮어쓰므로 막는다.
        target_names = [name for result, _ in checked for name in (result.file_name, result.csv_file_name) if name]
        duplicates = sorted({name for name in target_names if target_names.count(name) > 1})
        if duplicates:
            raise ValueError(f"저장할 파일 이름이 겹칩니다: {', '.join(duplicates)}")

        DATA_DIR.mkdir(parents=True, exist_ok=True)
        for (_, content), (result, rows) in zip(uploads, checked):
            # 같은 이름의 파일이 있으면 새로 올린 파일로 덮어쓴다.
            (DATA_DIR / result.file_name).write_bytes(content)
            if result.csv_file_name:
                self.write_csv_copy(DATA_DIR / result.csv_file_name, rows)
            print(f"[FEATURE] 저장: {result.file_name} ({result.row_count}행)")
        return FeatureUploadResult(files=[result for result, _ in checked])

    def write_csv_copy(self, path: Path, rows: list[list[str]]) -> None:
        # 엑셀 첫 시트를 UTF-8(BOM) CSV 로 저장한다. BOM 이 있어야 엑셀에서도 한글이 깨지지 않는다.
        with open(path, "w", encoding="utf-8-sig", newline="") as file:
            csv.writer(file).writerows(rows)

    def check_file(self, original_name: str, content: bytes) -> tuple[UploadedFile, list[list[str]]]:
        # CSV 는 그대로, 엑셀(.xlsx, .xls)은 첫 시트를 읽어 헤더와 행 수를 확인한다.
        # 파일은 원본 그대로 저장하고, 엑셀은 읽을 수 있도록 첫 시트를 같은 이름의 CSV 사본으로도 저장한다.
        file_name = self.safe_file_name(original_name)
        extension = Path(file_name).suffix.lower()
        if extension not in (".csv", ".xlsx", ".xls"):
            raise ValueError(f"CSV 또는 엑셀(.xlsx, .xls) 파일만 올릴 수 있습니다: {original_name}")
        if not content:
            raise ValueError(f"빈 파일입니다: {original_name}")
        if len(content) > MAX_FILE_BYTES:
            raise ValueError(f"10MB 를 넘는 파일은 올릴 수 없습니다: {original_name}")

        if extension == ".csv":
            rows = self.read_csv_rows(original_name, content)
        elif extension == ".xlsx":
            rows = self.read_xlsx_rows(original_name, content)
        else:
            rows = self.read_xls_rows(original_name, content)
        if not rows or not any(rows[0]):
            raise ValueError(f"헤더(첫 행)가 없는 파일입니다: {original_name}")
        # 행마다 칸 수가 다를 수 있어 가장 긴 행에 맞춘다. 빈 열 이름은 pandas 처럼 'Unnamed: 번호'로 채운다.
        width = max(len(row) for row in rows)
        header = rows[0] + [""] * (width - len(rows[0]))
        data_rows = [row for row in rows[1:] if any(row)]
        result = UploadedFile(
            file_name=file_name,
            size_bytes=len(content),
            row_count=len(data_rows),
            columns=[name or f"Unnamed: {index}" for index, name in enumerate(header)],
            preview_rows=[row + [""] * (width - len(row)) for row in data_rows[:PREVIEW_ROW_COUNT]],
            csv_file_name=None if extension == ".csv" else f"{Path(file_name).stem}.csv",
        )
        return result, rows

    def read_csv_rows(self, original_name: str, content: bytes) -> list[list[str]]:
        try:
            text = content.decode("utf-8-sig")
        except UnicodeDecodeError:
            raise ValueError(f"UTF-8 로 읽을 수 없는 파일입니다: {original_name}")
        return [[cell.strip() for cell in row] for row in csv.reader(io.StringIO(text))]

    def read_xlsx_rows(self, original_name: str, content: bytes) -> list[list[str]]:
        # 첫 번째 시트만 읽는다. 수식은 마지막으로 저장된 계산 값으로 읽는다.
        try:
            workbook = openpyxl.load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        except XLSX_OPEN_ERRORS:
            raise ValueError(f"엑셀 파일로 열 수 없습니다: {original_name}")
        try:
            sheet = workbook.worksheets[0]
            return [
                ["" if cell is None else str(cell).strip() for cell in row]
                for row in sheet.iter_rows(values_only=True)
            ]
        finally:
            workbook.close()

    def read_xls_rows(self, original_name: str, content: bytes) -> list[list[str]]:
        # 예전 엑셀 형식(.xls)의 첫 번째 시트만 읽는다. 정수로 떨어지는 숫자(30.0)는 30 으로 보여 준다.
        try:
            workbook = xlrd.open_workbook(file_contents=content)
        except XLS_OPEN_ERRORS:
            raise ValueError(f"엑셀 파일로 열 수 없습니다: {original_name}")
        sheet = workbook.sheet_by_index(0)
        return [
            [
                str(int(value)) if isinstance(value, float) and value.is_integer() else str(value).strip()
                for value in sheet.row_values(row_index)
            ]
            for row_index in range(sheet.nrows)
        ]

    def safe_file_name(self, original_name: str) -> str:
        # 경로를 떼고 파일 이름만 남긴 뒤, 한글·영문·숫자·. _ - 외의 글자는 _ 로 바꾼다 (상위 폴더로 나가는 경로 차단).
        name = Path(original_name.replace("\\", "/")).name
        name = re.sub(r"[^0-9A-Za-z가-힣._-]", "_", name).lstrip(".")
        if not name:
            raise ValueError("파일 이름이 올바르지 않습니다.")
        return name
