"""Application database, separate from the external financial data source."""
import os
from functools import lru_cache
from sqlalchemy import create_engine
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
    from . import db_models
    Base.metadata.create_all(engine())

if __name__ == '__main__':
    init_db()
