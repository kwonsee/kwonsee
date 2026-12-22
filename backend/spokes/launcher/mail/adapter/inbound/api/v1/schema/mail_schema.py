from pydantic import BaseModel


class MailItem(BaseModel):
    id: int
    reply_to: str
    message: str
    attachment_names: list[str]
    created_at: str


class MailPage(BaseModel):
    items: list[MailItem]
    page: int
    page_size: int
    total_count: int
    total_pages: int
