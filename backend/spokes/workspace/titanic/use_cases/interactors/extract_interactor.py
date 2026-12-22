# 타이타닉 서비스: CSV 데이터를 읽고 통계 카드 값을 계산한다 (비즈니스 로직).
# 직접 실행할 때는 backend 폴더에서: python -m spokes.titanic.app.use_cases.extract_interactor
import csv
import math
import statistics
from collections import Counter
from pathlib import Path

from ...domain.entities.processing_model import (
    FeatureProfile,
    PreprocessRequest,
    PreprocessResult,
    TestPassenger,
    TitanicSummary,
    TrainPassenger,
)
from ...domain.entities.titanic_model import TitanicModel

TITANIC_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = TITANIC_DIR / "data"
TRAIN_CSV = DATA_DIR / "train.csv"
TEST_CSV = DATA_DIR / "test.csv"

# 피처 진단 기준: (API 필드명, CSV 열, 자료형, 측정 척도, 추천 선택 여부, 사람이 고를 처리 방법)
# 처리 방법이 비어 있으면 결측·이상치가 없어 결정할 것이 없다는 뜻이다.
FEATURE_SPECS = [
    ("passenger_id", "PassengerId", "int", "nominal", False, []),
    ("survived", "Survived", "int", "nominal", False, []),
    ("pclass", "Pclass", "int", "ordinal", True, []),
    ("name", "Name", "string", "nominal", False, []),
    ("sex", "Sex", "string", "nominal", True, []),
    ("age", "Age", "float", "ratio", True, ["keep", "fill_median", "drop_rows", "clip_outliers", "binning"]),
    ("sib_sp", "SibSp", "int", "ratio", True, []),
    ("parch", "Parch", "int", "ratio", True, []),
    ("ticket", "Ticket", "string", "nominal", False, []),
    ("fare", "Fare", "float", "ratio", True, ["keep", "clip_outliers", "log_transform", "binning"]),
    ("cabin", "Cabin", "string", "nominal", False, ["keep", "fill_unknown", "has_cabin_flag"]),
    ("embarked", "Embarked", "string", "nominal", True, ["keep", "fill_mode", "drop_rows"]),
]
# 이상치 후보를 계산하는 연속형 피처
OUTLIER_FEATURES = {"age", "fare"}
# 파생 피처: 원본 열로 새로 만드는 피처 (형식은 FEATURE_SPECS 와 같다). 원본 열이 아니라 결측·이상치는 계산하지 않는다.
# 처리 방법 keep 은 문자열 그대로, label_encode 는 TitanicModel.encode_* 숫자 코드로 바꾼다.
DERIVED_SPECS = [
    ("title", "Title", "string", "nominal", True, ["keep", "label_encode"]),        # 이름에서 뽑은 호칭
    ("age_band", "AgeBand", "string", "ordinal", False, ["keep", "label_encode"]),  # 나이 5구간 (모르면 unknown)
    ("fare_band", "FareBand", "string", "ordinal", False, ["keep", "label_encode"]),  # 운임 3분위 구간
    ("family_size", "FamilySize", "int", "ratio", True, []),                        # sib_sp + parch + 본인 1
    ("is_alone", "IsAlone", "int", "nominal", True, []),                            # 가족 수가 1이면 1
    ("deck", "Deck", "string", "nominal", False, []),                               # 객실 번호 첫 글자 (없으면 U)
    ("ticket_group_size", "TicketGroupSize", "int", "ratio", False, []),            # 같은 승차권 번호를 쓴 인원수
    ("fare_per_person", "FarePerPerson", "float", "ratio", False, []),              # 운임 ÷ 동일 승차권 인원수
]
AGE_BAND_NAMES = {0: "unknown", 1: "child", 2: "teen", 3: "young_adult", 4: "middle_aged", 5: "senior"}
FARE_BAND_NAMES = {1: "high", 2: "mid", 3: "low"}


