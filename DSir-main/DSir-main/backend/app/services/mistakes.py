"""Mistake notebook: wrong answers that come back until they are fixed.

There is no separate notebook table. The notebook is a view over real
``submissions`` rows: a failed attempt is *open* while ``resolved_at`` is NULL
and becomes due again when ``resurface_at`` arrives. A later correct answer on
the same exercise resolves it, so the notebook can never drift from the
learner's actual answers.

Resurfacing uses the classic 1 / 3 / 7 / 16 / 35-day ladder. Each further miss
on an exercise moves it one rung down the ladder; a correct answer clears it.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Exercise, Submission

# Days until the next attempt, by how many times the learner has missed it.
INTERVAL_DAYS: tuple[int, ...] = (1, 3, 7, 16, 35)
MAX_STAGE = len(INTERVAL_DAYS)


def interval_for_stage(stage: int) -> int:
    """Days for a mistake at ``stage`` (1-based); capped at the last rung."""
    stage = max(1, int(stage))
    return INTERVAL_DAYS[min(stage, MAX_STAGE) - 1]


def resurface_at(now: datetime, stage: int) -> datetime:
    return now + timedelta(days=interval_for_stage(stage))


def is_due(submission: Submission, now: datetime) -> bool:
    return (
        submission.resolved_at is None
        and submission.resurface_at is not None
        and submission.resurface_at <= now
    )


async def record_outcome(
    db: AsyncSession,
    *,
    user_id,
    exercise_id,
    submission: Submission,
    passed: bool,
    now: Optional[datetime] = None,
) -> None:
    """Update the notebook after a graded attempt.

    Call after the submission has been flushed so it has an id. The passing
    submission itself is left resolved; failing keeps exactly one open row per
    exercise, which is what the API lists.
    """
    now = now or datetime.now(timezone.utc)

    def close_other_open_rows():
        return (
            update(Submission)
            .where(
                Submission.user_id == user_id,
                Submission.exercise_id == exercise_id,
                Submission.resolved_at.is_(None),
                Submission.id != submission.id,
            )
            .values(resolved_at=now, resurface_at=None)
        )

    if passed:
        await db.execute(close_other_open_rows())
        submission.resolved_at = now
        submission.resurface_at = None
        return

    prior_stage = (
        await db.execute(
            select(Submission.review_stage)
            .where(
                Submission.user_id == user_id,
                Submission.exercise_id == exercise_id,
                Submission.resolved_at.is_(None),
                Submission.id != submission.id,
            )
            .order_by(Submission.review_stage.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    # A repeat miss moves down the ladder; a brand-new mistake starts at 1 day.
    stage = int(prior_stage or 0) + 1
    await db.execute(close_other_open_rows())
    submission.review_stage = stage
    submission.resurface_at = resurface_at(now, stage)
    submission.resolved_at = None


async def active_mistakes(
    db: AsyncSession,
    *,
    user_id,
    now: Optional[datetime] = None,
    due_only: bool = True,
    limit: int = 50,
) -> list[tuple[Submission, Exercise]]:
    """Open mistakes, joined with their exercise, most overdue first."""
    now = now or datetime.now(timezone.utc)
    query = (
        select(Submission, Exercise)
        .join(Exercise, Exercise.id == Submission.exercise_id)
        .where(
            Submission.user_id == user_id,
            Submission.resolved_at.is_(None),
            Submission.resurface_at.is_not(None),
        )
    )
    if due_only:
        query = query.where(Submission.resurface_at <= now)
    result = await db.execute(
        query.order_by(Submission.resurface_at.asc()).limit(max(1, min(int(limit), 200)))
    )
    return list(result.all())

