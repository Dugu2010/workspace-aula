"""Deterministic tests for the FSRS-style scheduler.

The clock is always injected, so every expected interval below is exact.
"""

from datetime import datetime, timedelta, timezone

import pytest

from app.services import fsrs

NOW = datetime(2026, 1, 1, 9, 0, tzinfo=timezone.utc)
GOOD = fsrs.GOOD
EASY = fsrs.EASY
AGAIN = fsrs.AGAIN


def new_card() -> fsrs.MemoryState:
    return fsrs.MemoryState(
        stability=fsrs.init_stability(GOOD),
        difficulty=fsrs.init_difficulty(GOOD),
        phase="new",
    )


# ── Memory model ────────────────────────────────────────────────


def test_retrievability_is_ninety_percent_at_stability():
    assert fsrs.retrievability(10, 10) == pytest.approx(0.9, abs=1e-9)
    assert fsrs.retrievability(0, 10) == pytest.approx(1.0)
    assert fsrs.retrievability(365, 10) < 0.35


def test_interval_recovers_the_stability_it_was_built_from():
    for stability in (0.5, 3.7145, 10, 120):
        interval = fsrs.interval_from_stability(stability)
        assert interval == pytest.approx(stability, rel=1e-9)
        assert fsrs.retrievability(interval, stability) == pytest.approx(0.9, abs=1e-9)


def test_initial_state_orders_by_rating():
    stabilities = [fsrs.init_stability(r) for r in (1, 2, 3, 4)]
    difficulties = [fsrs.init_difficulty(r) for r in (1, 2, 3, 4)]
    assert stabilities == sorted(stabilities)
    assert difficulties == sorted(difficulties, reverse=True)
    assert 1.0 <= difficulties[-1] and difficulties[0] <= 10.0


# ── Learning steps ──────────────────────────────────────────────


def test_new_card_good_schedules_the_ten_minute_step():
    result = fsrs.schedule(new_card(), GOOD, NOW)
    assert result.state.phase == "learning"
    assert result.state.step == 1
    assert result.next_review_at == NOW + timedelta(minutes=10)
    assert result.interval_days == pytest.approx(10 / 1440)
    assert result.state.stability == pytest.approx(fsrs.init_stability(GOOD))
    assert result.state.difficulty == pytest.approx(fsrs.init_difficulty(GOOD))


def test_new_card_again_schedules_the_one_minute_step():
    result = fsrs.schedule(new_card(), AGAIN, NOW)
    assert result.state.phase == "learning"
    assert result.state.step == 0
    assert result.next_review_at == NOW + timedelta(minutes=1)


def test_new_card_easy_graduates_immediately_to_days():
    result = fsrs.schedule(new_card(), EASY, NOW)
    assert result.state.phase == "review"
    assert result.interval_days == round(fsrs.init_stability(EASY))
    assert result.next_review_at == NOW + timedelta(days=14)


def test_repeating_again_keeps_the_card_in_learning():
    first = fsrs.schedule(new_card(), GOOD, NOW)
    second = fsrs.schedule(first.state, AGAIN, first.next_review_at, NOW)
    assert second.state.phase == "learning"
    assert second.state.step == 0
    assert second.next_review_at == first.next_review_at + timedelta(minutes=1)


# ── Graduation and day intervals ────────────────────────────────


def test_card_graduates_after_the_last_learning_step():
    first = fsrs.schedule(new_card(), GOOD, NOW)
    graduated = fsrs.schedule(first.state, GOOD, first.next_review_at, NOW)
    assert graduated.state.phase == "review"
    assert graduated.interval_days == 4.0
    assert graduated.next_review_at == first.next_review_at + timedelta(days=4)
    assert graduated.next_review_at == datetime(2026, 1, 5, 9, 10, tzinfo=timezone.utc)


def test_good_review_from_a_fixed_clock_has_the_published_interval():
    first = fsrs.schedule(new_card(), GOOD, NOW)
    graduated = fsrs.schedule(first.state, GOOD, first.next_review_at, NOW)
    reviewed_at = graduated.next_review_at
    result = fsrs.schedule(
        graduated.state, GOOD, reviewed_at + timedelta(days=4), reviewed_at
    )
    assert result.state.stability == pytest.approx(12.265286591626499, rel=1e-9)
    assert result.interval_days == 12.0
    assert result.next_review_at == datetime(2026, 1, 21, 9, 10, tzinfo=timezone.utc)


