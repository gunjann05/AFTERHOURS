"""add audience tables

Revision ID: 192e7059926f
Revises: 2683557f2d55
Create Date: 2026-11-26 22:20:01.853619
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '192e7059926f'
down_revision: Union[str, None] = '2683557f2d55'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "audiences",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("slug", sa.String(length=100), nullable=False),
        sa.UniqueConstraint("name"),
       
    )

    op.create_index(
        "ix_audiences_slug",
        "audiences",
        ["slug"],
        unique=True,
    )

    op.create_table(
        "product_audiences",
        sa.Column(
            "product_id",
            sa.Integer(),
            sa.ForeignKey("products.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "audience_id",
            sa.Integer(),
            sa.ForeignKey("audiences.id", ondelete="CASCADE"),
            primary_key=True,
        ),
    )


def downgrade() -> None:
    op.drop_table("product_audiences")
    op.drop_index("ix_audiences_slug", table_name="audiences")
    op.drop_table("audiences")
