"""Regression test: a lesson page must surface its module assessment.

Module-level quizzes are stored with ``lesson_id = NULL``. The lesson quiz
endpoint used to filter on ``lesson_id`` only, so every authored module
assessment was invisible from the lesson that leads up to it.
"""

import uuid

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, select

from app.database import async_session_factory
from app.main import app
from app.models import ContentStatus, Course, Lesson, Module, Quiz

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
async def fixture(client: AsyncClient):
    if not await _database_available():
        pytest.skip("PostgreSQL is not available")

    suffix = uuid.uuid4().hex[:10]
    response = await client.post(
        "/api/v1/auth/signup",
        json={
            "email": f"quizlessons-{suffix}@example.com",
            "username": f"quizlessons{suffix}",
            "display_name": "Quiz Lessons",
            "password": PASSWORD,
        },
    )
    assert response.status_code == 201, response.text
    token = response.json()["access_token"]

    async with async_session_factory() as db:
        course = Course(
            title="Quiz routing fixture",
            slug=f"quiz-routing-{suffix}",
            description="fixture",
            status=ContentStatus.PUBLISHED,
        )
        db.add(course)
        await db.flush()

        module = Module(course_id=course.id, title="Module A", slug="module-a")
        other = Module(course_id=course.id, title="Module B", slug="module-b")
        db.add_all([module, other])
        await db.flush()

        lesson = Lesson(
            module_id=module.id,
            title="Lesson A1",
            slug="lesson-a1",
            content="x" * 700,
            content_markdown="x" * 700,
            status=ContentStatus.PUBLISHED,
        )
        db.add(lesson)
        await db.flush()

        db.add_all(
            [
                Quiz(
                    course_id=course.id,
                    module_id=module.id,
                    lesson_id=None,
                    title="Module A assessment",
                    question_count=6,
                ),
                Quiz(
                    course_id=course.id,
                    module_id=module.id,
                    lesson_id=lesson.id,
                    title="Lesson A1 checkpoint",
                    question_count=3,
                    display_order=2,
                ),
                Quiz(
                    course_id=course.id,
                    module_id=other.id,
                    lesson_id=None,
                    title="Module B assessment",
                    question_count=6,
                ),
            ]
        )
        await db.commit()
        course_id = course.id

    yield {
        "client": client,
        "headers": {"Authorization": f"Bearer {token}"},
        "slug": course.slug,
        "course_id": course_id,
    }

    async with async_session_factory() as db:
        await db.execute(delete(Quiz).where(Quiz.course_id == course_id))
        await db.execute(delete(Lesson).where(Lesson.module_id.in_(
            select(Module.id).where(Module.course_id == course_id)
        )))
        await db.execute(delete(Module).where(Module.course_id == course_id))
        await db.execute(delete(Course).where(Course.id == course_id))
        await db.commit()


@pytest.mark.asyncio
async def test_lesson_returns_its_module_assessment(fixture):
    api = fixture["client"]
    response = await api.get(
        f"/api/v1/learn/{fixture['slug']}/module-a/lesson-a1/quizzes",
        headers=fixture["headers"],
    )
    assert response.status_code == 200, response.text
    titles = [quiz["title"] for quiz in response.json()]
    assert "Module A assessment" in titles
    assert "Lesson A1 checkpoint" in titles
    assert "Module B assessment" not in titles
