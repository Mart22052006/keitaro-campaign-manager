from ..clients.keitaro import KeitaroClient
from ..core.errors import ApiError
from ..repositories.stream_drafts import StreamDraftRepository
from ..schemas import DraftAction, DraftOffer, OfferShare, StreamDraftChange, StreamView
from .offers import OfferService


class StreamService:
    def __init__(
        self, keitaro: KeitaroClient, offers: OfferService, drafts: StreamDraftRepository,
    ) -> None:
        self.keitaro = keitaro
        self.offers = offers
        self.drafts = drafts

    async def list_streams(self, campaign_id: int) -> list[StreamView]:
        streams = await self.keitaro.request("GET", f"/campaigns/{campaign_id}/streams")
        editable = [stream for stream in streams if stream.get("schema") == "landings"]
        drafts = await self.drafts.get_many([stream["id"] for stream in editable]) if editable else {}

        offers_by_stream = {
            stream["id"]: drafts[stream["id"]] if stream["id"] in drafts else published_offers(stream)
            for stream in editable
        }
        names = await self.offers.names() if any(offers_by_stream.values()) else {}
        return [
            stream_view(stream, offers_by_stream.get(stream["id"], []), names, stream["id"] in drafts)
            for stream in streams
        ]

    async def change_draft(self, stream_id: int, change: StreamDraftChange) -> StreamView:
        stream = await self.keitaro.request("GET", f"/streams/{stream_id}")
        if stream.get("schema") != "landings":
            raise ApiError(409, "Этот поток не поддерживает офферы.")

        names = await self.offers.names()
        if change.action == "add" and change.offer_id not in names:
            raise ApiError(404, "Оффер отсутствует в каталоге Keitaro.")

        published = published_offers(stream)

        def edit(current: list[DraftOffer] | None) -> list[DraftOffer] | None:
            offers = current if current is not None else published
            return apply_offer_change(offers, change.action, change.offer_id)

        updated = await self.drafts.update(stream_id, edit)
        return stream_view(stream, published if updated is None else updated, names, updated is not None)


def published_offers(stream: dict) -> list[DraftOffer]:
    return [
        {"offer_id": offer["offer_id"], "share": offer["share"], "removed": False}
        for offer in stream.get("offers") or []
    ]


def stream_view(
    stream: dict, offers: list[DraftOffer], names: dict[int, str], has_draft: bool,
) -> StreamView:
    return StreamView(
        id=stream["id"],
        name=stream["name"],
        editable_offers=stream.get("schema") == "landings",
        has_draft=has_draft,
        offers=[
            OfferShare(
                id=offer["offer_id"],
                name=names.get(offer["offer_id"]) or f"Оффер #{offer['offer_id']}",
                share=offer["share"],
                removed=offer["removed"],
            )
            for offer in offers
        ],
    )


def apply_offer_change(
    current: list[DraftOffer], action: DraftAction, offer_id: int,
) -> list[DraftOffer] | None:
    offers = [offer.copy() for offer in current]
    existing = next((offer for offer in offers if offer["offer_id"] == offer_id), None)

    if action == "add":
        if existing is not None:
            if existing["removed"]:
                raise ApiError(409, "Верните удалённый оффер через Bring Back.")
            return None
        offers.append({"offer_id": offer_id, "share": 0, "removed": False})
    else:
        if existing is None:
            raise ApiError(404, "Оффер отсутствует в потоке.")
        removed = action == "remove"
        if existing["removed"] == removed:
            return None
        existing["removed"] = removed
        if removed:
            existing["share"] = 0

    active = [offer for offer in offers if not offer["removed"]]
    if active:
        share, remainder = divmod(100, len(active))
        for index, offer in enumerate(active):
            offer["share"] = share + int(index < remainder)
    return offers
