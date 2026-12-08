"""Server-side role checks and administrator operations."""
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from .auth import current_user, public, same_origin
from .database import session
from .db_models import User

router = APIRouter(prefix='/api/users')

def require_builder(user: User = Depends(current_user)):
    if user.role not in ('admin', 'analyst'):
        raise HTTPException(403, 'Недостаточно прав для создания презентаций')
    return user

def require_admin(user: User = Depends(current_user)):
    if user.role != 'admin':
        raise HTTPException(403, 'Требуются права администратора')
    return user

class RoleChange(BaseModel):
    role: Literal['admin', 'analyst', 'manager']

@router.get('')
def list_users(actor: User = Depends(require_admin)):
    with session() as db:
        return [public(user) for user in db.scalars(select(User).order_by(User.id))]

@router.patch('/{user_id}/role', dependencies=[Depends(same_origin)])
def change_role(user_id: int, payload: RoleChange, actor: User = Depends(require_admin)):
    if user_id == actor.id:
        raise HTTPException(409, 'Нельзя изменить собственную роль')
    with session() as db:
        # Serialize role changes, including concurrent changes by administrators.
        users = list(db.scalars(select(User).order_by(User.id).with_for_update()))
        current = next((u for u in users if u.id == actor.id), None)
        if current is None or current.role != 'admin':
            raise HTTPException(403, 'Требуются права администратора')
        target = next((u for u in users if u.id == user_id), None)
        if target is None:
            raise HTTPException(404, 'Пользователь не найден')
        target.role = payload.role
        db.commit()
        return public(target)
