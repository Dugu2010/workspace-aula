"""Registration conflicts must be a 409, not a 503 dependency failure.

The unique-violation is raised by ``db.flush()`` (to get the user id for the
stats row), so the duplicate handling has to wrap the flush as well as the
commit.
"""

import uuid

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, select

from app.database import async_session_factory
from app.main import app
from app.models import User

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


@pytest.mark.asyncio
async def test_duplicate_signup_returns_conflict(client: AsyncClient):
    if not await _database_available():
        pytest.skip("PostgreSQL is not available")

    suffix = uuid.uuid4().hex[:10]
    email = f"conflict-{suffix}@example.com"
    payload = {
        "email": email,
        "username": f"conflict{suffix}",
        "display_name": "Conflict Test",
        "password": PASSWORD,
    }

    try:
        first = await client.post("/api/v1/auth/signup", json=payload)
        assert first.status_code == 201, first.text

        duplicate_email = await client.post(
            "/api/v1/auth/signup",
            json={**payload, "username": f"other{suffix}"},
        )
        assert duplicate_email.status_code == 409, duplicate_email.text

        duplicate_username = await client.post(
            "/api/v1/auth/signup",
            json={**payload, "email": f"other-{suffix}@example.com"},
        )
        assert duplicate_username.status_code == 409, duplicate_username.text
    finally:
        async with async_session_factory() as db:
            await db.execute(delete(User).where(User.email.in_([email, f"other-{suffix}@example.com"])))
            await db.commit()
