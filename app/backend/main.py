from fastapi import FastAPI, HTTPException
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

@app.post("/api/campaigns")
def receive_campaign(campaign: CampaignInput):
    return campaign



@app.get("/api/offers")
async def search_offers(q: str):
    query = q.strip()
    if not query:
        return []

    offers = await get_keitaro_offers()
    return [
        {"id": offer["id"], "name": offer["name"]}
        for offer in offers
        if str(offer["id"]).startswith(query)
    ]

async def get_keitaro_offers():
    base_url = os.getenv("KEITARO_BASE_URL")
    api_key = os.getenv("KEITARO_API_KEY")
    if not base_url or not api_key:
        raise HTTPException(
            status_code=503,
            detail="Подключение к Keitaro не настроено",
        )

    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.get(
                f"{base_url.rstrip('/')}/offers",
                headers={"Api-Key": api_key},
            )
            response.raise_for_status()
            return response.json()
    except (httpx.HTTPError, ValueError) as error:
        raise HTTPException(
            status_code=502,
            detail="Не удалось загрузить каталог Keitaro",
        ) from error