"""Persistent presentation settings, scoped to their owner."""
from typing import Literal, Annotated
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from sqlalchemy import select
from .auth import same_origin
from .permissions import require_builder
from .database import session
from .db_models import Template, User

router = APIRouter(prefix='/api/templates', dependencies=[Depends(same_origin)])
Period = Annotated[str, StringConstraints(pattern=r'^\d{4}-(0[1-9]|1[0-2])$')]

class Slide(BaseModel):
    model_config = ConfigDict(extra='forbid')
    title: str = Field(max_length=200)
    indicator: str = Field(max_length=500)
    period: Period
    period_end: Period
    report_type: Literal['plan_fact','dynamics','expenses']
    chart_type: Literal['column','bar','line']

    @model_validator(mode='after')
    def check_period(self):
        if self.period.startswith('0000') or self.period_end.startswith('0000'):
            raise ValueError('Некорректный год')
        if self.report_type == 'dynamics' and self.period_end < self.period:
            raise ValueError('Конец периода раньше начала')
        return self

class Config(BaseModel):
    model_config = ConfigDict(extra='forbid')
    version: Literal[1]
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    style: Literal['corporate','minimal','dark']
    include_cover: bool
    subtitle: str = Field(max_length=500)
    author: str = Field(max_length=200)
    unit: Literal['rub','thousand','million']
    decimals: int = Field(ge=0, le=4, strict=True)
    slides: list[Slide] = Field(min_length=1, max_length=30)

class TemplateInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    config: Config

def scoped(actor):
    stmt = select(Template)
    return stmt if actor.role == 'admin' else stmt.where(Template.user_id == actor.id)

def serialize(item):
    return dict(id=item.id, user_id=item.user_id, name=item.name, config=item.config, updated_at=item.updated_at)

def lookup(db, actor, item_id):
    item = db.scalar(scoped(actor).where(Template.id == item_id))
    if item is None:
        raise HTTPException(404, 'Шаблон не найден')
    return item

@router.get('')
def list_templates(actor: User = Depends(require_builder)):
    with session() as db:
        return [serialize(t) for t in db.scalars(scoped(actor).order_by(Template.updated_at.desc(), Template.id.desc()))]

@router.post('', status_code=201)
def create_template(payload: TemplateInput, actor: User = Depends(require_builder)):
    with session() as db:
        item = Template(user_id=actor.id, name=payload.name, config=payload.config.model_dump())
        db.add(item)
        db.commit()
        db.refresh(item)
        return serialize(item)

@router.put('/{item_id}')
def update_template(item_id: int, payload: TemplateInput, actor: User = Depends(require_builder)):
    with session() as db:
        item = lookup(db, actor, item_id)
        item.name, item.config = payload.name, payload.config.model_dump()
        db.commit()
        db.refresh(item)
        return serialize(item)

@router.delete('/{item_id}')
def delete_template(item_id: int, actor: User = Depends(require_builder)):
    with session() as db:
        db.delete(lookup(db, actor, item_id))
        db.commit()
        return {'ok': True}
