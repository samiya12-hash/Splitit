import os
from sqlmodel import Session, SQLModel, create_engine

# Online, Render gives us DATABASE_URL (the Neon Postgres). On your laptop it's empty → SQLite.
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///splitit.db")

# Neon's URL starts with postgresql:// → tell SQLAlchemy to use the psycopg driver
for prefix in ("postgresql://", "postgres://"):
    if DATABASE_URL.startswith(prefix):
        DATABASE_URL = DATABASE_URL.replace(prefix, "postgresql+psycopg://", 1)

if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
else:
    engine = create_engine(DATABASE_URL, pool_pre_ping=True)   # checks the connection is alive first


def create_db() -> None:
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
