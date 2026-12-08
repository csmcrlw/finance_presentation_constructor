import hashlib
import os
import secrets
import re
from datetime import datetime, timedelta, timezone
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import select, delete
from sqlalchemy.exc import IntegrityError
from .database import session
from .db_models import User, Session

router = APIRouter(prefix='/api/auth')
passwords = PasswordHasher()
COOKIE = 'presentation_session'
TTL = 7 * 24 * 3600

class Credentials(BaseModel):
    login: str = Field(min_length=3, max_length=64)
    password: str = Field(min_length=1, max_length=128)

def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()

def validate_credentials(login, password):
    if not re.fullmatch(r'[A-Za-z0-9_.-]{3,64}', login) or len(password) < 8:
        raise HTTPException(422, 'Логин: 3–64 латинских символа, цифры, точка, дефис или подчеркивание. Пароль: от 8 символов.')

def public(user):
    return {'id': user.id, 'login': user.login, 'role': user.role}

def bootstrap_admin():
    login = os.getenv('APP_ADMIN_LOGIN', 'admin').lower()
    password = os.getenv('APP_ADMIN_PASSWORD', '')
    with session() as db:
        if db.scalar(select(User.id).where(User.role == 'admin')) is not None:
            return
        validate_credentials(login, password)
        db.add(User(login=login, password_hash=passwords.hash(password), role='admin'))
        db.commit()

def same_origin(request: Request):
    # Reject cross-site browser writes; Vite and production use same-origin API URLs.
    if request.headers.get('sec-fetch-site') == 'cross-site':
        raise HTTPException(403, 'Недопустимый источник запроса')
    origin = request.headers.get('origin')
    if origin:
        from urllib.parse import urlsplit
        if urlsplit(origin).netloc != request.headers.get('host'):
            raise HTTPException(403, 'Недопустимый источник запроса')

def current_user(request: Request):
    token = request.cookies.get(COOKIE)
    if not token or len(token) > 128:
        raise HTTPException(401, 'Войдите в систему')
    with session() as db:
        user = db.scalar(select(User).join(Session, Session.user_id == User.id).where(Session.token_hash == digest(token), Session.expires_at > datetime.now(timezone.utc)))
        if user is None:
            raise HTTPException(401, 'Сессия истекла. Войдите в систему')
        return user

def issue_session(db, user, request, response):
    old = request.cookies.get(COOKIE)
    if old and len(old) <= 128:
        db.execute(delete(Session).where(Session.token_hash == digest(old)))
    db.execute(delete(Session).where(Session.expires_at <= datetime.now(timezone.utc)))
    token = secrets.token_urlsafe(32)
    db.add(Session(user_id=user.id, token_hash=digest(token), expires_at=datetime.now(timezone.utc)+timedelta(seconds=TTL)))
    db.commit()
    response.set_cookie(COOKIE, token, max_age=TTL, httponly=True, secure=os.getenv('APP_COOKIE_SECURE', '0') == '1', samesite='lax', path='/')
    return public(user)

@router.post('/register', dependencies=[Depends(same_origin)])
def register(payload: Credentials, request: Request, response: Response):
    login = payload.login.lower()
    validate_credentials(login, payload.password)
    with session() as db:
        user = User(login=login, password_hash=passwords.hash(payload.password), role='analyst')
        db.add(user)
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise HTTPException(409, 'Логин уже занят')
        return issue_session(db, user, request, response)

@router.post('/login', dependencies=[Depends(same_origin)])
def login(payload: Credentials, request: Request, response: Response):
    with session() as db:
        user = db.scalar(select(User).where(User.login == payload.login.lower()))
        try:
            valid = user is not None and passwords.verify(user.password_hash, payload.password)
        except (VerificationError, InvalidHashError):
            valid = False
        if not valid:
            raise HTTPException(401, 'Неверный логин или пароль')
        return issue_session(db, user, request, response)

@router.get('/me')
def me(user: User = Depends(current_user)):
    return public(user)

@router.post('/logout', dependencies=[Depends(same_origin)])
def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    if token and len(token) <= 128:
        with session() as db:
            db.execute(delete(Session).where(Session.token_hash == digest(token)))
            db.commit()
    response.delete_cookie(COOKIE, path='/')
    return {'status': 'ok'}
