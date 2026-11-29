from collections.abc import Callable

from sqlalchemy import func, select

from ..database.db import Database
from ..database.models import StreamDraft
from ..schemas import DraftOffer


class StreamDraftRepository:
    def __init__(self, database: Database) -> None:
        self.database = database

    async def get_many(self, stream_ids: list[int]) -> dict[int, list[DraftOffer]]:
        async with self.database.sessions() as session:
            drafts = await session.scalars(select(StreamDraft).where(StreamDraft.stream_id.in_(stream_ids)))
            return {draft.stream_id: draft.offers for draft in drafts}

    async def update(
        self,
        stream_id: int,
        edit: Callable[[list[DraftOffer] | None], list[DraftOffer] | None],
    ) -> list[DraftOffer] | None:
        async with self.database.sessions.begin() as session:
            # Serialize changes even when the stream has no draft row yet.
            await session.execute(select(func.pg_advisory_xact_lock(stream_id)))
            draft = await session.get(StreamDraft, stream_id)
            current = draft.offers if draft is not None else None
            updated = edit(current)
            if updated is None:
                return current

            if draft is None:
                session.add(StreamDraft(stream_id=stream_id, offers=updated))
            else:
                draft.offers = updated
        return updated
