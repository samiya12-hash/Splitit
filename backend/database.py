from sqlmodel import Session, SQLModel, create_engine

engine = create_engine(
    "sqlite:///splitit.db",
    connect_args={"check_same_thread": False},  # needed for SQLite + FastAPI
)


def create_db() -> None:
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
