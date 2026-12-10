"""add numeric answer spec to exercises

Revision ID: 0010_exercise_answer_spec
Revises: 0009_quiz_attempt_limits
Create Date: 2026-12-06 00:00:00.000000

Accountancy and other non-programming subjects are graded from a typed answer
instead of executed code. The expected value lives in ``answer_spec`` and is
never serialised to the browser; only its presentation metadata is.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0010_exercise_answer_spec"
down_revision: Union[str, None] = "0009_quiz_attempt_limits"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Numeric practice needs its own exercise type so the catalogue can
    # filter and label it without inspecting the language field. Adding an enum
    # value cannot run inside the migration transaction, so Alembic's
    # autocommit block is required.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE exercise_type ADD VALUE IF NOT EXISTS 'numeric_answer'")
    op.add_column("exercises", sa.Column("answer_spec", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("exercises", "answer_spec")
