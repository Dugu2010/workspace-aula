"""End-to-end proof that the learning engines are wired to the real API.

Runs against the configured PostgreSQL database (the same one the app uses).
It creates one throwaway learner, exercise and flashcards, drives them through
the HTTP API, and deletes them afterwards.
"""

import uuid
from datetime import datetime, timedelta, timezone

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, select, update

from app.database import async_session_factory
from app.main import app
from app.models import (
    Exercise,
    ExerciseDifficulty,
    ExerciseType,
    Flashcard,
    FlashcardStatus,
    KnowledgeTopic,
    Submission,
    User,
    UserKnowledge,
)
from app.services import mastery

PASSWORD = "Str0ng!Passw0rd"


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as api:
        yield api


async def _database_available() -> bool:
    try:
        async with async_session_factory() as db:
            await db.execute(select(1))
        return True
    except Exception:
        return False


@pytest.fixture
async def learner(client: AsyncClient):
    if not await _database_available():
        pytest.skip("PostgreSQL is not available for the end-to-end check")

    suffix = uuid.uuid4().hex[:10]
    email = f"engines-{suffix}@example.com"
    response = await client.post(
        "/api/v1/auth/signup",
        json={
            "email": email,
            "username": f"engine{suffix}",
            "display_name": "Engine Test",
            "password": PASSWORD,
        },
    )
    assert response.status_code == 201, response.text
    token = response.json()["access_token"]

    async with async_session_factory() as db:
        user = (
            await db.execute(select(User).where(User.email == email))
        ).scalar_one()
        user_id = user.id
        exercise = Exercise(
            id=uuid.uuid4(),
            title="BRS engine test",
            description="Reconcile the bank balance.",
            instructions="Enter the final reconciled balance.",
            language="accountancy",
            exercise_type=ExerciseType.NUMERIC_ANSWER,
            difficulty=ExerciseDifficulty.EASY,
            solution_code="",
            answer_spec={"value": 125000, "tolerance": 1},
            skill_tags=["engine-test-brs"],
        )
        db.add(exercise)
        legacy_card = Flashcard(
            id=uuid.uuid4(),
            user_id=user_id,
            front_content="Legacy SM-2 card",
            back_content="Written by the old scheduler",
            status=FlashcardStatus.REVIEW,
            interval_days=6,
            repetitions=2,
            ease_factor=2.5,
        )
        db.add(legacy_card)
        await db.commit()

    yield {
        "client": client,
        "headers": {"Authorization": f"Bearer {token}"},
        "user_id": user_id,
        "exercise_id": exercise.id,
        "legacy_card_id": legacy_card.id,
    }

    async with async_session_factory() as db:
        await db.execute(delete(User).where(User.id == user_id))
        await db.execute(
            delete(KnowledgeTopic).where(KnowledgeTopic.slug == "engine-test-brs")
        )
        await db.execute(delete(Exercise).where(Exercise.id == exercise.id))
        await db.commit()


async def _make_mistakes_due(user_id) -> None:
    async with async_session_factory() as db:
        await db.execute(
            update(Submission)
            .where(Submission.user_id == user_id, Submission.resolved_at.is_(None))
            .values(resurface_at=datetime.now(timezone.utc) - timedelta(hours=1))
        )
        await db.commit()


def _knowledge(items, slug="engine-test-brs"):
    return next(item for item in items if item["slug"] == slug)


@pytest.mark.asyncio
async def test_wrong_answer_opens_a_mistake_that_a_correct_answer_clears(learner):
    client = learner["client"]
    headers = learner["headers"]
    exercise_url = f"/api/v1/practice/exercises/{learner['exercise_id']}/submit"

    wrong = await client.post(exercise_url, json={"answer": "90000"}, headers=headers)
    assert wrong.status_code == 200, wrong.text
    assert wrong.json()["status"] == "failed"

    # A fresh mistake is not due yet, but it is in the notebook.
    due = await client.get("/api/v1/practice/mistakes", headers=headers)
    assert due.status_code == 200
    assert due.json() == []

    notebook = await client.get(
        "/api/v1/practice/mistakes?due_only=false", headers=headers
    )
    assert notebook.status_code == 200
    items = notebook.json()
    assert len(items) == 1
    assert items[0]["review_stage"] == 1
    assert items[0]["interval_days"] == 1
    assert items[0]["exercise_title"] == "BRS engine test"
    assert items[0]["score"] == 0.0

    knowledge = await client.get("/api/v1/users/me/knowledge", headers=headers)
    before = _knowledge(knowledge.json())
    assert before["level"] == "learning"
    assert before["mastery_level"] < 50

    # Once the interval passes, the API lists it as due.
    await _make_mistakes_due(learner["user_id"])
    due = await client.get("/api/v1/practice/mistakes", headers=headers)
    assert len(due.json()) == 1
    assert due.json()[0]["days_overdue"] >= 0

    correct = await client.post(
        exercise_url, json={"answer": "125000"}, headers=headers
    )
    assert correct.status_code == 200, correct.text
    assert correct.json()["status"] == "passed"

    cleared = await client.get(
        "/api/v1/practice/mistakes?due_only=false", headers=headers
    )
    assert cleared.json() == []

    knowledge = await client.get("/api/v1/users/me/knowledge", headers=headers)
    after = _knowledge(knowledge.json())
    assert after["mastery_level"] > before["mastery_level"]
    assert after["assessment_count"] == before["assessment_count"] + 1


