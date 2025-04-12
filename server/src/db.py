import src.models
from sqlmodel import SQLModel, create_engine

# Use SQLite for dev
DATABASE_URL = "sqlite:///./app.db"

# If you want PostgreSQL later:
# DATABASE_URL = "postgresql+psycopg2://user:password@localhost/dbname"

engine = create_engine(DATABASE_URL, echo=True)


def init_db():
    SQLModel.metadata.create_all(engine)
