from sqlalchemy import BigInteger, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from ..schemas import DraftOffer


class Base(DeclarativeBase):
    pass


class StreamDraft(Base):
    __tablename__ = "stream_drafts"

    stream_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=False)
    offers: Mapped[list[DraftOffer] | None] = mapped_column(JSONB(none_as_null=True))
    published_metadata: Mapped[list[DraftOffer]] = mapped_column(JSONB, server_default=text("'[]'::jsonb"))
