import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

import httpx
from fastapi import Depends, FastAPI, HTTPException, Path, Request
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy.ext.asyncio import AsyncSession

from .core.config import get_database_url
from .database.db import Database
from .database.models import DraftOffer
from .drafts import DraftAction, get_stream_drafts, update_stream_draft


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    database = Database(get_database_url())
    app.state.database = database
    try:
        yield
    finally:
        await database.engine.dispose()


app = FastAPI(lifespan=lifespan)


async def get_db_session(request: Request) -> AsyncIterator[AsyncSession]:
    database: Database = request.app.state.database
    async with database.sessions() as session:
        yield session


DbSession = Annotated[AsyncSession, Depends(get_db_session)]


class CampaignInput(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    country_code: str = Field(pattern=r"^[A-Z]{2}$")
    offer_id: int = Field(gt=0, strict=True)


class StreamDraftChange(BaseModel):
    action: DraftAction
    offer_id: int = Field(gt=0, strict=True)

@app.get("/")
def campaign_form():
    pass

@app.post("/api/campaigns", status_code=201)
async def receive_campaign(campaign: CampaignInput):
    created = await keitaro_request(
        "POST",
        "/campaigns",
        payload={
            "name": campaign.name,
            "domain_id": 1813,
            "group_id": 10332,
            "traffic_source_id": 836,
            "type": "position",
            "state": "disabled"
        },
    )
    campaign_id = created["id"]

    await keitaro_request(
        "POST",
        "/streams",
        payload={
            "campaign_id": campaign_id,
            "name": f"Geo {campaign.country_code}",
            "type": "regular",
            "position": 1,
            "schema": "redirect",
            "action_type": "http",
            "action_payload": "https://google.com",
            "filters": [
                {
                    "name": "country",
                    "mode": "accept",
                    "payload": [campaign.country_code],
                }
            ],
        },
    )

    await keitaro_request(
        "POST",
        "/streams",
        payload={
            "campaign_id": campaign_id,
            "name": "Офферы",
            "type": "default",
            "position": 2,
            "schema": "landings",
            "offers": [
                {"offer_id": campaign.offer_id, "share": 100, "state": "active"}
            ],
        },
    )

    await keitaro_request("POST", f"/campaigns/{campaign_id}/enable")
    return {
        "id": campaign_id,
        "editor_url": campaign_editor_url(campaign_id),
    }


@app.get("/api/campaigns")
async def list_campaigns():
    campaigns = []
    page_size = 100
    while True:
        page = await keitaro_request(
            "GET", f"/campaigns?offset={len(campaigns)}&limit={page_size}"
        )
        campaigns.extend(page)
        if len(page) < page_size:
            break

    return [
        {
            "id": campaign["id"],
            "name": campaign["name"],
            "editor_url": campaign_editor_url(campaign["id"]),
        }
        for campaign in campaigns
    ]


@app.get("/api/campaigns/{campaign_id}/streams")
async def list_campaign_streams(campaign_id: Annotated[int, Path(gt=0)], session: DbSession):
    streams = await keitaro_request("GET", f"/campaigns/{campaign_id}/streams")
    editable_streams = [stream for stream in streams if stream.get("schema") == "landings"]
    drafts = {}
    if editable_streams:
        drafts = await get_stream_drafts(
            session, [stream["id"] for stream in editable_streams]
        )

    offers_by_stream = {
        stream["id"]: drafts[stream["id"]] if stream["id"] in drafts else published_offers(stream)
        for stream in editable_streams
    }
    offer_names = await get_offer_names() if any(offers_by_stream.values()) else {}
    return [
        stream_view(stream, offers_by_stream.get(stream["id"], []), offer_names, stream["id"] in drafts)
        for stream in streams
    ]


@app.post("/api/streams/{stream_id}/draft")
async def change_stream_draft(
    stream_id: Annotated[int, Path(gt=0)], change: StreamDraftChange, session: DbSession
):
    stream = await keitaro_request("GET", f"/streams/{stream_id}")
    if stream.get("schema") != "landings":
        raise HTTPException(status_code=409, detail="Этот поток не поддерживает офферы.")

    offer_names = await get_offer_names()
    if change.action == "add" and change.offer_id not in offer_names:
        raise HTTPException(status_code=404, detail="Оффер отсутствует в каталоге Keitaro.")

    offers, has_draft = await update_stream_draft(
        session, stream_id, published_offers(stream), change.action, change.offer_id
    )
    return stream_view(stream, offers, offer_names, has_draft)


@app.get("/api/offers")
async def search_offers(q: str):
    query = q.strip()
    if not query:
        return []

    offers = await keitaro_request("GET", "/offers")
    return [
        {"id": offer["id"], "name": offer["name"]}
        for offer in offers
        if str(offer["id"]).startswith(query)
    ]


def published_offers(stream: dict) -> list[DraftOffer]:
    return [
        {"offer_id": offer["offer_id"], "share": offer["share"], "removed": False}
        for offer in stream.get("offers") or []
    ]


async def get_offer_names() -> dict[int, str]:
    catalog = await keitaro_request("GET", "/offers")
    return {offer["id"]: offer["name"] for offer in catalog}


def stream_view(stream: dict, offers: list[DraftOffer], offer_names: dict[int, str], has_draft: bool):
    rows = []
    for offer in offers:
        offer_id = offer["offer_id"]
        rows.append({
            "id": offer_id,
            "name": offer_names.get(offer_id) or f"Оффер #{offer_id}",
            "share": offer["share"],
            "removed": offer["removed"],
        })

    return {
        "id": stream["id"],
        "name": stream["name"],
        "editable_offers": stream.get("schema") == "landings",
        "has_draft": has_draft,
        "offers": rows,
    }


def campaign_editor_url(campaign_id: int) -> str:
    tracker_url = os.environ["KEITARO_BASE_URL"].rstrip("/").removesuffix("/admin_api/v1")
    return f"{tracker_url}/admin/#!/campaign.editor/{campaign_id}"


async def keitaro_request(method: str, path: str, payload: dict | None = None):
    base_url = os.getenv("KEITARO_BASE_URL")
    api_key = os.getenv("KEITARO_API_KEY")

    if not base_url or not api_key:
        raise HTTPException(
            status_code=503,
            detail="Подключение к Keitaro не настроено",
        )

    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.request(
                method,
                f"{base_url.rstrip('/')}{path}",
                headers={"Api-Key": api_key},
                json=payload,
            )
            response.raise_for_status()
            return response.json() if response.content else None
    except (httpx.HTTPError, ValueError) as error:
        raise HTTPException(
            status_code=502,
            detail="Ошибка запроса к Keitaro",
        ) from error
