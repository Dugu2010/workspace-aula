"""Deterministic grader for numerical practice (accounting, commerce, maths).

Non-programming subjects cannot be graded by executing code, so their
exercises carry an ``answer_spec`` JSON document and the learner submits a
typed answer. This module parses the submitted text, ignores currency and
thousands separators, and compares the number with a tolerance.

It is pure standard library and never evaluates the learner's submission, so
it cannot execute anything and costs microseconds per attempt.
"""

from __future__ import annotations

import re
from typing import Any

MAX_ANSWER_BYTES = 8 * 1024
DEFAULT_TOLERANCE = 0.01

# Characters people type around numbers: currency signs, separators, and the
# unicode minus that some keyboards produce.
_CURRENCY = "₹$€£"
_REMOVE = str.maketrans({",": "", " ": "", "\u00a0": "", "\u2009": ""})

_NUMBER = re.compile(r"[-+]?\d+(?:\.\d+)?")


class InvalidAnswer(ValueError):
    """The submission cannot be interpreted as a number."""


def parse_number(text: str) -> float:
    """Extract the learner's answer as a float.

    Accepted forms: ``₹1,25,000``, ``Rs. 125000``, ``125000/-``,
    ``-12,500.50``, ``amount = 45000``. When several numbers appear, the last
    one wins because learners typically finish with ``= answer``.
    """
    if not isinstance(text, str) or not text.strip():
        raise InvalidAnswer("Write a numerical answer before submitting.")
    cleaned = (
        text.strip()
        .replace("–", "-")
        .replace("−", "-")
        .replace("/-", "")
    )
    for symbol in _CURRENCY:
        cleaned = cleaned.replace(symbol, "")
    cleaned = re.sub(r"(?i)\b(rs\.?|inr|rupees?)\b", "", cleaned)
    cleaned = cleaned.translate(_REMOVE)
    matches = _NUMBER.findall(cleaned)
    if not matches:
        raise InvalidAnswer("No number found in the answer.")
    return float(matches[-1])


def _normalise_spec(spec: Any) -> dict:
    if not isinstance(spec, dict):
        raise InvalidAnswer("This exercise is missing its answer specification.")
    if "value" not in spec:
        raise InvalidAnswer("This exercise is missing its expected value.")
    return spec


def grade(answer: str, spec: Any) -> dict[str, Any]:
    """Grade one numerical answer.

    Returns the same shape as :func:`app.services.code_runner.run_tests` so the
    practice API can store one consistent ``test_results`` document.
    """
    if not isinstance(answer, str) or len(answer.encode("utf-8")) > MAX_ANSWER_BYTES:
        return {
            "passed": 0,
            "failed": 1,
            "total": 1,
            "details": [],
            "error": "Answer is empty or exceeds the 8 KB limit.",
        }

    try:
        expected_spec = _normalise_spec(spec)
        expected = float(expected_spec["value"])
        tolerance = abs(float(expected_spec.get("tolerance", DEFAULT_TOLERANCE)))
        submitted = parse_number(answer)
    except (InvalidAnswer, TypeError, ValueError) as exc:
        return {
            "passed": 0,
            "failed": 1,
            "total": 1,
            "details": [
                {
                    "test": 1,
                    "passed": False,
                    "error": str(exc),
                    "label": (spec or {}).get("label") if isinstance(spec, dict) else None,
                }
            ],
            "error": str(exc),
        }

    correct = abs(submitted - expected) <= tolerance
    label = expected_spec.get("label") or "Answer"
    # Never return the authored value in the grading payload: the response is
    # serialised to the browser, and the reference answer is only revealed by
    # the separate /solution endpoint after an attempt exists.
    detail = {
        "test": 1,
        "passed": correct,
        "label": label,
        "submitted": submitted,
    }
    if not correct:
        detail["error"] = f"{label}: the submitted value is not correct. Check your working and try again."

    return {
        "passed": 1 if correct else 0,
        "failed": 0 if correct else 1,
        "total": 1,
        "details": [detail],
        "error": None if correct else detail["error"],
        "verification_mode": "numeric_answer",
    }


def public_spec(spec: Any) -> dict | None:
    """Return the learner-facing part of a spec (never the expected value)."""
    if not isinstance(spec, dict):
        return None
    return {
        "type": "number",
        "label": spec.get("label"),
        "unit": spec.get("unit"),
        "decimals": spec.get("decimals", 2),
        "tolerance": spec.get("tolerance", DEFAULT_TOLERANCE),
    }
