"""Mastery estimates that forget.

A topic's knowledge is modelled as a Beta posterior over "the learner solves a
typical exercise". Each attempt adds evidence, weighted by how trustworthy it
is (a mock exam is strong evidence, a hinted lesson answer is weak), and older
evidence fades towards the prior with a half-life, so a topic the learner has
not touched in months visibly drops instead of staying "mastered" forever.

Everything here is pure; the caller supplies the clock.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Optional

PRIOR_ALPHA = 1.0
PRIOR_BETA = 1.0
HALF_LIFE_DAYS = 30.0

LEVELS = ("unseen", "learning", "practicing", "solid", "mastered")

# How much an attempt counts. Practice is the default signal; a lesson read is
# weaker, a timed exam is stronger.
MODE_WEIGHTS = {
    "lesson": 1.0,
    "practice": 1.5,
    "review": 1.25,
    "diagnostic": 1.75,
    "exam": 2.0,
}


@dataclass(frozen=True)
class Mastery:
    """Posterior summary for one topic."""

    alpha: float
    beta: float
    mastery: float  # 0-1 posterior mean
    confidence: float  # 0-1, grows with evidence and shrinks with forgetting
    level: str
    evidence: float  # alpha + beta - 2

    @property
    def level_index(self) -> int:
        return LEVELS.index(self.level)


def decay(
    alpha: float,
    beta: float,
    elapsed_days: float,
    half_life: float = HALF_LIFE_DAYS,
) -> tuple[float, float]:
    """Fade both parameters towards the prior over ``elapsed_days``."""
    if elapsed_days <= 0 or half_life <= 0:
        return alpha, beta
    keep = 0.5 ** (elapsed_days / half_life)
    return (
        PRIOR_ALPHA + (alpha - PRIOR_ALPHA) * keep,
        PRIOR_BETA + (beta - PRIOR_BETA) * keep,
    )


def level_of(mastery: float, evidence: float) -> str:
    if evidence < 1.0:
        return "unseen"
    if mastery < 0.45:
        return "learning"
    if mastery < 0.65:
        return "practicing"
    if mastery < 0.85:
        return "solid"
    return "mastered"


def estimate(alpha: float, beta: float) -> Mastery:
    alpha = max(PRIOR_ALPHA, float(alpha))
    beta = max(PRIOR_BETA, float(beta))
    total = alpha + beta
    mastery = alpha / total
    evidence = max(0.0, total - PRIOR_ALPHA - PRIOR_BETA)
    return Mastery(
        alpha=alpha,
        beta=beta,
        mastery=mastery,
        confidence=evidence / (evidence + 4.0),
        level=level_of(mastery, evidence),
        evidence=evidence,
    )


def attempt_weight(
    mode: str = "practice",
    hints_used: int = 0,
    seconds: Optional[float] = None,
    expected_seconds: Optional[float] = None,
) -> float:
    """How much one attempt should move the estimate.

    Hints discount the evidence (a solved exercise with three hints says less
    about independent ability), and a very slow answer is discounted slightly
    while a quick, confident one is boosted a little.
    """
    weight = MODE_WEIGHTS.get(mode, 1.0)
    hints = max(0, int(hints_used or 0))
    weight /= 1.0 + 0.5 * hints
    if seconds and expected_seconds and expected_seconds > 0:
        ratio = float(seconds) / float(expected_seconds)
        if ratio <= 0.6:
            weight *= 1.15
        elif ratio >= 2.0:
            weight *= 0.8
    return max(0.1, weight)


def add_evidence(
    alpha: float, beta: float, credit: float, weight: float
) -> tuple[float, float]:
    """Add one graded attempt: ``credit`` in [0, 1] is how right it was."""
    credit = max(0.0, min(1.0, float(credit)))
    weight = max(0.0, float(weight))
    return alpha + weight * credit, beta + weight * (1.0 - credit)


def advance(
    alpha: float,
    beta: float,
    credit: float,
    weight: float = 1.0,
    now: Optional[datetime] = None,
    last_practiced_at: Optional[datetime] = None,
    half_life: float = HALF_LIFE_DAYS,
) -> tuple[float, float]:
    """Decay first, then add the new attempt — the state after this review."""
    now = now or datetime.now(timezone.utc)
    elapsed = 0.0
    if last_practiced_at is not None:
        elapsed = max(0.0, (now - last_practiced_at).total_seconds()) / 86_400.0
    alpha, beta = decay(alpha, beta, elapsed, half_life)
    return add_evidence(alpha, beta, credit, weight)


def from_legacy(
    mastery_level: float,
    confidence: float,
    assessment_count: int,
) -> tuple[float, float]:
    """Reconstruct a posterior from the old percentage-based mastery columns.

    Existing rows stored ``mastery_level`` 0-100 and ``confidence`` 0-100 with
    no alpha/beta, so we read the mean they already represent and give it a
    strength proportional to how often the topic was assessed.
    """
    if not assessment_count and not confidence:
        return PRIOR_ALPHA, PRIOR_BETA
    mean = max(0.0, min(1.0, float(mastery_level or 0) / 100.0))
    extra = float(confidence or 0) / 100.0 * 6.0
    # Keep the strength minimal so a legacy row with no attempts still reads as
    # "unseen" rather than pretending to have evidence.
    strength = max(2.0, float(assessment_count or 0) + extra)
    return strength * mean, strength * (1.0 - mean)


def percentage(value: float) -> float:
    """0-1 estimate to the 0-100 scale the existing API and UI use."""
    return round(max(0.0, min(1.0, value)) * 100.0, 2)
