from typing import Optional
from sqlmodel import SQLModel, Field, Relationship
from datetime import datetime
import uuid


# ------------------------
# User Model
# ------------------------
class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(index=True, nullable=False, unique=True)
    password: str
    bank: Optional[str] = None
    authorized: bool = Field(default=False)

    transactions: list["Transaction"] = Relationship(back_populates="user")


# ------------------------
# Receiver Model
# ------------------------
class Receiver(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    vpa: str
    name: str
    user_id: int = Field(foreign_key="user.id")
    default_category: Optional[str] = None
    user_set_name: Optional[str] = None

    transactions: list["Transaction"] = Relationship(back_populates="receiver")


# ------------------------
# Transaction Model
# ------------------------
class Transaction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    amount: str

    from_user_id: int = Field(foreign_key="user.id")
    to_receiver_id: int = Field(foreign_key="receiver.id")

    category: Optional[str] = None
    name: str
    date: str  # <--- Added this line

    user: Optional[User] = Relationship(back_populates="transactions")
    receiver: Optional[Receiver] = Relationship(back_populates="transactions")


class AuthSession(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    session_token: str = Field(default_factory=lambda: str(uuid.uuid4()), index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class UserCredentials(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(index=True, unique=True)
    credentials_json: str  # store the full creds JSON string
    created_at: datetime = Field(default_factory=datetime.utcnow)


class GptTransaction:
    def __init__(self, receiver: str, amount: int, category: str):
        self.receiver = receiver
        self.amount = amount
        self.category = category
