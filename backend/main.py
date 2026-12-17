import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

from .database import create_db, get_session
from .logic import calculate_balances, settle_up
from .models import Expense, ExpenseCreate, ExpenseSplit, Member, MemberCreate, Trip, TripCreate
COLORS = ["#6EC6FF", "#FFD23F", "#B79CFF", "#FF8FB1", "#5BD9A0", "#FF6B6B"]

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db()  # creates splitit.db and the tables on first run
    yield


app = FastAPI(title="splitit API", lifespan=lifespan)
# Which websites may call this API? Online, Render sets ALLOWED_ORIGINS.
# On your laptop it's empty → only Live Server is allowed.
ALLOWED_ORIGINS = os.environ.get(
    "ALLOWED_ORIGINS", "http://127.0.0.1:5500,http://localhost:5500"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Health check: "is the server alive?" ----------
@app.get("/")
def health():
    return {"status": "ok"}


# ---------- Worked example: create a trip ----------
@app.post("/trips", status_code=201)
def create_trip(data: TripCreate, session: Session = Depends(get_session)) -> Trip:
    trip = Trip(name=data.name)
    session.add(trip)
    session.commit()
    session.refresh(trip)  # reload it so trip.id is filled in
    return trip


# ---------- Helper you will reuse in every endpoint ----------
def get_trip_or_404(trip_id: str, session: Session) -> Trip:
    trip = session.get(Trip, trip_id)
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip
def split_ids(expense_id: str, session: Session) -> list[str]:
    rows = session.exec(
        select(ExpenseSplit).where(ExpenseSplit.expense_id == expense_id)
    ).all()
    return [row.member_id for row in rows]


def expense_out(expense: Expense, session: Session) -> dict:
    # all the expense's columns + its split list, ready to send as JSON
    return {**expense.model_dump(), "split_between": split_ids(expense.id, session)}

# ---------- TODO: your endpoints ----------
# GET    /trips/{trip_id}                       -> trip + members + expenses
@app.get("/trips/{trip_id}")
def get_trip(trip_id: str, session: Session = Depends(get_session)):
    trip = get_trip_or_404(trip_id,session)
    members = session.exec(select(Member).where(Member.trip_id==trip_id)).all()
    expenses = session.exec(select(Expense).where(Expense.trip_id==trip_id)).all()
    return {
        "trip": trip,
        "members": members, 
        "expenses": [expense_out(e, session) for e in expenses],
    }
# POST   /trips/{trip_id}/members               -> body: MemberCreate
@app.post("/trips/{trip_id}/members",status_code=201)
def add_member(trip_id: str, data: MemberCreate, session: Session = Depends(get_session)) -> Member:
    # 1. the trip must exist (404 if not)
    get_trip_or_404(trip_id, session)
    members = session.exec(select(Member).where(Member.trip_id == trip_id)).all()

    # 3. clean the name and check it
    name = data.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Type a name first!")
    if any(m.name.lower() == name.lower() for m in members):
        raise HTTPException(status_code=400, detail=f"{name} is already in the squad")

    # 4. create, save, return
    member = Member(
        trip_id=trip_id,
        name=name,
        color=COLORS[len(members) % len(COLORS)],
    )
    session.add(member)
    session.commit()
    session.refresh(member)
    return member
# DELETE /trips/{trip_id}/members/{member_id}   -> 400 if they are in an expense
@app.delete("/trips/{trip_id}/members/{member_id}", status_code=204)
def delete_member(trip_id: str, member_id: str, session: Session = Depends(get_session)) -> None:
    # 1. the trip must exist (404 if not)
    get_trip_or_404(trip_id, session)

    # 2. the member must exist AND belong to this trip
    member = session.get(Member, member_id)
    if member is None or member.trip_id != trip_id:
        raise HTTPException(status_code=404, detail="Member not found")

    # 3. they can't leave if they paid for, or share, an expense
    paid = session.exec(select(Expense).where(Expense.paid_by == member_id)).first()
    shares = session.exec(select(ExpenseSplit).where(ExpenseSplit.member_id == member_id)).first()
    if paid or shares:
        raise HTTPException(
            status_code=400,
            detail=f"{member.name} is in an expense, so they can't leave the squad yet.",
        )

    # 4. delete and save (204 = nothing to send back)
    session.delete(member)
    session.commit()

# POST   /trips/{trip_id}/expenses              -> body: ExpenseCreate
#        (check paid_by and every split_between id belong to this trip!)
@app.post("/trips/{trip_id}/expenses",status_code=201)
def add_expense(trip_id: str, data: ExpenseCreate, session: Session = Depends(get_session)) -> dict:
    get_trip_or_404(trip_id, session)
    members = session.exec(select(Member).where(Member.trip_id==trip_id)).all()
    member_ids = {m.id for m in members}
    if data.paid_by not in member_ids:
        raise HTTPException(status_code=400,detail="The payer is not in this trip")
    if not set(data.split_between)<=set(member_ids):
        raise HTTPException(status_code=400,detail="Someone in the split isn't in the trip")
    title = data.title.strip()
    if not title:
        raise HTTPException(status_code=400,detail="Give it a name")
    expense = Expense(
        trip_id = trip_id,
        title = title,
        amount = data.amount,
        paid_by=data.paid_by,
        category = data.category,
    )
    session.add(expense)
    for ids in set(data.split_between):
        session.add(ExpenseSplit(expense_id=expense.id ,member_id=ids))
    session.commit()
    session.refresh(expense)
    return expense_out(expense,session)
# DELETE /trips/{trip_id}/expenses/{expense_id} -> status 204
@app.delete("/trips/{trip_id}/expenses/{expense_id}", status_code=204)
def delete_expense(trip_id: str, expense_id: str, session: Session = Depends(get_session)) -> None:
    get_trip_or_404(trip_id, session)

    # 1. the expense must exist AND belong to this trip
    expense = session.get(Expense, expense_id)
    if expense is None or expense.trip_id != trip_id:
        raise HTTPException(status_code=404, detail="Expense not found")

    # 2. delete the children first: its split rows
    rows = session.exec(
        select(ExpenseSplit).where(ExpenseSplit.expense_id == expense_id)
    ).all()
    for row in rows:
        session.delete(row)

    # 3. then the parent: the expense itself
    session.delete(expense)
    session.commit()
# GET    /trips/{trip_id}/settle                -> {"balances": {...}, "payments": [...]}
@app.get("/trips/{trip_id}/settle")
def get_settlement(trip_id: str, session: Session = Depends(get_session)) -> dict:
    # 1. the trip must exist (404 if not)
    get_trip_or_404(trip_id, session)

    # 2. read this trip's members and expenses
    members = session.exec(select(Member).where(Member.trip_id == trip_id)).all()
    expenses = session.exec(select(Expense).where(Expense.trip_id == trip_id)).all()

    # 3. turn the database objects into the plain data logic.py expects
    member_ids = [m.id for m in members]
    expense_dicts = [expense_out(e, session) for e in expenses]

    # 4. do the maths
    balances = calculate_balances(member_ids, expense_dicts)
    payments = settle_up(balances)
    return {"balances": balances, "payments": payments}
