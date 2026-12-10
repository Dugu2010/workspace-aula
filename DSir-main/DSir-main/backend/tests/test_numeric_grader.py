"""Unit tests for the numerical answer grader used by non-code subjects."""

import pytest

from app.services import numeric_grader

SPEC = {"value": 47400, "tolerance": 0, "unit": "₹", "label": "Balance as per pass book"}


@pytest.mark.parametrize(
    "answer",
    [
        "47400",
        "47,400",
        "₹47,400",
        "Rs. 47,400/-",
        "Balance as per pass book = 47,400",
        "  47 400  ",
    ],
)
def test_formatted_answers_are_accepted(answer):
    result = numeric_grader.grade(answer, SPEC)
    assert result["passed"] == 1
    assert result["failed"] == 0


def test_the_last_number_wins_so_workings_can_precede_the_answer():
    workings = "42,500 + 8,000 - 5,500 + 700 + 2,000 - 300 = 47,400"
    assert numeric_grader.grade(workings, SPEC)["passed"] == 1


def test_wrong_answer_fails_with_a_readable_error():
    result = numeric_grader.grade("42,400", SPEC)
    assert result["passed"] == 0
    assert "not correct" in result["error"].lower()


def test_grading_payload_never_contains_the_expected_value():
    # A wrong answer must not reveal the authored value anywhere in the payload
    # (the learner's own submission may of course echo back).
    result = numeric_grader.grade("42,400", SPEC)
    payload = repr(result)
    assert "expected" not in payload
    assert "tolerance" not in payload
    assert "47400" not in payload
    assert "47,400" not in payload


def test_tolerance_allows_rounding():
    spec = {"value": 100.0, "tolerance": 0.5, "label": "Ratio"}
    assert numeric_grader.grade("100.4", spec)["passed"] == 1
    assert numeric_grader.grade("101.0", spec)["passed"] == 0


def test_negative_answers_and_unicode_minus():
    spec = {"value": -12500, "tolerance": 0, "label": "Loss"}
    assert numeric_grader.grade("-12,500", spec)["passed"] == 1
    assert numeric_grader.grade("−12,500", spec)["passed"] == 1


@pytest.mark.parametrize("answer", ["", "   ", "no number here", "₹"])
def test_unparseable_answers_fail_cleanly(answer):
    result = numeric_grader.grade(answer, SPEC)
    assert result["passed"] == 0
    assert result["total"] == 1


def test_missing_spec_is_reported_not_raised():
    result = numeric_grader.grade("100", None)
    assert result["passed"] == 0
    assert "specification" in result["error"]


def test_oversized_answer_is_rejected():
    result = numeric_grader.grade("1" * (numeric_grader.MAX_ANSWER_BYTES + 1), SPEC)
    assert result["passed"] == 0
    assert "limit" in result["error"].lower()


def test_public_spec_never_leaks_the_expected_value():
    public = numeric_grader.public_spec(SPEC)
    assert public is not None
    assert "value" not in public
    assert public["label"] == "Balance as per pass book"
    assert public["unit"] == "₹"
