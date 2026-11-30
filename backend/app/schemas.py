from typing import Optional

from pydantic import BaseModel


class RegisterIn(BaseModel):
    username: str
    password: str
    email: Optional[str] = None


class LoginIn(BaseModel):
    username: str
    password: str


class GoogleIn(BaseModel):
    id_token: str


class RunCreate(BaseModel):
    level_code: str


class RunFinish(BaseModel):
    time_ms: int
    coins: int
    score: int
