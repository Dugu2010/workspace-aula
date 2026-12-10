from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.models import LeaderboardEntry, UserStats
from app.schemas import LeaderboardEntryResponse, UserRankResponse
from app.utils.deps import get_current_active_user
from app.models import User
from datetime import date, timedelta

router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])

ALL_TIME_START = date(2020, 1, 1)


def period_bounds(period: str) -> tuple[date, date]:
    """Return the (start, end) of the requested leaderboard period."""
    today = date.today()
    if period == "daily":
        return today, today
    if period == "weekly":
        return today - timedelta(days=today.weekday()), today
    if period == "monthly":
        return today.replace(day=1), today
    return ALL_TIME_START, today


# ── Leaderboard ─────────────────────────────────────────────────

@router.get("", response_model=list[LeaderboardEntryResponse], include_in_schema=False)
@router.get("/", response_model=list[LeaderboardEntryResponse])
async def get_leaderboard(
    period: str = Query(default="weekly", pattern="^(daily|weekly|monthly|all_time)$"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    period_start, _ = period_bounds(period)

    # One joined query instead of a user lookup per row; the level comes from
    # UserStats so the response is not a placeholder zero.
    result = await db.execute(
        select(LeaderboardEntry, User, UserStats)
        .join(User, User.id == LeaderboardEntry.user_id)
        .outerjoin(UserStats, UserStats.user_id == LeaderboardEntry.user_id)
        .where(
            LeaderboardEntry.period_type == period,
            LeaderboardEntry.period_start == period_start,
            LeaderboardEntry.xp_earned > 0,
            User.deleted_at.is_(None),
            User.is_active.is_(True),
        )
        .order_by(LeaderboardEntry.xp_earned.desc(), User.display_name.asc())
        .limit(100)
    )
    rows = result.all()

    if rows:
        return [
            LeaderboardEntryResponse(
                user_id=entry.user_id,
                display_name=user.display_name,
                avatar_url=user.avatar_url,
                xp_earned=entry.xp_earned,
                rank=index + 1,
                current_level=stats.current_level if stats else 1,
            )
            for index, (entry, user, stats) in enumerate(rows)
        ]

    # No period activity yet: show the all-time standings instead of an empty page.
    fallback = await db.execute(
        select(User, UserStats)
        .join(UserStats, UserStats.user_id == User.id)
        .where(
            User.deleted_at.is_(None),
            User.is_active.is_(True),
            UserStats.total_xp > 0,
        )
        .order_by(UserStats.total_xp.desc(), User.display_name.asc())
        .limit(100)
    )
    return [
        LeaderboardEntryResponse(
            user_id=user.id,
            display_name=user.display_name,
            avatar_url=user.avatar_url,
            xp_earned=stats.total_xp,
            rank=index + 1,
            current_level=stats.current_level,
        )
        for index, (user, stats) in enumerate(fallback.all())
    ]


# ── My Rank ─────────────────────────────────────────────────────

@router.get("/me", response_model=UserRankResponse)
async def get_my_rank(
    period: str = Query(default="weekly", pattern="^(daily|weekly|monthly|all_time)$"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    period_start, _ = period_bounds(period)

    # A user has one entry per period. Filtering only by user and period type
    # raised MultipleResultsFound as soon as a second week existed.
    entry = (
        await db.execute(
            select(LeaderboardEntry).where(
                LeaderboardEntry.user_id == current_user.id,
                LeaderboardEntry.period_type == period,
                LeaderboardEntry.period_start == period_start,
            )
        )
    ).scalar_one_or_none()

    if entry is not None and entry.xp_earned > 0:
        better = (
            await db.execute(
                select(func.count(LeaderboardEntry.id)).where(
                    LeaderboardEntry.period_type == period,
                    LeaderboardEntry.period_start == period_start,
                    LeaderboardEntry.xp_earned > entry.xp_earned,
                )
            )
        ).scalar() or 0
        return UserRankResponse(rank=better + 1, xp_earned=entry.xp_earned, period_type=period)

    # No activity in this period: report the unpaid rank based on all-time XP.
    stats = (
        await db.execute(select(UserStats).where(UserStats.user_id == current_user.id))
    ).scalar_one_or_none()
    if stats:
        better = (
            await db.execute(
                select(func.count(UserStats.id)).where(UserStats.total_xp > stats.total_xp)
            )
        ).scalar() or 0
        return UserRankResponse(
            rank=better + 1,
            xp_earned=0,
            period_type=period,
        )

    return UserRankResponse(rank=0, xp_earned=0, period_type=period)
