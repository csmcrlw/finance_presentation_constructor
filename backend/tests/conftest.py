import os
import secrets
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from app.database import engine
from app.main import app


@pytest.fixture
def api(monkeypatch):
    address = os.getenv("TEST_DATABASE_URL")
    if not address:
        pytest.fail("Задайте TEST_DATABASE_URL для отдельной БД presentations_test или используйте compose.test.yaml")
    url = make_url(address)
    if url.drivername != "postgresql+psycopg" or url.database != "presentations_test":
        pytest.fail("Для тестов требуется отдельная база PostgreSQL presentations_test")
    schema = "pytest_" + uuid4().hex
    control = create_engine(url)
    try:
        with control.begin() as conn:
            conn.execute(text(f"CREATE SCHEMA {schema}"))
        scoped = url.update_query_dict({"options": f"-csearch_path={schema}"})
        monkeypatch.setenv("APP_DATABASE_URL", scoped.render_as_string(hide_password=False))
        monkeypatch.setenv("APP_ADMIN_PASSWORD", "test-password")
        monkeypatch.setenv("APP_ADMIN_LOGIN", "admin")
        monkeypatch.setenv("APP_COOKIE_SECURE", "0")
        monkeypatch.setenv("APP_PRESENTATION_KEY", secrets.token_hex(32))
        monkeypatch.delenv("REPORT_DATABASE_URL", raising=False)
        monkeypatch.setenv("REPORT_ENABLE_DATABASE", "0")
        engine.cache_clear()
        with TestClient(app) as client:
            yield client
    finally:
        if engine.cache_info().currsize:
            engine().dispose()
        engine.cache_clear()
        with control.begin() as conn:
            conn.execute(text(f"DROP SCHEMA IF EXISTS {schema} CASCADE"))
        control.dispose()


@pytest.fixture
def client(api):
    response = api.post("/api/auth/login", json={"login": "admin", "password": "test-password"})
    assert response.status_code == 200, response.text
    return api
