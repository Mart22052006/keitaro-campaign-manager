from dependency_injector import containers, providers
from httpx import AsyncClient

from ..clients.keitaro import KeitaroClient
from ..database.db import Database
from ..repositories.stream_drafts import StreamDraftRepository
from ..services.campaigns import CampaignService
from ..services.offers import OfferService
from ..services.streams import StreamService
from .config import KeitaroSettings


class Container(containers.DeclarativeContainer):
    database = providers.Dependency(instance_of=Database)
    http = providers.Dependency(instance_of=AsyncClient)
    settings = providers.Dependency(instance_of=KeitaroSettings)

    keitaro = providers.ThreadSafeSingleton(
        KeitaroClient,
        http=http,
        base_url=settings.provided.base_url,
        api_key=settings.provided.api_key,
    )
    stream_drafts = providers.ThreadSafeSingleton(StreamDraftRepository, database=database)

    campaigns = providers.ThreadSafeSingleton(CampaignService, keitaro=keitaro, settings=settings)
    offers = providers.ThreadSafeSingleton(OfferService, keitaro=keitaro)
    streams = providers.ThreadSafeSingleton(
        StreamService,
        keitaro=keitaro,
        offers=offers,
        drafts=stream_drafts,
    )
