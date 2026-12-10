from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.models import (
    Flashcard, FlashcardReview, FlashcardStatus,
    KnowledgeTopic, UserKnowledge, Lesson,
)
from app.schemas import (
    FlashcardCreate, FlashcardResponse, FlashcardReviewSubmit,
    PaginatedResponse,
)
from app.utils.deps import get_current_active_user
from app.models import User
from app.services import fsrs
from uuid import UUID
from datetime import datetime, timezone, date, timedelta

router = APIRouter(prefix="/revision", tags=["Revision"])


# ── Flashcards ──────────────────────────────────────────────────

@router.get("/flashcards", response_model=PaginatedResponse)
async def list_flashcards(
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    status_filter: str = Query(default=None, alias="status"),
    lesson_id: UUID = Query(default=None),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    filters = [Flashcard.user_id == current_user.id]
    if status_filter:
        try:
            filters.append(Flashcard.status == FlashcardStatus(status_filter))
        except ValueError:
            pass
    if lesson_id:
        filters.append(Flashcard.lesson_id == lesson_id)

    query = select(Flashcard).where(*filters)
    # The count must apply the same filters as the page, otherwise the client
    # shows the wrong number of pages under a status/lesson filter.
    count_query = select(func.count(Flashcard.id)).where(*filters)

    total = (await db.execute(count_query)).scalar() or 0
    result = await db.execute(
        query.order_by(Flashcard.next_review_at.asc().nullsfirst())
        .offset((page - 1) * size)
        .limit(size)
    )

    return PaginatedResponse(
        items=[FlashcardResponse.model_validate(f) for f in result.scalars().all()],
        total=total,
        page=page,
        size=size,
        pages=(total + size - 1) // size,
    )


@router.get("/flashcards/due", response_model=list[FlashcardResponse])
async def get_due_flashcards(
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(Flashcard)
        .where(
            Flashcard.user_id == current_user.id,
            (Flashcard.next_review_at <= now) | (Flashcard.next_review_at.is_(None)),
        )
        .order_by(Flashcard.ease_factor.asc())
        .limit(limit)
    )
    return [FlashcardResponse.model_validate(f) for f in result.scalars().all()]


@router.post("/flashcards", response_model=FlashcardResponse, status_code=status.HTTP_201_CREATED)
async def create_flashcard(
    data: FlashcardCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    card = Flashcard(
        user_id=current_user.id,
        lesson_id=data.lesson_id,
        front_content=data.front_content,
        back_content=data.back_content,
    )
    db.add(card)
    await db.flush()
    return card


@router.post("/flashcards/{card_id}/review")
async def review_flashcard(
    card_id: UUID,
    data: FlashcardReviewSubmit,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Flashcard).where(Flashcard.id == card_id, Flashcard.user_id == current_user.id)
    )
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found")

    if data.rating is None and data.quality is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Send a rating (1-4) or a legacy quality (0-5)",
        )

    now = datetime.now(timezone.utc)
    rating = data.rating if data.rating is not None else fsrs.rating_from_quality(data.quality)

    # Cards last written by the old SM-2 scheduler have no memory state; adopt
    # their interval/ease history as the initial FSRS state instead of resetting
    # them or refusing the review.
    state = fsrs.state_from_legacy(
        interval_days=card.interval_days,
        repetitions=card.repetitions,
        ease_factor=float(card.ease_factor or 2.5),
        status=card.status.value if hasattr(card.status, "value") else str(card.status),
        stability=card.stability,
        difficulty=card.difficulty,
        learning_step=card.learning_step or 0,
        lapses=card.lapses or 0,
    )
    result = fsrs.schedule(state, rating, now, card.last_reviewed_at)
    new_state = result.state

    card.stability = new_state.stability
    card.difficulty = new_state.difficulty
    card.learning_step = new_state.step
    card.lapses = new_state.lapses
    card.status = FlashcardStatus(new_state.phase)
    card.interval_days = max(0, int(round(result.interval_days)))
    card.repetitions = card.repetitions + 1 if rating != fsrs.AGAIN else 0

    card.last_reviewed_at = now
    card.next_review_at = result.next_review_at

    quality = data.quality if data.quality is not None else {1: 2, 2: 3, 3: 4, 4: 5}[rating]
    review = FlashcardReview(
        flashcard_id=card_id,
        user_id=current_user.id,
        quality=quality,
        rating=rating,
        time_spent_seconds=data.time_spent_seconds,
    )
    db.add(review)

    return {
        "detail": "Flashcard reviewed",
        "next_review_at": result.next_review_at.isoformat(),
        "interval_days": result.interval_days,
        "interval_minutes": round(result.interval_days * 1440, 1),
        "phase": new_state.phase,
        "stability": round(new_state.stability, 4),
        "difficulty": round(new_state.difficulty, 4),
        "retrievability_before": round(result.retrievability, 4),
    }


@router.delete("/flashcards/{card_id}")
async def delete_flashcard(
    card_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Flashcard).where(Flashcard.id == card_id, Flashcard.user_id == current_user.id)
    )
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found")
    await db.delete(card)
    return {"detail": "Flashcard deleted"}


# ── Revision Stats ──────────────────────────────────────────────

@router.get("/stats")
async def get_revision_stats(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    # Count cards by status
    status_counts = {}
    for s in FlashcardStatus:
        count_result = await db.execute(
            select(func.count(Flashcard.id)).where(
                Flashcard.user_id == current_user.id,
                Flashcard.status == s,
            )
        )
        status_counts[s.value] = count_result.scalar() or 0

    # Due today
    now = datetime.now(timezone.utc)
    due_result = await db.execute(
        select(func.count(Flashcard.id)).where(
            Flashcard.user_id == current_user.id,
            (Flashcard.next_review_at <= now) | (Flashcard.next_review_at.is_(None)),
        )
    )

    # Weekly reviews
    week_ago = now - timedelta(days=7)
    weekly_result = await db.execute(
        select(func.count(FlashcardReview.id)).where(
            FlashcardReview.user_id == current_user.id,
            FlashcardReview.reviewed_at >= week_ago,
        )
    )

    # Average ease (legacy) and FSRS stability, which is what intervals follow.
    ease_result = await db.execute(
        select(func.avg(Flashcard.ease_factor)).where(Flashcard.user_id == current_user.id)
    )
    stability_result = await db.execute(
        select(func.avg(Flashcard.stability)).where(Flashcard.user_id == current_user.id)
    )

    return {
        "total_cards": sum(status_counts.values()),
        "by_status": status_counts,
        "due_today": due_result.scalar() or 0,
        "reviewed_this_week": weekly_result.scalar() or 0,
        "average_ease_factor": round(float(ease_result.scalar() or 2.5), 2),
        "average_stability": round(float(stability_result.scalar() or 0), 2),
    }
