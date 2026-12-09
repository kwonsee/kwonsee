# 타이타닉 서비스: CSV 데이터를 읽고 통계 카드 값을 계산한다 (비즈니스 로직).
import csv
import sys
from pathlib import Path

# 이 파일을 직접 실행(python titanic_service.py)할 때도 titanic 패키지를 찾도록 backend 폴더를 경로에 추가
BACKEND_DIR = Path(__file__).resolve().parents[2]
if str(BACKEND_DIR) not in sys.path:
    sys.path.append(str(BACKEND_DIR))

from titanic.model.titanic_model import StatCard  # noqa: E402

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

    def extract_test_data_with_survival_rate(self) -> list[dict[str, str | float]]:
        # test.csv 각 행에 학습 데이터 생존율(train_survival_rate)을 함께 담는다.
        survival_rate = self.calc_train_survival_rate(self.extract_train_data())
        test_data = self.extract_test_data()
        for row in test_data:
            row["train_survival_rate"] = survival_rate
        return test_data

    def get_stat_cards(self) -> list[StatCard]:
        # 프론트 통계 카드 4개의 값을 계산한다.
        train_data = self.extract_train_data()
        test_data = self.extract_test_data()

        train_count = len(train_data)
        test_count = len(test_data)
        survived_count = sum(1 for row in train_data if row["Survived"] == "1")
        survival_rate = self.calc_train_survival_rate(train_data)

        return [
            StatCard(label="학습 데이터", value=train_count, unit="명"),
            StatCard(label="테스트 데이터", value=test_count, unit="명"),
            StatCard(label="학습 데이터 생존자", value=survived_count, unit="명"),
            StatCard(label="학습 데이터 생존율", value=survival_rate, unit="%"),
        ]


if __name__ == "__main__":
    service = TitanicService()
    data = service.extract_train_data()