@pytest.mark.asyncio
async def test_repeat_misses_move_down_the_resurfacing_ladder(learner):
    client = learner["client"]
    headers = learner["headers"]
    exercise_url = f"/api/v1/practice/exercises/{learner['exercise_id']}/submit"

    await client.post(exercise_url, json={"answer": "1"}, headers=headers)
    await client.post(exercise_url, json={"answer": "2"}, headers=headers)

    notebook = await client.get(
        "/api/v1/practice/mistakes?due_only=false", headers=headers
    )
    items = notebook.json()
    assert len(items) == 1, "only one open mistake per exercise"
    assert items[0]["review_stage"] == 2
    assert items[0]["interval_days"] == 3

    async with async_session_factory() as db:
        open_rows = (
            await db.execute(
                select(Submission).where(
                    Submission.user_id == learner["user_id"],
                    Submission.resolved_at.is_(None),
                )
            )
        ).scalars().all()
    assert len(open_rows) == 1
    assert open_rows[0].resurface_at is not None


@pytest.mark.asyncio
async def test_mastery_decays_in_the_api_after_time_passes(learner):
    client = learner["client"]
    headers = learner["headers"]
    exercise_url = f"/api/v1/practice/exercises/{learner['exercise_id']}/submit"

    await client.post(exercise_url, json={"answer": "125000"}, headers=headers)
    fresh = _knowledge(
        (await client.get("/api/v1/users/me/knowledge", headers=headers)).json()
    )
    assert fresh["mastery_level"] > 0
    assert fresh["is_stale"] is False

    # 120 days later the estimate the API returns has faded.
    async with async_session_factory() as db:
        await db.execute(
            update(UserKnowledge)
            .where(UserKnowledge.user_id == learner["user_id"])
            .values(
                last_practiced_at=datetime.now(timezone.utc) - timedelta(days=120)
            )
        )
        await db.commit()

    stale = _knowledge(
        (await client.get("/api/v1/users/me/knowledge", headers=headers)).json()
    )
    assert stale["is_stale"] is True
    assert stale["mastery_level"] < fresh["mastery_level"]
    assert stale["confidence"] < fresh["confidence"]
    assert mastery.LEVELS.index(stale["level"]) <= mastery.LEVELS.index(fresh["level"])


@pytest.mark.asyncio
async def test_review_endpoint_drives_fsrs_and_preserves_legacy_cards(learner):
    client = learner["client"]
    headers = learner["headers"]

    created = await client.post(
        "/api/v1/revision/flashcards",
        json={"front_content": "What is a BRS?", "back_content": "A reconciliation"},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    card_id = created.json()["id"]
    assert created.json()["stability"] is None

    first = await client.post(
        f"/api/v1/revision/flashcards/{card_id}/review",
        json={"rating": 3},
        headers=headers,
    )
    assert first.status_code == 200, first.text
    state = first.json()
    assert state["phase"] == "learning"
    assert state["interval_minutes"] == pytest.approx(10.0)
    assert state["stability"] > 0
    assert 1.0 <= state["difficulty"] <= 10.0

    listed = await client.get("/api/v1/revision/flashcards", headers=headers)
    card = next(c for c in listed.json()["items"] if c["id"] == card_id)
    assert card["stability"] == pytest.approx(state["stability"])
    assert card["difficulty"] == pytest.approx(state["difficulty"])
    assert card["next_review_at"] is not None
    assert card["status"] == "learning"

    # A card last written by SM-2 keeps its six-day interval as stability
    # instead of being reset by the new scheduler.
    legacy = await client.post(
        f"/api/v1/revision/flashcards/{learner['legacy_card_id']}/review",
        json={"quality": 4},
        headers=headers,
    )
    assert legacy.status_code == 200, legacy.text
    legacy_state = legacy.json()
    assert legacy_state["stability"] >= 6.0
    assert legacy_state["interval_days"] >= 6

    stats = await client.get("/api/v1/revision/stats", headers=headers)
    assert stats.status_code == 200
    assert stats.json()["total_cards"] >= 2
    assert stats.json()["average_stability"] > 0
