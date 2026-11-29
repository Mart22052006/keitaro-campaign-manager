"""Create stream drafts."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB


revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "stream_drafts",
        sa.Column("stream_id", sa.BigInteger(), primary_key=True, autoincrement=False),
        sa.Column("offers", JSONB(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("stream_drafts")
