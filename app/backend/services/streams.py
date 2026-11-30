from ..clients.keitaro import KeitaroClient
from ..core.errors import ApiError
from ..database.entities import StreamDraft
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
        views = []
        for stream in streams:
            if stream.get("schema") != "landings":
                views.append((stream, [], False))
                continue

            stream_id = stream["id"]
            async with self.drafts.edit(stream_id) as record:
                # Read under the same per-stream lock as publication.
                fresh = await self.get_editable_stream(stream_id)
                published = remember_published_offers(record, fresh)
                draft = record.offers
                views.append((fresh, published if draft is None else draft, draft is not None))

        names = await self.offers.names() if any(offers for _, offers, _ in views) else {}
        return [stream_view(stream, offers, names, has_draft) for stream, offers, has_draft in views]

    async def change_draft(self, stream_id: int, change: StreamDraftChange) -> StreamView:
        async with self.drafts.edit(stream_id) as record:
            stream = await self.get_editable_stream(stream_id)
            names = await self.offers.names()
            if change.action == "add" and change.offer_id not in names:
                raise ApiError(404, "Оффер отсутствует в каталоге Keitaro.")

            published = remember_published_offers(record, stream)
            current = published if record.offers is None else record.offers
            updated = apply_offer_change(current, change.action, change.offer_id)
            if updated is not None:
                record.offers = updated
            return stream_view(stream, current if updated is None else updated, names, record.offers is not None)

    async def cancel_draft(self, stream_id: int) -> StreamView:
        async with self.drafts.edit(stream_id) as record:
            stream = await self.get_editable_stream(stream_id)
            offers = remember_published_offers(record, stream)
            names = await self.offers.names()
            record.offers = None
            return stream_view(stream, offers, names, has_draft=False)

    async def publish_draft(self, stream_id: int) -> StreamView:
        async with self.drafts.edit(stream_id) as record:
            stream = await self.get_editable_stream(stream_id)
            names = await self.offers.names()
            if record.offers is not None:
                published = remember_published_offers(record, stream)
                active = [
                    {"offer_id": offer["offer_id"], "share": offer["share"], "state": "active"}
                    for offer in record.offers
                    if not offer["removed"]
                ]
                result = await self.keitaro.request("PUT", f"/streams/{stream_id}", payload={"offers": active})
                actual = result.get("offers") if isinstance(result, dict) else None
                stream["offers"] = actual if isinstance(actual, list) else active
                previous = {offer["offer_id"]: offer for offer in published}
                previous.update((offer["offer_id"], offer) for offer in record.offers)
                record.published_metadata = list(previous.values())
                record.offers = None

            offers = remember_published_offers(record, stream)
            return stream_view(stream, offers, names, has_draft=False)

    async def get_editable_stream(self, stream_id: int) -> dict:
        stream = await self.keitaro.request("GET", f"/streams/{stream_id}")
        if stream.get("schema") != "landings":
            raise ApiError(409, "Этот поток не поддерживает офферы.")
        return stream


def remember_published_offers(record: StreamDraft, stream: dict) -> list[DraftOffer]:
    previous = {offer["offer_id"]: offer for offer in record.published_metadata}
    offers: list[DraftOffer] = []
    for offer in stream.get("offers") or []:
        offer_id = offer["offer_id"]
        share = offer["share"]
        saved = previous.get(offer_id)
        offers.append({
            "offer_id": offer_id,
            "share": share,
            "removed": False,
            "pinned": bool(saved and saved.get("pinned") and saved["share"] == share),
        })

    active_ids = {offer["offer_id"] for offer in offers}
    offers.extend(
        {"offer_id": offer_id, "share": 0, "removed": True, "pinned": False}
        for offer_id in previous
        if offer_id not in active_ids
    )
    record.published_metadata = offers
    return offers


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
                pinned=offer.get("pinned", False),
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
    elif action in ("pin", "unpin"):
        if existing is None or existing["removed"]:
            raise ApiError(409, "Закреплять долю можно у активного оффера.")
        pinned = action == "pin"
        if existing.get("pinned", False) == pinned:
            return None
        if pinned and (not 0 <= existing["share"] <= 100 or existing["share"] % 1):
            raise ApiError(409, "Закрепить можно только целую долю от 0 до 100%.")
        existing["pinned"] = pinned
    else:
        if existing is None:
            raise ApiError(404, "Оффер отсутствует в потоке.")
        removed = action == "remove"
        if existing["removed"] == removed:
            return None
        existing["removed"] = removed
        if removed:
            existing["share"] = 0
            existing["pinned"] = False

    redistribute_shares(offers)
    return offers


def redistribute_shares(offers: list[DraftOffer]) -> None:
    active = [offer for offer in offers if not offer["removed"]]
    if not active:
        return

    unlocked = [offer for offer in active if not offer.get("pinned")]
    remaining = 100 - sum(int(offer["share"]) for offer in active if offer.get("pinned"))
    if remaining < 0 or (not unlocked and remaining):
        raise ApiError(409, "Снимите закрепление доли, чтобы распределить 100%.")

    if unlocked:
        share, remainder = divmod(remaining, len(unlocked))
        for index, offer in enumerate(unlocked):
            offer["share"] = share + int(index < remainder)
