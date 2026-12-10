import os
import secrets

import pytest
from cryptography.exceptions import InvalidTag
from sqlalchemy import select, text

from app.auth import passwords
from app.database import engine, init_db, session
from app.db_models import Presentation, User
from app.presentation_storage import cipher, context, unseal


def login(api, name):
    api.cookies.clear()
    response = api.post("/api/auth/login", json={"login": name, "password": "test-password"})
    assert response.status_code == 200, response.text


def test_private_storage_and_publication(api):
    history = "/api/presentations"
    assert api.get(history).status_code == 401
    with session() as db:
        hashed = passwords.hash("test-password")
        for login_name, role in (("owner", "analyst"), ("other", "analyst"), ("reader", "manager")):
            db.add(User(login=login_name, role=role, password_hash=hashed))
        db.commit()

    login(api, "owner")
    title = "Финансовый план"
    response = api.post("/api/generate/file", data={"period": "2026-01", "title": title},
                        files={"file": ("sample.csv", b"period,category,plan,fact\n2026-01,A,1,2\n")})
    assert response.status_code == 200, response.text
    original = response.content
    [entry] = api.get(history).json()
    assert entry["title"] == title and not entry["published"]
    url = f"{history}/{entry['id']}"
    download = url + "/download"
    assert api.get(download).content == original
    with session() as db:
        row = db.get(Presentation, entry["id"])
        assert title not in row.title and original[:4] == b"PK\x03\x04"
        assert original not in row.content
        with pytest.raises(InvalidTag):
            unseal(cipher(), row.content, context(row.id + 1, row.user_id, "pptx"))
        corrupted = row.content[:-1] + bytes([row.content[-1] ^ 1])
        with pytest.raises(InvalidTag):
            unseal(cipher(), corrupted, context(row.id, row.user_id, "pptx"))

    for name in ("other", "reader"):
        login(api, name)
        assert api.get(history).json() == []
        assert api.get(download).status_code == 404
        expected = 404 if name == "other" else 403
        assert api.patch(url, json={"published": True}).status_code == expected
        assert api.delete(url).status_code == expected

    login(api, "owner")
    assert api.patch(url, json={"published": True}).status_code == 200
    login(api, "reader")
    assert api.get(history).json()[0]["title"] == title
    assert api.get(download).content == original
    login(api, "admin")
    assert api.get(download).content == original
    assert api.patch(url, json={"published": False}).status_code == 200
    login(api, "reader")
    assert api.get(download).status_code == 404
    login(api, "owner")
    assert api.delete(url).status_code == 204
    assert api.get(history).json() == []


def test_legacy_history_survives_migration_and_restart(client, monkeypatch):
    title = "Отчет за октябрь"
    content = b"existing PPTX data"
    with engine().begin() as conn:
        conn.execute(text("DROP TABLE presentation_storage_key"))
        conn.execute(text("ALTER TABLE presentations ALTER COLUMN title TYPE varchar(200)"))
        item_id = conn.scalar(text("""INSERT INTO presentations (user_id,title,content,slides,published)
            SELECT id,:title,:content,3,true FROM users WHERE login='admin' RETURNING id"""),
                              {"title": title, "content": content})
    init_db()
    with session() as db:
        encrypted = db.execute(select(Presentation.title, Presentation.content)).one()
        assert encrypted.title != title and encrypted.content != content
    init_db()
    with session() as db:
        assert db.execute(select(Presentation.title, Presentation.content)).one() == encrypted
    [row] = client.get("/api/presentations").json()
    assert (row["id"], row["title"], row["slides"], row["published"]) == (item_id, title, 3, True)
    assert client.get(f"/api/presentations/{item_id}/download").content == content

    original_key = os.environ["APP_PRESENTATION_KEY"]
    monkeypatch.setenv("APP_PRESENTATION_KEY", secrets.token_hex(32))
    with pytest.raises(RuntimeError, match="не соответствует"):
        init_db()
    monkeypatch.delenv("APP_PRESENTATION_KEY")
    with pytest.raises(RuntimeError, match="APP_PRESENTATION_KEY"):
        init_db()
    monkeypatch.setenv("APP_PRESENTATION_KEY", original_key)
    init_db()
    assert client.get(f"/api/presentations/{item_id}/download").content == content
