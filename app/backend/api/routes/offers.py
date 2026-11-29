from typing import Annotated

from fastapi import APIRouter, Depends

from ...schemas import Offer
from ...services.offers import OfferService
from ..dependencies import get_offer_service


router = APIRouter(prefix="/offers", tags=["offers"])


@router.get("")
async def search_offers(q: str, service: Annotated[OfferService, Depends(get_offer_service)]) -> list[Offer]:
    return await service.search(q)
