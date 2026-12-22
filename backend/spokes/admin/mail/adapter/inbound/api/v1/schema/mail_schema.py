from pydantic import BaseModel


class AddressBookMember(BaseModel):
    id: int
    name: str
    email: str
    team: str


class AddressBook(BaseModel):
    items: list[AddressBookMember]
    total_count: int
