"""Content integrity checks for the CBSE Class 11 Accountancy course.

These tests need no database. They verify structure, that every quiz question
has exactly one correct answer, that every numerical exercise's declared
answer matches its written solution, and that the grader accepts it.
"""

from __future__ import annotations

import re

import pytest

from app.content.accounts import ACCOUNTANCY_MODULES, ACCOUNTANCY_PROJECTS, ACCOUNTS_COURSE_META
from app.services import numeric_grader

LESSONS = [
    (module, lesson)
    for module in ACCOUNTANCY_MODULES
    for lesson in module["lessons"]
]
NUMERIC_EXERCISES = [
    (module, lesson, exercise)
    for module in ACCOUNTANCY_MODULES
    for lesson in module["lessons"]
    for exercise in lesson["exercises"]
]


def _digits(text: str) -> str:
    return re.sub(r"[^0-9.]", "", text)


def test_course_meta_is_complete():
    assert ACCOUNTS_COURSE_META["title"].strip()
    assert ACCOUNTS_COURSE_META["description"].strip()
    assert ACCOUNTS_COURSE_META["estimated_duration_minutes"] > 0
    assert len(ACCOUNTS_COURSE_META["learning_objectives"]) >= 5
    assert "https://" in ACCOUNTS_COURSE_META["sources"]


def test_course_follows_the_cbse_syllabus_scope():
    assert len(ACCOUNTANCY_MODULES) >= 12
    slugs = [module["slug"] for module in ACCOUNTANCY_MODULES]
    assert len(slugs) == len(set(slugs))
    required_topics = {
        "introduction-to-accounting",
        "theory-base-of-accounting",
        "recording-transactions-journal",
        "bank-reconciliation-statement",
        "trial-balance-and-rectification",
        "depreciation",
        "provisions-and-reserves",
        "financial-statements-of-sole-proprietor",
        "adjustments-in-financial-statements",
        "computerised-accounting-system",
    }
    assert required_topics.issubset(set(slugs))


def test_every_module_is_structurally_complete():
    for module in ACCOUNTANCY_MODULES:
        assert module["title"].strip()
        assert module["description"].strip()
        assert module["objectives"]
        assert module["estimated_duration_minutes"] > 0
        assert module["lessons"], module["slug"]
        quiz = module["quiz"]
        assert quiz["title"].strip()
        assert len(quiz["questions"]) >= 6, module["slug"]
        for question in quiz["questions"]:
            assert question["content"].strip()
            assert question["explanation"].strip()
            assert len(question["options"]) >= 3
            correct = [option for option, ok in question["options"] if ok]
            assert len(correct) == 1, f"{module['slug']}: {question['content']}"
            assert len({option for option, _ in question["options"]}) == len(question["options"])


def test_every_lesson_is_substantive():
    seen = set()
    for module, lesson in LESSONS:
        key = (module["slug"], lesson["slug"])
        assert key not in seen
        seen.add(key)
        assert lesson["title"].strip()
        assert lesson["description"].strip()
        assert lesson["objectives"]
        assert lesson["resources"], key
        assert len(lesson["content"]) >= 1500, f"{key} is too short"
        assert "##" in lesson["content"], f"{key} needs sections"
        for resource in lesson["resources"]:
            assert resource["title"].strip()
            assert resource["url"].startswith("https://")


def test_numerical_exercises_declare_a_checkable_answer():
    assert NUMERIC_EXERCISES, "the course should include numerical practice"
    for module, lesson, exercise in NUMERIC_EXERCISES:
        where = f"{module['slug']}/{lesson['slug']}/{exercise['title']}"
        assert exercise["language"] == "accounting", where
        assert exercise["type"] == "numeric_answer", where
        assert exercise["description"].strip(), where
        assert exercise["instructions"].strip(), where
        assert exercise["starter"].strip(), where
        assert exercise["solution"].strip(), where
        assert exercise["hints"], where
        assert exercise["points"] > 0, where
        spec = exercise["answer_spec"]
        assert isinstance(spec["value"], (int, float)), where
        assert spec["label"].strip(), where


@pytest.mark.parametrize(
    "module,lesson,exercise",
    NUMERIC_EXERCISES,
    ids=[f"{m['slug']}::{e['title']}" for m, _, e in NUMERIC_EXERCISES],
)
def test_solution_text_contains_the_declared_answer(module, lesson, exercise):
    value = exercise["answer_spec"]["value"]
    digits = _digits(exercise["solution"])
    assert str(int(value)) in digits, (
        f"{exercise['title']}: solution does not show the declared answer {value}"
    )


@pytest.mark.parametrize(
    "module,lesson,exercise",
    NUMERIC_EXERCISES,
    ids=[f"{m['slug']}::{e['title']}" for m, _, e in NUMERIC_EXERCISES],
)
def test_grader_accepts_a_formatted_answer(module, lesson, exercise):
    spec = exercise["answer_spec"]
    value = spec["value"]
    formatted = f"₹{value:,.0f}" if float(value).is_integer() else f"₹{value:,.2f}"
    result = numeric_grader.grade(formatted, spec)
    assert result["passed"] == 1, f"{exercise['title']}: {result['error']}"


def test_projects_are_documented_and_capstone_is_unique():
    assert len(ACCOUNTANCY_PROJECTS) >= 4
    for project in ACCOUNTANCY_PROJECTS:
        assert project["title"].strip()
        assert project["description"].strip()
        assert project["requirements"].strip()
        assert project["rubric"], project["title"]
        assert sum(item["points"] for item in project["rubric"]) == 100
    capstones = [project for project in ACCOUNTANCY_PROJECTS if project.get("is_capstone")]
    assert len(capstones) == 1