def test_easy_after_good_grows_faster_than_good():
    state = fsrs.MemoryState(stability=12.0, difficulty=6.45, phase="review")
    at = NOW
    good = fsrs.schedule(state, GOOD, at + timedelta(days=12), at)
    easy = fsrs.schedule(state, EASY, at + timedelta(days=12), at)
    assert easy.state.stability > good.state.stability
    assert easy.interval_days > good.interval_days


def test_intervals_grow_monotonically_over_successful_reviews():
    first = fsrs.schedule(new_card(), GOOD, NOW)
    state = fsrs.schedule(first.state, GOOD, first.next_review_at, NOW)
    at = state.next_review_at
    seen = [int(state.interval_days)]
    for _ in range(4):
        nxt = fsrs.schedule(state.state, GOOD, at + timedelta(days=state.interval_days), at)
        seen.append(int(nxt.interval_days))
        state, at = nxt, nxt.next_review_at
    assert seen == sorted(seen)
    assert seen[-1] > seen[0]


# ── Lapses ──────────────────────────────────────────────────────


def test_lapse_drops_stability_and_goes_to_relearning():
    state = fsrs.MemoryState(stability=12.0, difficulty=6.45, phase="review")
    result = fsrs.schedule(state, AGAIN, NOW + timedelta(days=12), NOW)
    assert result.state.phase == "relearning"
    assert result.state.lapses == 1
    assert result.state.stability < state.stability
    assert result.state.difficulty > state.difficulty
    assert result.next_review_at == NOW + timedelta(days=12) + timedelta(minutes=10)
    assert result.interval_days == pytest.approx(10 / 1440)


def test_relearning_graduates_back_to_days():
    state = fsrs.MemoryState(stability=12.0, difficulty=6.45, phase="review")
    lapsed = fsrs.schedule(state, AGAIN, NOW + timedelta(days=12), NOW)
    recovered = fsrs.schedule(lapsed.state, GOOD, lapsed.next_review_at, NOW)
    assert recovered.state.phase == "review"
    assert recovered.state.lapses == 1
    assert recovered.interval_days >= 1


def test_rating_is_clamped_and_quality_maps_onto_it():
    assert fsrs.rating_from_quality(0) == AGAIN
    assert fsrs.rating_from_quality(2) == fsrs.HARD
    assert fsrs.rating_from_quality(4) == GOOD
    assert fsrs.rating_from_quality(5) == EASY
    # Unknown ratings cannot escape the 1-4 range.
    assert fsrs.schedule(new_card(), 99, NOW).state.phase == "review"


# ── Legacy SM-2 adoption ────────────────────────────────────────


def test_legacy_card_keeps_its_interval_as_stability():
    state = fsrs.state_from_legacy(
        interval_days=6, repetitions=2, ease_factor=2.5, status="review"
    )
    assert state.phase == "review"
    assert state.stability == pytest.approx(6.0)
    assert 1.0 <= state.difficulty <= 10.0


def test_legacy_ease_maps_inversely_onto_difficulty():
    easy = fsrs.state_from_legacy(
        interval_days=6, repetitions=2, ease_factor=3.0, status="review"
    )
    hard = fsrs.state_from_legacy(
        interval_days=6, repetitions=2, ease_factor=1.3, status="review"
    )
    assert easy.difficulty < hard.difficulty


def test_legacy_new_card_stays_new():
    state = fsrs.state_from_legacy(
        interval_days=0, repetitions=0, ease_factor=2.5, status="new"
    )
    assert state.phase == "new"


def test_existing_fsrs_state_wins_over_legacy_columns():
    state = fsrs.state_from_legacy(
        interval_days=99,
        repetitions=9,
        ease_factor=1.3,
        status="review",
        stability=7.5,
        difficulty=4.0,
        learning_step=0,
        lapses=2,
    )
    assert state.stability == pytest.approx(7.5)
    assert state.difficulty == pytest.approx(4.0)
    assert state.lapses == 2
