

from pydantic import BaseModel

class Offer(BaseModel):
    id: int
    name: str


class OfferShare(Offer):
    share: int | float
    removed: bool
    pinned: bool
