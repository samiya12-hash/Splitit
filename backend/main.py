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

# Let the frontend (Live Server, port 5500) call this API from the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
    allow_methods=["*"],
    allow_headers=["*"],
)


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
# POST   /trips/{trip_id}/expenses              -> body: ExpenseCreate
#        (check paid_by and every split_between id belong to this trip!)
# DELETE /trips/{trip_id}/expenses/{expense_id} -> status 204
# GET    /trips/{trip_id}/settle                -> {"balances": {...}, "payments": [...]}
