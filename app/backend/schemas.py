from typing import Annotated, Literal, NotRequired, TypedDict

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


class Offer(BaseModel):
    id: int
    name: str


class OfferShare(Offer):
    share: int | float
    removed: bool
    pinned: bool


class StreamView(BaseModel):
    id: int
    name: str
    editable_offers: bool
    has_draft: bool
    offers: list[OfferShare]


DraftAction = Literal["add", "remove", "restore", "pin", "unpin"]


class StreamDraftChange(BaseModel):
    action: DraftAction
    offer_id: int = Field(gt=0, strict=True)


class DraftOffer(TypedDict):
    offer_id: int
    share: int | float
    removed: bool
    pinned: NotRequired[bool]
