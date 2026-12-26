"""Add the speech_use table, for the daily limits."""

import sqlalchemy as sa
from alembic import op

revision = "31f25742549f"
down_revision = "3ca8e5495a3a"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "speech_use",
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("who", sa.String(), nullable=False),
        sa.Column("seconds", sa.Double(), nullable=False),
        sa.PrimaryKeyConstraint("day", "who", name=op.f("pk_speech_use")),
    )


def downgrade() -> None:
    op.drop_table("speech_use")
