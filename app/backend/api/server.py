from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from ..clients.keitaro import KeitaroClient
from ..core.config import get_database_url, get_keitaro_settings
from ..core.containers import Container
from ..core.errors import ApiError
from ..database.db import Database
from .routers import add_routers


def create_api_server() -> FastAPI:
    app = FastAPI(lifespan=lifespan)
    app.add_exception_handler(ApiError, handle_api_error)
    add_routers(app)
    return app


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    database = Database(get_database_url())
    try:
        async with httpx.AsyncClient(timeout=5) as http:
            settings = get_keitaro_settings()
            keitaro = KeitaroClient(http, settings.base_url, settings.api_key)
            app.state.container = Container(database, keitaro, settings)
            yield
    finally:
        await database.engine.dispose()


async def handle_api_error(_request: Request, error: ApiError) -> JSONResponse:
    return JSONResponse({"detail": error.detail}, status_code=error.status_code)
