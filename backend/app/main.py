from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
import asyncio
import json
import logging
import os
import shutil
import sys

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .loader import MAX_BYTES, load_file, load_sql
from .validation import validate_and_prepare
from .models import ReportOptions
from .orchestrator import run_report

from .database import init_db
from .auth import router, bootstrap_admin, same_origin
from .permissions import router as users_router, require_builder
from .templates import router as templates_router
from .presentations import router as presentations_router, save_presentation
from .db_models import User

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")

@asynccontextmanager
async def lifespan(app: FastAPI):
    await asyncio.to_thread(init_db)
    await asyncio.to_thread(bootstrap_admin)
    with TemporaryDirectory(prefix="vkr_reports_") as folder:
        app.state.workspace = Path(folder)
        yield

app = FastAPI(title="Генератор управленческих презентаций", lifespan=lifespan)

app.include_router(router)
app.include_router(users_router)
app.include_router(templates_router)
app.include_router(presentations_router)

class SqlRequest(BaseModel):
    database_url: str
    query: str
    period: str
    title: str = "Управленческая презентация"
    template: str = "standard"
    chart_type: str = "column"
    style: str = "corporate"
    include_cover: bool = True
    subtitle: str = ""
    author: str = ""
    report_type: str = "plan_fact"
    period_end: str = ""
    indicator: str = ""
    one_chart_per_slide: bool = False
    slides_config: list[dict] | None = None
    unit: str = "rub"
    decimals: int = 2


def fail(exc: Exception):
    if isinstance(exc, ValueError):
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    logging.error("Ошибка формирования отчета: %s", type(exc).__name__)
    raise HTTPException(status_code=500, detail="Не удалось сформировать презентацию") from exc

@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.post("/api/generate/file", dependencies=[Depends(same_origin), Depends(require_builder)])
async def generate_file(file: UploadFile = File(...), period: str = Form(...),
                        title: str = Form("Управленческая презентация"), template: str = Form("standard"),
                        chart_type: str = Form("column"), style: str = Form("corporate"),
                        include_cover: bool = Form(True), subtitle: str = Form(""), author: str = Form(""),
                        report_type: str = Form("plan_fact"), period_end: str = Form(""), indicator: str = Form(""),
                        one_chart_per_slide: bool = Form(False), slides_config: str = Form(""), unit: str = Form("rub"), decimals: int = Form(2), actor: User = Depends(require_builder)):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in {".csv", ".xlsx", ".sql"}:
        raise HTTPException(422, "Допустимы CSV, XLSX и SQL-файлы")
    with TemporaryDirectory(dir=app.state.workspace) as folder:
        incoming = Path(folder) / ("source" + suffix)
        size = 0
        with incoming.open("wb") as target:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_BYTES:
                    raise HTTPException(413, "Размер файла превышает 100 МБ")
                target.write(chunk)
        try:
            configs = json.loads(slides_config) if slides_config else None
            dest = Path(folder) / "report.pptx"
            result = await asyncio.to_thread(run_report, ReportOptions(period, title, template, chart_type, style, include_cover, subtitle, author, report_type, period_end, indicator, one_chart_per_slide, configs, unit, decimals), dest, incoming)
            await asyncio.to_thread(save_presentation, actor.id, title, dest, result.slides)
            # FileResponse needs the file until transmission completes. Copy to workspace and return it.
            from uuid import uuid4
            exported = app.state.workspace / f"{uuid4().hex}.pptx"
            shutil.copy2(dest, exported)
            from starlette.background import BackgroundTask
            return FileResponse(exported, filename="report.pptx", media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
                                background=BackgroundTask(lambda: exported.unlink(missing_ok=True)))
        except HTTPException:
            raise
        except Exception as exc:
            fail(exc)

@app.post("/api/generate/sql", dependencies=[Depends(same_origin), Depends(require_builder)])
async def generate_sql(payload: SqlRequest, actor: User = Depends(require_builder)):
    from uuid import uuid4
    dest = app.state.workspace / f"{uuid4().hex}.pptx"
    try:
        result = await asyncio.to_thread(run_report, ReportOptions(payload.period, payload.title, payload.template, payload.chart_type,
                                                               payload.style, payload.include_cover, payload.subtitle, payload.author, payload.report_type, payload.period_end, payload.indicator, payload.one_chart_per_slide, payload.slides_config, payload.unit, payload.decimals),
                                dest, None, payload.database_url, payload.query)
        await asyncio.to_thread(save_presentation, actor.id, payload.title, dest, result.slides)
        from starlette.background import BackgroundTask
        return FileResponse(dest, filename="report.pptx", media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
                            background=BackgroundTask(lambda: dest.unlink(missing_ok=True)))
    except HTTPException:
        dest.unlink(missing_ok=True)
        raise
    except Exception as exc:
        dest.unlink(missing_ok=True)
        fail(exc)

def preview(frame):
    frame = validate_and_prepare(frame)
    return {"count": len(frame), "rows": frame.head(10).to_dict("records"),
            "periods": sorted(frame.period.unique().tolist()),
            "categories": sorted(frame.category.unique().tolist()),
            "expenses": sorted(frame.loc[frame.kind == "expense", "category"].unique().tolist())}

@app.post("/api/preview/file", dependencies=[Depends(same_origin), Depends(require_builder)])
async def preview_file(file: UploadFile = File(...)):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in {".csv", ".xlsx", ".sql"}:
        raise HTTPException(422, "Допустимы CSV, XLSX и SQL-файлы")
    with TemporaryDirectory(dir=app.state.workspace) as folder:
        path = Path(folder) / ("source" + suffix)
        size = 0
        with path.open("wb") as target:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_BYTES:
                    raise HTTPException(413, "Размер файла превышает 100 МБ")
                target.write(chunk)
        try:
            return await asyncio.to_thread(lambda: preview(load_file(path)))
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except Exception as exc:
            logging.error("Ошибка предпросмотра: %s", type(exc).__name__)
            raise HTTPException(500, "Не удалось проверить данные") from exc

class PreviewSql(BaseModel):
    database_url: str
    query: str

@app.post("/api/preview/sql", dependencies=[Depends(same_origin), Depends(require_builder)])
async def preview_sql(payload: PreviewSql):
    try:
        return await asyncio.to_thread(lambda: preview(load_sql(payload.database_url, payload.query)))
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    except Exception as exc:
        logging.error("Ошибка предпросмотра: %s", type(exc).__name__)
        raise HTTPException(500, "Не удалось проверить данные") from exc

static_dir = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent)) / "static"
if static_dir.is_dir():
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="frontend")
