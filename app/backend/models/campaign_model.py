from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

class CampaignInput(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    country_code: str = Field(pattern=r"^[A-Z]{2}$")
    offer_id: int = Field(gt=0, strict=True)


class CampaignResult(BaseModel):
    id: int
    editor_url: str


class CampaignSummary(CampaignResult):
    name: str