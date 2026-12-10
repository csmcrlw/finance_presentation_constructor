from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, StrictBool
from sqlalchemy import select
from .auth import current_user, same_origin
from .presentation_storage import cipher, context, decode_title, encode_fields, unseal
from .permissions import require_builder
from .database import session
from .db_models import Presentation, User

router = APIRouter(prefix='/api/presentations', dependencies=[Depends(same_origin)])
MEDIA = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'


def save_presentation(actor_id: int, title: str, path: Path, slides: int):
    with session() as db:
        actor = db.get(User, actor_id)
        if actor is None or actor.role not in ('admin', 'analyst'):
            raise HTTPException(403, 'Недостаточно прав')
        item = Presentation(user_id=actor_id, title="", content=b"", slides=slides, published=False)
        db.add(item)
        db.flush()
        item.title, item.content = encode_fields(cipher(), item.id, actor_id,
                                                 title.strip()[:200] or 'Управленческая презентация',
                                                 path.read_bytes())
        db.commit()


def scoped(actor, stmt):
    if actor.role == 'admin':
        return stmt
    if actor.role == 'analyst':
        return stmt.where(Presentation.user_id == actor.id)
    return stmt.where(Presentation.published.is_(True))


@router.get('')
def list_presentations(actor: User = Depends(current_user)):
    stmt = select(Presentation.id, Presentation.title, Presentation.user_id, User.login.label('author'),
                  Presentation.slides, Presentation.published, Presentation.created_at).join(User, User.id == Presentation.user_id)
    with session() as db:
        rows = db.execute(scoped(actor, stmt).order_by(Presentation.created_at.desc(), Presentation.id.desc()))
        aes = cipher()
        return [dict(row._mapping, title=decode_title(aes, row)) for row in rows]


def lookup(db, actor, item_id, lock=False):
    stmt = scoped(actor, select(Presentation).where(Presentation.id == item_id))
    item = db.scalar(stmt.with_for_update() if lock else stmt)
    if item is None:
        raise HTTPException(404, 'Презентация не найдена')
    return item


@router.get('/{item_id}/download')
def download(item_id: int, actor: User = Depends(current_user)):
    with session() as db:
        item = lookup(db, actor, item_id)
        content = unseal(cipher(), item.content, context(item.id, item.user_id, "pptx"))
        return Response(content, media_type=MEDIA, headers={'Content-Disposition': 'attachment; filename="report.pptx"', 'Cache-Control': 'private, no-store'})


class Publication(BaseModel):
    published: StrictBool


@router.patch('/{item_id}')
def publish(item_id: int, payload: Publication, actor: User = Depends(require_builder)):
    with session() as db:
        item = lookup(db, actor, item_id, lock=True)
        item.published = payload.published
        db.commit()
        return {'id': item.id, 'published': item.published}


@router.delete('/{item_id}', status_code=204)
def delete(item_id: int, actor: User = Depends(require_builder)):
    with session() as db:
        db.delete(lookup(db, actor, item_id, lock=True))
        db.commit()
    return Response(status_code=204)
