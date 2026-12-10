"""FSRS-style spaced repetition for flashcards.

Implemented independently from the published Free Spaced Repetition Scheduler
model (FSRS-4.5, open-spaced-repetition). The model is the DSR memory model:

* **Stability** ``S`` — days until recall probability falls to 90 %.
* **Difficulty** ``D`` — how hard the item is for this learner, 1 (easy) to 10.
* **Retrievability** ``R(t, S) = (1 + 19/81 · t / S) ** -0.5``.

Every function here is pure: the clock is always passed in as ``now`` and no
database or wall-clock access happens, so the scheduler is deterministic and
testable with a fixed clock.

The scheduler keeps short learning/relearning steps in minutes (1 min, 10 min)
so a new or forgotten card comes back inside the same session, and graduates to
day-based intervals once it is recalled on the last step.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from math import exp
from typing import Literal, Optional

# Published FSRS-4.5 default parameters (17 weights).
W: tuple[float, ...] = (
    0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031,
    1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.5870, 0.2272, 2.8755,
)

DECAY = -0.5
FACTOR = 19.0 / 81.0
MIN_STABILITY = 0.1
MAX_INTERVAL_DAYS = 36_500
DEFAULT_RETENTION = 0.9

# Short-term steps, in days. Learning a new card: 1 minute, then 10 minutes.
LEARNING_STEPS: tuple[float, ...] = (1.0 / 1440.0, 10.0 / 1440.0)
# A forgotten review card comes back after 10 minutes before its next day.
RELEARNING_STEPS: tuple[float, ...] = (10.0 / 1440.0,)

Rating = Literal[1, 2, 3, 4]
AGAIN, HARD, GOOD, EASY = 1, 2, 3, 4

Phase = Literal["new", "learning", "review", "relearning"]


@dataclass(frozen=True)
class MemoryState:
    """The persisted memory state of one card."""

    stability: float
    difficulty: float
    phase: Phase = "new"
    step: int = 0
    lapses: int = 0


@dataclass(frozen=True)
class ScheduleResult:
    """Outcome of one review: the new state and when the card is next due."""

    state: MemoryState
    next_review_at: datetime
    interval_days: float
    retrievability: float


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def retrievability(elapsed_days: float, stability: float) -> float:
    """Probability the learner still recalls the card after ``elapsed_days``."""
    if stability <= 0:
        return 0.0
    return (1.0 + FACTOR * max(0.0, elapsed_days) / stability) ** DECAY


def interval_from_stability(
    stability: float, retention: float = DEFAULT_RETENTION, maximum: int = MAX_INTERVAL_DAYS
) -> float:
    """Days until retrievability decays to ``retention`` for this stability."""
    retention = _clamp(retention, 0.5, 0.99)
    days = stability * (retention ** (1.0 / DECAY) - 1.0) / FACTOR
    return _clamp(days, MIN_STABILITY, float(maximum))


def init_stability(rating: int) -> float:
    """First stability of a new card for each rating (w[0..3])."""
    return max(MIN_STABILITY, W[_rating(rating) - 1])


# Difficulty of a brand-new card is calibrated linearly on the 1-10 scale:
# a Good answer starts mid-scale and each rating step moves it 1.5 points.
DIFFICULTY_BASE = 6.5
DIFFICULTY_STEP = 1.5


def init_difficulty(rating: int) -> float:
    """First difficulty of a new card; lower means easier."""
    return _clamp(
        DIFFICULTY_BASE - DIFFICULTY_STEP * (_rating(rating) - 3), 1.0, 10.0
    )


def next_difficulty(difficulty: float, rating: int) -> float:
    """Difficulty after a review, with mean reversion towards an easy card."""
    rating = _rating(rating)
    raw = difficulty - W[6] * (rating - 3)
    reverted = W[7] * init_difficulty(EASY) + (1.0 - W[7]) * raw
    return _clamp(reverted, 1.0, 10.0)


def next_stability_recall(
    stability: float, difficulty: float, recall: float, rating: int
) -> float:
    """Stability growth after a successful review (FSRS-4.5 recall formula)."""
    rating = _rating(rating)
    hard_penalty = W[15] if rating == HARD else 1.0
    easy_bonus = W[16] if rating == EASY else 1.0
    growth = (
        1.0
        + exp(W[8])
        * (11.0 - difficulty)
        * stability ** (-W[9])
        * (exp(W[10] * (1.0 - recall)) - 1.0)
        * hard_penalty
        * easy_bonus
    )
    return max(MIN_STABILITY, stability * growth)


def next_stability_forget(stability: float, difficulty: float, recall: float) -> float:
    """Stability of a lapse: the published forgetting formula (w[11..14])."""
    value = (
        W[11]
        * difficulty ** (-W[12])
        * ((stability + 1.0) ** W[13] - 1.0)
        * exp(W[14] * (1.0 - recall))
    )
    return max(MIN_STABILITY, min(stability, value))


def rating_from_quality(quality: int) -> int:
    """Map a legacy SM-2 quality (0-5) onto the four FSRS ratings."""
    quality = _clamp(int(quality), 0, 5)
    if quality <= 1:
        return AGAIN
    if quality <= 3:
        return HARD
    if quality == 4:
        return GOOD
    return EASY


def _rating(rating: int) -> int:
    return int(_clamp(int(rating), AGAIN, EASY))


def _elapsed_days(now: datetime, last_reviewed_at: Optional[datetime]) -> float:
    if last_reviewed_at is None:
        return 0.0
    seconds = (now - last_reviewed_at).total_seconds()
    return max(0.0, seconds) / 86_400.0


def schedule(
    state: MemoryState,
    rating: int,
    now: datetime,
    last_reviewed_at: Optional[datetime] = None,
    retention: float = DEFAULT_RETENTION,
    maximum_interval: int = MAX_INTERVAL_DAYS,
) -> ScheduleResult:
    """Apply one review.

    ``state.phase == "new"`` starts the card, ``learning``/``relearning`` walk
    the short minute-based steps, and ``review`` uses the day-based memory
    updates. The clock is injected through ``now``/``last_reviewed_at``.
    """
    rating = _rating(rating)
    elapsed = _elapsed_days(now, last_reviewed_at)
    recall = (
        retrievability(elapsed, state.stability) if state.phase != "new" else 0.0
    )

    if state.phase == "new":
        stability = init_stability(rating)
        difficulty = init_difficulty(rating)
        if rating == AGAIN:
            return _in_step(stability, difficulty, "learning", 0, LEARNING_STEPS, now)
        if rating in (HARD, GOOD):
            return _in_step(stability, difficulty, "learning", 1, LEARNING_STEPS, now)
        return _graduate(stability, difficulty, state.lapses, now, retention, maximum_interval)

    if state.phase in ("learning", "relearning"):
        steps = LEARNING_STEPS if state.phase == "learning" else RELEARNING_STEPS
        if rating == AGAIN:
            return _in_step(
                state.stability, state.difficulty, state.phase, 0, steps, now
            )
        next_step = state.step + 1
        if next_step < len(steps):
            return _in_step(
                state.stability, state.difficulty, state.phase, next_step, steps, now
            )
        return _graduate(
            state.stability, state.difficulty, state.lapses, now, retention, maximum_interval
        )

    # Review phase.
    if rating == AGAIN:
        stability = next_stability_forget(state.stability, state.difficulty, recall)
        difficulty = next_difficulty(state.difficulty, rating)
        return _in_step(
            stability, difficulty, "relearning", 0, RELEARNING_STEPS, now,
            lapses=state.lapses + 1,
        )

    stability = next_stability_recall(state.stability, state.difficulty, recall, rating)
    difficulty = next_difficulty(state.difficulty, rating)
    days = int(round(interval_from_stability(stability, retention, maximum_interval)))
    days = max(1, days)
    return ScheduleResult(
        state=MemoryState(
            stability=stability,
            difficulty=difficulty,
            phase="review",
            step=0,
            lapses=state.lapses,
        ),
        next_review_at=now + timedelta(days=days),
        interval_days=float(days),
        retrievability=recall,
    )


def _in_step(
    stability: float,
    difficulty: float,
    phase: Phase,
    step: int,
    steps: tuple[float, ...],
    now: datetime,
    lapses: int | None = None,
) -> ScheduleResult:
    step = max(0, min(step, len(steps) - 1))
    minutes_days = steps[step]
    return ScheduleResult(
        state=MemoryState(
            stability=stability,
            difficulty=difficulty,
            phase=phase,
            step=step,
            lapses=0 if lapses is None else lapses,
        ),
        next_review_at=now + timedelta(days=minutes_days),
        interval_days=minutes_days,
        retrievability=0.0,
    )


def _graduate(
    stability: float,
    difficulty: float,
    lapses: int,
    now: datetime,
    retention: float,
    maximum_interval: int,
) -> ScheduleResult:
    days = max(1, int(round(interval_from_stability(stability, retention, maximum_interval))))
    return ScheduleResult(
        state=MemoryState(
            stability=stability,
            difficulty=difficulty,
            phase="review",
            step=0,
            lapses=lapses,
        ),
        next_review_at=now + timedelta(days=days),
        interval_days=float(days),
        retrievability=0.0,
    )


def state_from_legacy(
    *,
    interval_days: int,
    repetitions: int,
    ease_factor: float,
    status: str,
    stability: Optional[float] = None,
    difficulty: Optional[float] = None,
    learning_step: int = 0,
    lapses: int = 0,
) -> MemoryState:
    """Adopt a card written by the old SM-2 scheduler without losing history.

    An SM-2 interval is the gap at which the learner was expected to recall the
    item, which is the same meaning FSRS gives to stability at 90 % retention,
    so ``S ≈ interval``. The SM-2 ease factor (1.3 … 3.0) is mapped onto the
    1 … 10 difficulty scale in the opposite direction: a high ease means an
    easy card.
    """
    if stability is not None and difficulty is not None:
        phase: Phase = status if status in ("new", "learning", "review", "relearning") else "review"
        return MemoryState(
            stability=max(MIN_STABILITY, float(stability)),
            difficulty=_clamp(float(difficulty), 1.0, 10.0),
            phase=phase,
            step=max(0, int(learning_step)),
            lapses=max(0, int(lapses)),
        )

    ease = _clamp(float(ease_factor or 2.5), 1.3, 4.0)
    mapped_difficulty = _clamp(10.0 - (ease - 1.3) * (6.0 / 2.7), 1.0, 10.0)

    if not repetitions and not interval_days:
        return MemoryState(
            stability=init_stability(GOOD),
            difficulty=mapped_difficulty,
            phase="new",
        )
    return MemoryState(
        stability=max(MIN_STABILITY, float(interval_days or 1)),
        difficulty=mapped_difficulty,
        phase="relearning" if status == "relearning" else "review",
        step=max(0, int(learning_step)),
        lapses=max(0, int(lapses)),
    )

