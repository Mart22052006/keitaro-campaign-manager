from sqlalchemy import BigInteger
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from ..schemas import DraftOffer


class Base(DeclarativeBase):
    pass


class StreamDraft(Base):
    __tablename__ = "stream_drafts"

    stream_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=False)
    offers: Mapped[list[DraftOffer]] = mapped_column(JSONB)
