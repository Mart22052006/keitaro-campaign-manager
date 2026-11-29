from typing import TypedDict

from sqlalchemy import BigInteger
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class DraftOffer(TypedDict):
    offer_id: int
    share: int
    removed: bool


class Base(DeclarativeBase):
    pass


class StreamDraft(Base):
    __tablename__ = "stream_drafts"

    stream_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=False)
    offers: Mapped[list[DraftOffer]] = mapped_column(JSONB)
