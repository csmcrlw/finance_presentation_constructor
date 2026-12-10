"""Application database, separate from the external financial data source."""
import os
from functools import lru_cache
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

class Base(DeclarativeBase):
    pass

@lru_cache(maxsize=1)
def engine():
    url = os.environ['APP_DATABASE_URL']
    if not url.startswith('postgresql+psycopg://'):
        raise ValueError('APP_DATABASE_URL must use PostgreSQL with psycopg')
    return create_engine(url, pool_pre_ping=True)

def session():
    return sessionmaker(bind=engine(), expire_on_commit=False)()

def init_db():
    from .presentation_storage import initialize_storage
    from . import db_models
    with engine().begin() as conn:
        conn.execute(text("SELECT pg_advisory_xact_lock(20261208)"))
        Base.metadata.create_all(conn)
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(254)"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT false"))
        conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email)"))
        initialize_storage(conn)

if __name__ == '__main__':
    init_db()
