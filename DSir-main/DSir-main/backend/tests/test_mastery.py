"""Tests for the decaying Beta mastery model."""

from datetime import datetime, timedelta, timezone

import pytest

from app.services import mastery

NOW = datetime(2026, 1, 1, 9, 0, tzinfo=timezone.utc)


def mastered(alpha=10.0, beta=1.5):
    return mastery.estimate(alpha, beta)


def test_estimate_is_the_beta_mean():
    state = mastery.estimate(3.0, 1.0)
    assert state.mastery == pytest.approx(0.75)
    assert state.evidence == pytest.approx(2.0)


def test_decay_halves_the_distance_to_the_prior():
    alpha, beta = mastery.decay(9.0, 1.0, mastery.HALF_LIFE_DAYS)
    # Prior is (1, 1); half the excess remains after one half-life.
    assert alpha == pytest.approx(1.0 + (9.0 - 1.0) / 2)
    assert beta == pytest.approx(1.0 + (1.0 - 1.0) / 2)

    alpha2, beta2 = mastery.decay(9.0, 1.0, 2 * mastery.HALF_LIFE_DAYS)
    assert alpha2 == pytest.approx(1.0 + (9.0 - 1.0) / 4)
    assert beta2 == pytest.approx(beta)


def test_no_elapsed_time_leaves_the_estimate_untouched():
    assert mastery.decay(4.2, 2.4, 0) == (4.2, 2.4)


def test_a_stale_mastered_topic_visibly_degrades():
    alpha, beta = 10.5, 1.5  # mean 0.875 -> solid/mastered
    fresh = mastery.estimate(alpha, beta)
    assert fresh.level in ("solid", "mastered")

    faded_alpha, faded_beta = mastery.decay(alpha, beta, 90)
    faded = mastery.estimate(faded_alpha, faded_beta)
    assert faded.mastery < fresh.mastery
    assert faded.confidence < fresh.confidence
    assert faded.level_index < fresh.level_index


def test_a_fully_forgotten_topic_returns_to_the_prior():
    alpha, beta = mastery.decay(20.0, 2.0, 10 * mastery.HALF_LIFE_DAYS)
    state = mastery.estimate(alpha, beta)
    assert state.mastery == pytest.approx(0.5, abs=0.02)
    assert state.level == "unseen"
    assert state.confidence < 0.1


def test_evidence_moves_the_mean_in_the_right_direction():
    alpha, beta = 3.0, 2.0
    up = mastery.estimate(*mastery.add_evidence(alpha, beta, 1.0, 1.5))
    down = mastery.estimate(*mastery.add_evidence(alpha, beta, 0.0, 1.5))
    assert up.mastery > mastery.estimate(alpha, beta).mastery
    assert down.mastery < mastery.estimate(alpha, beta).mastery
    assert up.confidence > mastery.estimate(alpha, beta).confidence


def test_credit_is_clamped_to_zero_and_one():
    assert mastery.add_evidence(1.0, 1.0, 5.0, 1.0) == pytest.approx((2.0, 1.0))
    assert mastery.add_evidence(1.0, 1.0, -5.0, 1.0) == pytest.approx((1.0, 2.0))


def test_attempt_weight_rewards_modes_without_hints():
    lesson = mastery.attempt_weight("lesson")
    practice = mastery.attempt_weight("practice")
    exam = mastery.attempt_weight("exam")
    assert lesson < practice < exam
    assert mastery.attempt_weight("practice", hints_used=2) < practice
    assert mastery.attempt_weight("practice", seconds=5, expected_seconds=60) > practice
    assert mastery.attempt_weight("practice", seconds=600, expected_seconds=60) < practice


def test_advance_decays_before_adding_the_new_attempt():
    last = NOW - timedelta(days=mastery.HALF_LIFE_DAYS * 4)
    alpha, beta = mastery.advance(
        9.0, 1.0, credit=1.0, weight=2.0, now=NOW, last_practiced_at=last
    )
    # The old evidence has faded almost entirely; the new attempt carries it.
    assert alpha == pytest.approx(1.5 + 2.0, abs=0.01)
    assert beta == pytest.approx(1.0, abs=0.01)


def test_legacy_percentages_are_reconstructed():
    alpha, beta = mastery.from_legacy(80.0, 60.0, 4)
    state = mastery.estimate(alpha, beta)
    assert state.mastery == pytest.approx(0.8, abs=0.01)
    assert state.level == "solid"

    empty = mastery.estimate(*mastery.from_legacy(0, 0, 0))
    assert empty.level == "unseen"


def test_level_thresholds():
    assert mastery.level_of(0.9, 10) == "mastered"
    assert mastery.level_of(0.75, 10) == "solid"
    assert mastery.level_of(0.55, 10) == "practicing"
    assert mastery.level_of(0.3, 10) == "learning"
    assert mastery.level_of(0.95, 0.1) == "unseen"


def test_percentage_is_on_the_api_scale():
    assert mastery.percentage(0.7345) == 73.45
    assert mastery.percentage(-1) == 0.0
    assert mastery.percentage(2) == 100.0
