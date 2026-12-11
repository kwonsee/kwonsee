# 타이타닉 서비스: CSV 데이터를 읽고 통계 카드 값을 계산한다 (비즈니스 로직).
# 직접 실행할 때는 backend 폴더에서: python -m titanic.service.titanic_service
import csv
from pathlib import Path

from titanic.model.titanic_model import TestPassenger, TitanicSummary, TrainPassenger

BACKEND_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BACKEND_DIR / "titanic" / "data"
TRAIN_CSV = DATA_DIR / "train.csv"
TEST_CSV = DATA_DIR / "test.csv"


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
        # 학습 데이터 생존율(%) = 생존자 수 / 전체 인원 * 100 (소수 첫째 자리까지)
        survived_count = sum(1 for row in train_data if row["Survived"] == "1")
        survival_rate = round(survived_count / len(train_data) * 100, 1) if train_data else 0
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


if __name__ == "__main__":
    service = TitanicService()
    data = service.extract_train_data()
