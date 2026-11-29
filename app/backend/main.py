from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints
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
def search_offers(q: str):
    if q.strip() == "18001":
        return [{"id": 18001, "name": "Тестовый оффер"}]

    return []