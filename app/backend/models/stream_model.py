from typing import Literal, NotRequired, TypedDict

from pydantic import BaseModel, Field

from .offer_model import OfferShare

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
