"""Resurfacing ladder for the mistake notebook (no database required)."""

from datetime import datetime, timedelta, timezone

from app.services import mistakes

NOW = datetime(2026, 1, 1, 9, 0, tzinfo=timezone.utc)


def test_ladder_is_one_three_seven_sixteen_thirty_five():
    assert mistakes.INTERVAL_DAYS == (1, 3, 7, 16, 35)
    assert [mistakes.interval_for_stage(s) for s in range(1, 6)] == [1, 3, 7, 16, 35]


def test_stage_is_capped_and_never_below_one():
    assert mistakes.interval_for_stage(0) == 1
    assert mistakes.interval_for_stage(-4) == 1
    assert mistakes.interval_for_stage(6) == 35
    assert mistakes.interval_for_stage(99) == 35


def test_resurface_at_uses_the_stage_interval():
    assert mistakes.resurface_at(NOW, 1) == NOW + timedelta(days=1)
    assert mistakes.resurface_at(NOW, 3) == NOW + timedelta(days=7)
    assert mistakes.resurface_at(NOW, 5) == NOW + timedelta(days=35)
    assert mistakes.resurface_at(NOW, 12) == NOW + timedelta(days=35)


def test_is_due_only_for_unresolved_rows_in_the_past():
    class Row:
        resolved_at = None

        def __init__(self, when):
            self.resurface_at = when

    assert not mistakes.is_due(Row(NOW + timedelta(minutes=1)), NOW)
    assert mistakes.is_due(Row(NOW), NOW)
    assert mistakes.is_due(Row(NOW - timedelta(days=2)), NOW)

    resolved = Row(NOW - timedelta(days=2))
    resolved.resolved_at = NOW - timedelta(days=1)
    assert not mistakes.is_due(resolved, NOW)
