from datetime import date
from uuid import uuid4

from sqlmodel import Field, SQLModel


def new_id() -> str:
    return uuid4().hex[:10]  # short, random, hard to guess -> safe in a share link


# ---------- Database tables ----------
class Trip(SQLModel, table=True):
    id: str = Field(default_factory=new_id, primary_key=True)
    name: str


class Member(SQLModel, table=True):
    id: str = Field(default_factory=new_id, primary_key=True)
    trip_id: str = Field(foreign_key="trip.id", index=True)
    name: str
    color: str = "#7C6CFF"


class Expense(SQLModel, table=True):
    id: str = Field(default_factory=new_id, primary_key=True)
    trip_id: str = Field(foreign_key="trip.id", index=True)
    title: str
    amount: float
    paid_by: str = Field(foreign_key="member.id")
    category: str = "other"
    created: date = Field(default_factory=date.today)


class ExpenseSplit(SQLModel, table=True):
    """One row per person who shares an expense (a 'link table')."""
    expense_id: str = Field(foreign_key="expense.id", primary_key=True)
    member_id: str = Field(foreign_key="member.id", primary_key=True)


# ---------- Request bodies (validated by Pydantic) ----------
class TripCreate(SQLModel):
    name: str = Field(min_length=1, max_length=60)


class MemberCreate(SQLModel):
    name: str = Field(min_length=1, max_length=30)


class ExpenseCreate(SQLModel):
    title: str = Field(min_length=1, max_length=80)
    amount: float = Field(gt=0)
    paid_by: str
    split_between: list[str] = Field(min_length=1)
    category: str = "other"