def read_csv(file_name: str) -> list[dict[str, str]]:
    # data 폴더의 CSV 각 행을 {열 이름: 값} 딕셔너리로 읽는다.
    with open(DATA_DIR / file_name, encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def read_train() -> list[dict[str, str]]:
    return read_csv("train.csv")


class TitanicService:

    def __init__(self):
        pass

    def extract_train_data(self) -> list[dict[str, str]]:
        # train.csv의 각 행을 {열 이름: 값} 딕셔너리로 읽어 리스트에 담는다.
        with open(TRAIN_CSV, encoding="utf-8", newline="") as file:
            train_data = list(csv.DictReader(file))

        print(f"[TITANIC] train 데이터 개수: {len(train_data)}")
        return train_data

    def extract_test_data(self) -> list[dict[str, str]]:
        # test.csv도 같은 방식으로 읽는다. (test.csv에는 Survived 열이 없다)
        with open(TEST_CSV, encoding="utf-8", newline="") as file:
            test_data = list(csv.DictReader(file))

        print(f"[TITANIC] test 데이터 개수: {len(test_data)}")
        return test_data

    def calc_train_survival_rate(self, train_data: list[dict[str, str]]) -> float:
        # 학습 데이터 생존율(%) = 생존자 수 / 전체 인원 * 100 (소수 둘째 자리까지)
        survived_count = sum(1 for row in train_data if row["Survived"] == "1")
        survival_rate = round(survived_count / len(train_data) * 100, 2) if train_data else 0
        print(f"[TITANIC] 학습 데이터 생존율: {survival_rate}%")
        return survival_rate

    def extract_test_data_with_survival_rate(self) -> list[TestPassenger]:
        # test.csv 각 행을 snake_case 영문 키로 바꾸고, 학습 데이터 생존율(train_survival_rate)을 함께 담는다.
        survival_rate = self.calc_train_survival_rate(self.extract_train_data())
        return [
            self.to_test_passenger(row, survival_rate) for row in self.extract_test_data()
        ]

    def to_test_passenger(self, row: dict[str, str], survival_rate: float) -> TestPassenger:
        # CSV 열 이름(PascalCase)을 API 필드명(snake_case)으로 매핑하고, 빈 값은 None으로 바꾼다.
        return TestPassenger(
            passenger_id=int(row["PassengerId"]),
            pclass=int(row["Pclass"]),
            name=row["Name"],
            sex=row["Sex"],
            age=float(row["Age"]) if row["Age"] else None,
            sib_sp=int(row["SibSp"]),
            parch=int(row["Parch"]),
            ticket=row["Ticket"],
            fare=float(row["Fare"]) if row["Fare"] else None,
            cabin=row["Cabin"] or None,
            embarked=row["Embarked"] or None,
            train_survival_rate=survival_rate,
        )

    def extract_train_passengers(self) -> list[TrainPassenger]:
        # train.csv 각 행을 snake_case 영문 키로 바꿔 돌려준다.
        return [self.to_train_passenger(row) for row in self.extract_train_data()]

    def to_train_passenger(self, row: dict[str, str]) -> TrainPassenger:
        # CSV 열 이름(PascalCase)을 API 필드명(snake_case)으로 매핑하고, 빈 값은 None으로 바꾼다.
        return TrainPassenger(
            passenger_id=int(row["PassengerId"]),
            survived=int(row["Survived"]),
            pclass=int(row["Pclass"]),
            name=row["Name"],
            sex=row["Sex"],
            age=float(row["Age"]) if row["Age"] else None,
            sib_sp=int(row["SibSp"]),
            parch=int(row["Parch"]),
            ticket=row["Ticket"],
            fare=float(row["Fare"]) if row["Fare"] else None,
            cabin=row["Cabin"] or None,
            embarked=row["Embarked"] or None,
        )

    def get_summary(self) -> TitanicSummary:
        # 프론트 통계 카드 4개의 값을 영문 키로 계산한다. (키는 프론트 DATA_SUMMARY 의 key 와 일치)
        train_data = self.extract_train_data()
        test_data = self.extract_test_data()

        return TitanicSummary(
            train_count=len(train_data),
            test_count=len(test_data),
            survivor_count=sum(1 for row in train_data if row["Survived"] == "1"),
            survival_rate=self.calc_train_survival_rate(train_data),
        )

    def get_feature_profiles(self) -> list[FeatureProfile]:
        # 피처 엔지니어링 테이블: train.csv 전체로 열마다 결측 건수와 (나이·운임만) IQR 이상치 후보를 계산한다.
        train_data = self.extract_train_data()
        total = len(train_data)
        profiles = []
        for name, source_column, data_type, scale, recommended, treatment_options in FEATURE_SPECS:
            missing_count = sum(1 for row in train_data if row[source_column] == "")
            outlier_count, outlier_lower, outlier_upper = None, None, None
            if name in OUTLIER_FEATURES:
                values = [float(row[source_column]) for row in train_data if row[source_column] != ""]
                outlier_count, outlier_lower, outlier_upper = self.calc_iqr_outliers(values)
            profiles.append(
                FeatureProfile(
                    name=name,
                    source_column=source_column,
                    data_type=data_type,
                    scale=scale,
                    missing_count=missing_count,
                    missing_rate=round(missing_count / total * 100, 2) if total else 0,
                    outlier_count=outlier_count,
                    outlier_lower=outlier_lower,
                    outlier_upper=outlier_upper,
                    is_target=name == "survived",
                    is_derived=False,
                    recommended=recommended,
                    treatment_options=treatment_options,
                )
            )
        for name, source_column, data_type, scale, recommended, treatment_options in DERIVED_SPECS:
            profiles.append(
                FeatureProfile(
                    name=name,
                    source_column=source_column,
                    data_type=data_type,
                    scale=scale,
                    missing_count=None,
                    missing_rate=None,
                    outlier_count=None,
                    outlier_lower=None,
                    outlier_upper=None,
                    is_target=False,
                    is_derived=True,
                    recommended=recommended,
                    treatment_options=treatment_options,
                )
            )
        return profiles

    def preprocess(self, request: PreprocessRequest) -> PreprocessResult:
        # 체크한 피처와 처리 방법대로 train.csv 를 전처리한다. 정답 컬럼 survived 는 항상 맨 앞에 둔다.
        # 잘못된 피처 이름이나 처리 방법이면 ValueError (컨트롤러가 400 으로 돌려준다)
        specs = {spec[0]: spec for spec in FEATURE_SPECS + DERIVED_SPECS}
        treatments: dict[str, str | None] = {}
        for selection in request.features:
            spec = specs.get(selection.name)
            if spec is None:
                raise ValueError(f"알 수 없는 피처입니다: {selection.name}")
            options = spec[5]
            if options and selection.treatment not in options:
                raise ValueError(f"처리 방법을 선택해 주세요: {spec[1]}")
            if not options and selection.treatment is not None:
                raise ValueError(f"처리 방법을 고를 수 없는 피처입니다: {spec[1]}")
            treatments[selection.name] = selection.treatment
        treatments.pop("survived", None)

        passengers = self.extract_train_passengers()
        # 중앙값·최빈값·이상치 경계·승차권 인원수는 행을 지우기 전 train.csv 전체로 계산한다.
        ages = [p.age for p in passengers if p.age is not None]
        fares = [p.fare for p in passengers if p.fare is not None]
        _, age_lower, age_upper = self.calc_iqr_outliers(ages)
        _, fare_lower, fare_upper = self.calc_iqr_outliers(fares)
        stats = {
            "age_median": statistics.median(ages),
            "age_lower": age_lower,
            "age_upper": age_upper,
            "fare_lower": fare_lower,
            "fare_upper": fare_upper,
            "embarked_mode": statistics.mode(p.embarked for p in passengers if p.embarked),
            "ticket_counts": Counter(p.ticket for p in passengers),
        }

        total = len(passengers)
        if treatments.get("age") == "drop_rows":
            passengers = [p for p in passengers if p.age is not None]
        if treatments.get("embarked") == "drop_rows":
            passengers = [p for p in passengers if p.embarked is not None]

        columns = ["survived"] + [name for name in specs if name in treatments]
        # 처리 방법으로 값이 바뀔 수 있는 원본 열 (체크한 것만)
        treated_columns = [name for name, spec in specs.items() if name in treatments and spec[5] and name in TrainPassenger.model_fields]
        rows = []
        changed_row_indexes = []
        filled_missing_count = 0
        for index, p in enumerate(passengers):
            values = self.to_feature_values(p, treatments, stats)
            rows.append({column: values[column] for column in columns})
            if any(values[column] != getattr(p, column) for column in treated_columns):
                changed_row_indexes.append(index)
            filled_missing_count += sum(
                1
                for column in treated_columns
                if (treatments[column] or "").startswith("fill_") and getattr(p, column) is None
            )
        excluded_feature_count = sum(
            1 for spec in FEATURE_SPECS if spec[0] != "survived" and spec[0] not in treatments
        )
        return PreprocessResult(
            original_row_count=total,
            row_count=len(rows),
            dropped_row_count=total - len(rows),
            selected_feature_count=len(treatments),
            excluded_feature_count=excluded_feature_count,
            filled_missing_count=filled_missing_count,
            changed_row_indexes=changed_row_indexes,
            columns=columns,
            rows=rows,
        )

    def to_feature_values(
        self, p: TrainPassenger, treatments: dict[str, str | None], stats: dict
    ) -> dict[str, int | float | str | None]:
        # 승객 한 명의 원본·파생 피처 값을 처리 방법대로 계산한다.
        passenger = TitanicModel(
            p.passenger_id, p.survived, p.pclass, p.name, p.sex, p.age, p.sib_sp, p.parch, p.ticket, p.fare, p.cabin, p.embarked
        )

        age = p.age
        age_treatment = treatments.get("age")
        if age_treatment == "fill_median" and age is None:
            age = stats["age_median"]
        elif age_treatment == "clip_outliers" and age is not None:
            age = min(max(age, stats["age_lower"]), stats["age_upper"])
        elif age_treatment == "binning":
            age = passenger.encode_age()

        fare = p.fare
        fare_treatment = treatments.get("fare")
        if fare_treatment == "clip_outliers" and fare is not None:
            fare = min(max(fare, stats["fare_lower"]), stats["fare_upper"])
        elif fare_treatment == "log_transform" and fare is not None:
            fare = round(math.log1p(fare), 4)
        elif fare_treatment == "binning":
            fare = passenger.encode_fare()

        cabin: str | int | None = p.cabin
        if treatments.get("cabin") == "fill_unknown":
            cabin = p.cabin or "Unknown"
        elif treatments.get("cabin") == "has_cabin_flag":
            cabin = 1 if p.cabin else 0

        embarked = p.embarked
        if treatments.get("embarked") == "fill_mode":
            embarked = p.embarked or stats["embarked_mode"]

        title = p.name.split(",", 1)[-1].split(".", 1)[0].strip()
        family_size = p.sib_sp + p.parch + 1
        ticket_group_size = stats["ticket_counts"][p.ticket]
        age_band = passenger.encode_age()
        fare_band = passenger.encode_fare()

        return {
            "passenger_id": p.passenger_id,
            "survived": p.survived,
            "pclass": p.pclass,
            "name": p.name,
            "sex": p.sex,
            "age": age,
            "sib_sp": p.sib_sp,
            "parch": p.parch,
            "ticket": p.ticket,
            "fare": fare,
            "cabin": cabin,
            "embarked": embarked,
            "title": passenger.encode_title() if treatments.get("title") == "label_encode" else title,
            "age_band": age_band if treatments.get("age_band") == "label_encode" else AGE_BAND_NAMES[age_band],
            "fare_band": fare_band if treatments.get("fare_band") == "label_encode" else FARE_BAND_NAMES[fare_band],
            "family_size": family_size,
            "is_alone": 1 if family_size == 1 else 0,
            "deck": p.cabin[0] if p.cabin else "U",
            "ticket_group_size": ticket_group_size,
            "fare_per_person": round(p.fare / ticket_group_size, 4) if p.fare is not None else None,
        }

    def calc_iqr_outliers(self, values: list[float]) -> tuple[int, float, float]:
        # Q1 - 1.5 × IQR 미만 또는 Q3 + 1.5 × IQR 초과인 값의 수와 경계값 (사분위수는 선형 보간, pandas 기본과 같다)
        q1, _, q3 = statistics.quantiles(values, n=4, method="inclusive")
        iqr = q3 - q1
        lower = round(q1 - 1.5 * iqr, 4)
        upper = round(q3 + 1.5 * iqr, 4)
        outlier_count = sum(1 for value in values if value < lower or value > upper)
        return outlier_count, lower, upper


if __name__ == "__main__":
    service = TitanicService()
    data = service.extract_train_data()
