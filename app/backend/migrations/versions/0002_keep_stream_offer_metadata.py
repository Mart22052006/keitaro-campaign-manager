"""Store local pins and archived offers after publication."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB


revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "stream_drafts",
        sa.Column("published_metadata", JSONB(), server_default=sa.text("'[]'::jsonb"), nullable=False),
    )
    op.alter_column("stream_drafts", "offers", existing_type=JSONB(), nullable=True)


def downgrade() -> None:
    op.execute("DELETE FROM stream_drafts WHERE offers IS NULL")
    op.alter_column("stream_drafts", "offers", existing_type=JSONB(), nullable=False)
    op.drop_column("stream_drafts", "published_metadata")
