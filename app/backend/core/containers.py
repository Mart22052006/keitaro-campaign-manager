from ..clients.keitaro import KeitaroClient
from ..database.db import Database
from ..repositories.stream_drafts import StreamDraftRepository
from ..services.campaigns import CampaignService
from ..services.offers import OfferService
from ..services.streams import StreamService
from .config import KeitaroSettings


class Container:
    def __init__(self, database: Database, keitaro: KeitaroClient, settings: KeitaroSettings) -> None:
        self.campaigns = CampaignService(keitaro, settings)
        self.offers = OfferService(keitaro)
        self.streams = StreamService(keitaro, self.offers, StreamDraftRepository(database))
