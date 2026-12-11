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
