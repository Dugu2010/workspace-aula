"""learning engines: FSRS scheduling, mistake notebook, decaying mastery

Revision ID: 0011_learning_engines
Revises: 0010_exercise_answer_spec
Create Date: 2026-12-06 00:00:00.000000

Three coordinated additions:

* flashcards carry a real memory state (stability, difficulty, learning step,
  lapses) so the FSRS scheduler has somewhere to keep what it computed;
* submissions double as the mistake notebook, so a wrong answer resurfaces
  without a parallel table that can drift;
* user_knowledge keeps the Beta posterior parameters behind mastery.

All new columns are nullable or defaulted, so existing SM-2 rows keep working:
the scheduler adopts them from interval_days/ease_factor on the next review.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0011_learning_engines"
down_revision: Union[str, None] = "0010_exercise_answer_spec"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("flashcards", sa.Column("stability", sa.Float(), nullable=True))
    op.add_column("flashcards", sa.Column("difficulty", sa.Float(), nullable=True))
    op.add_column(
        "flashcards",
        sa.Column("learning_step", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "flashcards",
        sa.Column("lapses", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column("flashcard_reviews", sa.Column("rating", sa.Integer(), nullable=True))

    op.add_column(
        "submissions", sa.Column("resurface_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "submissions",
        sa.Column("review_stage", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "submissions", sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.create_index(
        "ix_submission_open_mistakes",
        "submissions",
        ["user_id", "resurface_at"],
        postgresql_where=sa.text("resolved_at IS NULL"),
    )

    op.add_column("user_knowledge", sa.Column("alpha", sa.Float(), nullable=True))
    op.add_column("user_knowledge", sa.Column("beta", sa.Float(), nullable=True))


def downgrade() -> None:
    op.drop_column("user_knowledge", "beta")
    op.drop_column("user_knowledge", "alpha")

    op.drop_index("ix_submission_open_mistakes", table_name="submissions")
    op.drop_column("submissions", "resolved_at")
    op.drop_column("submissions", "review_stage")
    op.drop_column("submissions", "resurface_at")

    op.drop_column("flashcard_reviews", "rating")
    op.drop_column("flashcards", "lapses")
    op.drop_column("flashcards", "learning_step")
    op.drop_column("flashcards", "difficulty")
    op.drop_column("flashcards", "stability")
