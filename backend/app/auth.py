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
from .db_models import User, Session, EmailToken
from email_validator import validate_email, EmailNotValidError
from .mailer import send_link
from sqlalchemy import or_

router = APIRouter(prefix='/api/auth')
passwords = PasswordHasher()
COOKIE = 'presentation_session'
TTL = 7 * 24 * 3600

class Credentials(BaseModel):
    login: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)

class Registration(Credentials):
    email: str = Field(max_length=254)

class EmailRequest(BaseModel):
    email: str = Field(max_length=254)

class TokenRequest(BaseModel):
    token: str = Field(min_length=20, max_length=128)

class ResetRequest(TokenRequest):
    password: str = Field(min_length=8, max_length=128)

def normalize_email(value):
    try:
        return validate_email(value.strip(), check_deliverability=False).normalized.lower()
    except EmailNotValidError:
        raise HTTPException(422, 'Некорректный email')

def send_token(db, user, purpose):
    now = datetime.now(timezone.utc)
    existing = db.scalar(select(EmailToken).where(EmailToken.user_id == user.id, EmailToken.purpose == purpose, EmailToken.expires_at > now + timedelta(minutes=29)))
    if existing:
        return
    db.execute(delete(EmailToken).where(EmailToken.user_id == user.id, EmailToken.purpose == purpose))
    token = secrets.token_urlsafe(32)
    db.add(EmailToken(user_id=user.id, token_hash=digest(token), purpose=purpose, expires_at=now + timedelta(minutes=30)))
    send_link(user.email, purpose, token)
    db.commit()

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
def register(payload: Registration, request: Request, response: Response):
    login = payload.login.lower()
    validate_credentials(login, payload.password)
    with session() as db:
        user = User(login=login, email=normalize_email(payload.email), password_hash=passwords.hash(payload.password), role='analyst')
        db.add(user)
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise HTTPException(409, 'Логин или email уже занят')
        send_token(db, user, 'verify')
        return {'status': 'verification_required'}

@router.post('/login', dependencies=[Depends(same_origin)])
def login(payload: Credentials, request: Request, response: Response):
    with session() as db:
        user = db.scalar(select(User).where(or_(User.login == payload.login.lower(), User.email == payload.login.strip().lower())))
        try:
            valid = user is not None and passwords.verify(user.password_hash, payload.password)
        except (VerificationError, InvalidHashError):
            valid = False
        if not valid:
            raise HTTPException(401, 'Неверный логин или пароль')
        if user.email and not user.email_verified:
            raise HTTPException(403, 'Подтвердите электронную почту')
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

@router.post('/request-link', dependencies=[Depends(same_origin)])
def request_link(payload: EmailRequest, purpose: str = 'reset'):
    if purpose not in ('verify', 'reset'):
        raise HTTPException(422, 'Недопустимое действие')
    email = normalize_email(payload.email)
    with session() as db:
        user = db.scalar(select(User).where(User.email == email).with_for_update())
        if user and ((purpose == 'verify' and not user.email_verified) or (purpose == 'reset' and user.email_verified)):
            send_token(db, user, purpose)
    return {'status': 'ok'}

def consume(db, token, purpose):
    row = db.scalar(select(EmailToken).where(EmailToken.token_hash == digest(token), EmailToken.purpose == purpose, EmailToken.expires_at > datetime.now(timezone.utc)).with_for_update())
    if not row:
        raise HTTPException(400, 'Ссылка недействительна или устарела')
    user = db.get(User, row.user_id)
    db.delete(row)
    return user

@router.post('/verify-email', dependencies=[Depends(same_origin)])
def verify_email(payload: TokenRequest):
    with session() as db:
        user = consume(db, payload.token, 'verify')
        user.email_verified = True
        db.commit()
    return {'status': 'ok'}

@router.post('/reset-password', dependencies=[Depends(same_origin)])
def reset_password(payload: ResetRequest):
    with session() as db:
        user = consume(db, payload.token, 'reset')
        user.password_hash = passwords.hash(payload.password)
        db.execute(delete(Session).where(Session.user_id == user.id))
        db.commit()
    return {'status': 'ok'}
