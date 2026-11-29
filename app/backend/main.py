from fastapi import FastAPI, HTTPException, Path
from fastapi.responses import HTMLResponse
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints
import os
import httpx

app = FastAPI()

class CampaignInput(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    country_code: str = Field(pattern=r"^[A-Z]{2}$")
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
async def list_campaign_streams(campaign_id: Annotated[int, Path(gt=0)]):
    streams = await keitaro_request("GET", f"/campaigns/{campaign_id}/streams")
    offers_by_stream = {
        stream["id"]: stream.get("offers") or []
        for stream in streams
        if stream.get("schema") == "landings"
    }

    offer_names = {}
    if any(offers_by_stream.values()):
        catalog = await keitaro_request("GET", "/offers")
        offer_names = {offer["id"]: offer["name"] for offer in catalog}

    result = []
    for stream in streams:
        stream_id = stream["id"]
        offers = []
        for offer in offers_by_stream.get(stream_id, []):
            offer_id = offer["offer_id"]
            offers.append({
                "id": offer_id,
                "name": offer_names.get(offer_id) or f"Оффер #{offer_id}",
                "share": offer["share"],
            })
        result.append({"id": stream_id, "name": stream["name"], "offers": offers})

    return result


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
