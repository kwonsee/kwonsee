from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, StringConstraints


class GameModel:
    def __init__(self):
        pass


class GamePrompt(BaseModel):
    id: int
    title: str
    content: str
    updated_at: datetime


class GamePromptList(BaseModel):
    prompts: list[GamePrompt]


class GamePromptRequest(BaseModel):
    title: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)
    ]
    content: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10000)
    ]
