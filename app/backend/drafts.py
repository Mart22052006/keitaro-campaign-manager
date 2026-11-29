from typing import Literal

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from .database.models import DraftOffer, StreamDraft


DraftAction = Literal["add", "remove", "restore"]


async def get_stream_drafts(
    session: AsyncSession, stream_ids: list[int]
) -> dict[int, list[DraftOffer]]:
    drafts = await session.scalars(select(StreamDraft).where(StreamDraft.stream_id.in_(stream_ids)))
    return {draft.stream_id: draft.offers for draft in drafts}


async def update_stream_draft(
    session: AsyncSession,
    stream_id: int,
    published: list[DraftOffer],
    action: DraftAction,
    offer_id: int,
) -> tuple[list[DraftOffer], bool]:
    async with session.begin():
        # Serialize changes by stream ID even before the first draft row exists.
        await session.execute(select(func.pg_advisory_xact_lock(stream_id)))
        draft = await session.get(StreamDraft, stream_id)
        offers = [offer.copy() for offer in (draft.offers if draft else published)]
        existing = next((offer for offer in offers if offer["offer_id"] == offer_id), None)

        if action == "add":
            if existing is not None:
                if existing["removed"]:
                    raise HTTPException(status_code=409, detail="Верните удалённый оффер через Bring Back.")
                return offers, draft is not None
            offers.append({"offer_id": offer_id, "share": 0, "removed": False})
        else:
            if existing is None:
                raise HTTPException(status_code=404, detail="Оффер отсутствует в потоке.")
            removed = action == "remove"
            if existing["removed"] == removed:
                return offers, draft is not None
            existing["removed"] = removed
            if removed:
                existing["share"] = 0

        active = [offer for offer in offers if not offer["removed"]]
        if active:
            share, remainder = divmod(100, len(active))
            for index, offer in enumerate(active):
                offer["share"] = share + int(index < remainder)

        if draft is None:
            session.add(StreamDraft(stream_id=stream_id, offers=offers))
        else:
            draft.offers = offers
    return offers, True
