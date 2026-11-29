from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from sqlalchemy import func, select

from ..database.db import Database
from ..database.models import StreamDraft


class StreamDraftRepository:
    def __init__(self, database: Database) -> None:
        self.database = database

    async def get_many(self, stream_ids: list[int]) -> dict[int, StreamDraft]:
        async with self.database.sessions() as session:
            drafts = await session.scalars(select(StreamDraft).where(StreamDraft.stream_id.in_(stream_ids)))
            return {draft.stream_id: draft for draft in drafts}

    @asynccontextmanager
    async def edit(self, stream_id: int) -> AsyncIterator[StreamDraft]:
        async with self.database.sessions.begin() as session:
            # Serialize changes even when the stream has no draft row yet.
            await session.execute(select(func.pg_advisory_xact_lock(stream_id)))
            draft = await session.get(StreamDraft, stream_id)
            is_new = draft is None
            if draft is None:
                draft = StreamDraft(stream_id=stream_id, offers=None, published_metadata=[])
            yield draft

            if draft.offers is not None or draft.published_metadata:
                if is_new:
                    session.add(draft)
            elif not is_new:
                await session.delete(draft)
