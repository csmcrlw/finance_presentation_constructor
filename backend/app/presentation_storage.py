import base64
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from sqlalchemy import text


def cipher():
    try:
        key = bytes.fromhex(os.environ["APP_PRESENTATION_KEY"])
        if len(key) != 32:
            raise ValueError
        return AESGCM(key)
    except (KeyError, ValueError):
        raise RuntimeError("APP_PRESENTATION_KEY должен содержать 64 шестнадцатеричные цифры") from None


def seal(aes, data, context):
    nonce = os.urandom(12)
    return nonce + aes.encrypt(nonce, data, context)


def unseal(aes, data, context):
    return aes.decrypt(data[:12], data[12:], context)


def context(item_id, owner_id, field):
    return f"presentations:v1:{item_id}:{owner_id}:{field}".encode("ascii")


def encode_fields(aes, item_id, owner_id, title, content):
    encrypted_title = seal(aes, title.encode("utf-8"), context(item_id, owner_id, "title"))
    return (base64.b64encode(encrypted_title).decode("ascii"),
            seal(aes, content, context(item_id, owner_id, "pptx")))


def decode_title(aes, row):
    return unseal(aes, base64.b64decode(row.title, validate=True),
                  context(row.id, row.user_id, "title")).decode("utf-8")


def initialize_storage(conn):
    aes = cipher()
    conn.execute(text("""CREATE TABLE IF NOT EXISTS presentation_storage_key (
        id integer PRIMARY KEY CHECK (id = 1), verifier bytea NOT NULL)"""))
    verifier = conn.scalar(text("SELECT verifier FROM presentation_storage_key WHERE id = 1"))
    marker = b"presentation-storage-v1"
    if verifier is not None:
        try:
            if unseal(aes, verifier, marker) != marker:
                raise ValueError
        except (InvalidTag, ValueError):
            raise RuntimeError("Ключ шифрования не соответствует базе презентаций") from None
        return

    conn.execute(text("ALTER TABLE presentations ALTER COLUMN title TYPE text"))
    last_id = None
    while True:
        where = "" if last_id is None else "WHERE id > :last_id"
        row = conn.execute(text(f"SELECT id, user_id, title, content FROM presentations {where} ORDER BY id LIMIT 1"),
                           {"last_id": last_id}).first()
        if row is None:
            break
        title, content = encode_fields(aes, row.id, row.user_id, row.title, row.content)
        conn.execute(text("UPDATE presentations SET title = :title, content = :content WHERE id = :id"),
                     {"title": title, "content": content, "id": row.id})
        last_id = row.id
    conn.execute(text("INSERT INTO presentation_storage_key VALUES (1, :verifier)"),
                 {"verifier": seal(aes, marker, marker)})
