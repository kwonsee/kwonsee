class Passenger:

    def __init__(
        self,
        passenger_id: int,          # PassengerId
        pclass: int,                # Pclass
        name: str,                  # Name
        gender: str,                # Sex
        age: float | None,          # Age
        sib_sp: int,                # SibSp
        parch: int,                 # Parch
        ticket: str,                # Ticket
        fare: float | None,         # Fare
        cabin: str | None,          # Cabin
        embarked: str | None,       # Embarked
    ):
        self.passenger_id = passenger_id
        self.pclass = pclass
        self.name = name
        self.gender = gender
        self.age = age
        self.sib_sp = sib_sp
        self.parch = parch
        self.ticket = ticket
        self.fare = fare
        self.cabin = cabin
        self.embarked = embarked

    def encode_gender(self) -> int:
        # 성별을 숫자로 인코딩한다: male → 1, female → 2 (대소문자 무시)
        gender_codes = {"male": 1, "female": 2}
        code = gender_codes.get(self.gender.strip().lower())
        if code is None:
            raise ValueError(f"알 수 없는 성별 값: {self.gender}")
        return code

    def encode_embarked(self) -> int:
        # 승선 항구를 숫자로 인코딩한다: S → 1, C → 2, Q → 3 (비어 있으면 가장 많은 S로 본다)
        embarked_codes = {"S": 1, "C": 2, "Q": 3}
        embarked = (self.embarked or "S").strip().upper()
        code = embarked_codes.get(embarked)
        if code is None:
            raise ValueError(f"알 수 없는 승선 항구 값: {self.embarked}")
        return code

    def encode_fare(self) -> int:
        # 요금을 3등분해 인코딩한다: 상 → 1, 중 → 2, 하 → 3
        # 경계값은 train.csv 요금의 3분위수(인원이 같도록 나눈 값): 8.6625, 26.0
        # 비어 있으면 가장 싼 값인 하(3)로 본다.
        if self.fare is None:
            return 3
        if self.fare > 26.0:
            return 1
        if self.fare > 8.6625:
            return 2
        return 3

    def encode_age(self) -> int:
        # 나이를 5구간으로 인코딩한다: 유아(0~5세) → 1, 청소년(6~18세) → 2, 청년(19~39세) → 3, 중년(40~59세) → 4, 노년(60세 이상) → 5
        # 비어 있으면 나이 모름 → 0
        if self.age is None:
            return 0
        if self.age < 6:
            return 1
        if self.age < 19:
            return 2
        if self.age < 40:
            return 3
        if self.age < 60:
            return 4
        return 5

    def encode_title(self) -> int:
        # 이름("성, 타이틀. 이름")에서 타이틀을 뽑아 인코딩한다.
        # Mr → 1, Miss·Mlle·Ms → 2, Mrs·Mme → 3, Master → 4, 성직자 → 5, 의사·박사·군인 → 6, 귀족 → 7
        title_codes = {
            "Mr": 1,
            "Miss": 2, "Mlle": 2, "Ms": 2,
            "Mrs": 3, "Mme": 3,
            "Master": 4,
            "Rev": 5,
            "Dr": 6, "Col": 6, "Major": 6, "Capt": 6,
            "Sir": 7, "Lady": 7, "the Countess": 7, "Don": 7, "Dona": 7, "Jonkheer": 7,
        }
        title = self.name.split(",", 1)[-1].split(".", 1)[0].strip()
        code = title_codes.get(title)
        if code is None:
            raise ValueError(f"알 수 없는 타이틀: {title}")
        return code
