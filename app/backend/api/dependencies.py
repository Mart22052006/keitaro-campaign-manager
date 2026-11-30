from fastapi import Request

from ..core.containers import Container
from ..services.campaigns import CampaignService
from ..services.offers import OfferService
from ..services.streams import StreamService


def get_campaign_service(request: Request) -> CampaignService:
    container: Container = request.app.state.container
    return container.campaigns()


def get_offer_service(request: Request) -> OfferService:
    container: Container = request.app.state.container
    return container.offers()


def get_stream_service(request: Request) -> StreamService:
    container: Container = request.app.state.container
    return container.streams()
