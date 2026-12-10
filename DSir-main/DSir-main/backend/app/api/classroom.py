"""Classroom / school-life API: feed, messages, calendar, assignments, library.

These are the surfaces a learner lives in between lessons. Everything is
scoped to a class the learner is enrolled in (or campus-wide content, stored
with a NULL ``course_id``), while teachers and admins see the whole school.
"""

from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import (
    AbsenceReport,
    Assignment,
    AssignmentSubmission,
    CalendarEvent,
    Course,
    Enrollment,
    FeedComment,
    FeedPost,
    FeedReaction,
    LibraryResource,
    Message,
    MessageThread,
    Notification,
    NotificationType,
    ThreadParticipant,
    User,
    UserRole,
)
from app.schemas import (
    AbsenceCreate,
    AbsenceResponse,
    AbsenceReviewRequest,
    AssignmentCreate,
    AssignmentResponse,
    AssignmentSubmissionCreate,
    AssignmentSubmissionResponse,
    CalendarEventCreate,
    CalendarEventResponse,
    FeedCommentCreate,
    FeedCommentResponse,
    FeedPostCreate,
    FeedPostResponse,
    GradeSubmissionRequest,
    MessageCreate,
    MessageResponse,
    PaginatedResponse,
    ReactionRequest,
    ResubmissionGrantRequest,
    ResourceCreate,
    ResourceResponse,
    ThreadCreate,
    ThreadResponse,
    UserSearchItem,
)
from app.utils.deps import get_current_active_user, require_teacher

router = APIRouter(prefix="/classroom", tags=["Classroom"])

STAFF_ROLES = (UserRole.TEACHER, UserRole.ADMIN, UserRole.SUPERADMIN)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _aware(value: datetime | None) -> datetime | None:
    """Coerce a naive timestamp (defaults use utcnow) to aware UTC."""
    if value is not None and value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def _is_staff(user: User) -> bool:
    return user.role in STAFF_ROLES


async def _enrolled_course_ids(db: AsyncSession, user: User) -> set[UUID]:
    if _is_staff(user):
        rows = (await db.execute(select(Course.id))).scalars().all()
        return set(rows)
    rows = (
        await db.execute(select(Enrollment.course_id).where(Enrollment.user_id == user.id))
    ).scalars().all()
    return set(rows)


async def _course_titles(db: AsyncSession, ids: set[UUID]) -> dict[UUID, str]:
    if not ids:
        return {}
    rows = (await db.execute(select(Course.id, Course.title).where(Course.id.in_(ids)))).all()
    return {row[0]: row[1] for row in rows}


async def _names(db: AsyncSession, ids: set[UUID]) -> dict[UUID, str]:
    ids = {i for i in ids if i is not None}
    if not ids:
        return {}
    rows = (
        await db.execute(select(User.id, User.display_name).where(User.id.in_(ids)))
    ).all()
    return {row[0]: row[1] for row in rows}


async def _require_course_access(db: AsyncSession, user: User, course_id: UUID | None) -> None:
    if course_id is None:
        return
    if _is_staff(user):
        return
    enrolled = (
        await db.execute(
            select(Enrollment.id).where(
                Enrollment.user_id == user.id,
                Enrollment.course_id == course_id,
            )
        )
    ).scalar_one_or_none()
    if enrolled is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enrolled in this course")


# ── Feed ────────────────────────────────────────────────────────

async def _feed_response(
    db: AsyncSession,
    posts: list[FeedPost],
    user_id: UUID,
    *,
    include_comments: bool = False,
) -> list[dict]:
    if not posts:
        return []
    post_ids = [p.id for p in posts]
    names = await _names(db, {p.author_id for p in posts})
    titles = await _course_titles(db, {p.course_id for p in posts if p.course_id})

    counts = dict(
        (
            await db.execute(
                select(FeedComment.post_id, func.count(FeedComment.id))
                .where(FeedComment.post_id.in_(post_ids))
                .group_by(FeedComment.post_id)
            )
        ).all()
    )
    reaction_counts = dict(
        (
            await db.execute(
                select(FeedReaction.post_id, func.count(FeedReaction.id))
                .where(FeedReaction.post_id.in_(post_ids))
                .group_by(FeedReaction.post_id)
            )
        ).all()
    )
    mine = set(
        (
            await db.execute(
                select(FeedReaction.post_id).where(
                    FeedReaction.post_id.in_(post_ids),
                    FeedReaction.user_id == user_id,
                )
            )
        ).scalars().all()
    )

    comments_by_post: dict[UUID, list[FeedComment]] = {pid: [] for pid in post_ids}
    if include_comments:
        rows = (
            await db.execute(
                select(FeedComment)
                .where(FeedComment.post_id.in_(post_ids))
                .order_by(FeedComment.created_at)
            )
        ).scalars().all()
        comment_names = await _names(db, {c.author_id for c in rows})
        for comment in rows:
            comments_by_post[comment.post_id].append(comment)
    else:
        comment_names = {}

    items = []
    for post in posts:
        item = FeedPostResponse(
            id=post.id,
            course_id=post.course_id,
            course_title=titles.get(post.course_id),
            author_id=post.author_id,
            author_name=names.get(post.author_id, ""),
            title=post.title,
            body=post.body,
            scope=post.scope,
            is_pinned=post.is_pinned,
            attachment_url=post.attachment_url,
            created_at=post.created_at,
            comment_count=counts.get(post.id, 0),
            reaction_count=reaction_counts.get(post.id, 0),
            reacted=post.id in mine,
            comments=[
                FeedCommentResponse(
                    id=c.id,
                    author_id=c.author_id,
                    author_name=comment_names.get(c.author_id, ""),
                    body=c.body,
                    created_at=c.created_at,
                )
                for c in comments_by_post.get(post.id, [])
            ],
        )
        items.append(item.model_dump())
    return items


def _feed_visibility(user: User, enrolled: set[UUID]):
    """A post is visible when it is campus-wide or in a class the user has."""
    if _is_staff(user):
        return or_(FeedPost.course_id.is_(None), FeedPost.course_id.is_not(None))
    return or_(FeedPost.course_id.is_(None), FeedPost.course_id.in_(enrolled))


@router.get("/feed", response_model=PaginatedResponse)
async def list_feed(
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    course_id: UUID | None = Query(default=None),
    scope: str | None = Query(default=None, pattern=r"^(course|school)$"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    enrolled = await _enrolled_course_ids(db, current_user)
    if course_id is not None:
        await _require_course_access(db, current_user, course_id)

    conditions = [_feed_visibility(current_user, enrolled)]
    if course_id is not None:
        conditions.append(FeedPost.course_id == course_id)
    if scope is not None:
        conditions.append(FeedPost.scope == scope)

    total = (
        await db.execute(select(func.count(FeedPost.id)).where(*conditions))
    ).scalar() or 0
    posts = (
        await db.execute(
            select(FeedPost)
            .where(*conditions)
            .order_by(FeedPost.is_pinned.desc(), FeedPost.created_at.desc())
            .offset((page - 1) * size)
            .limit(size)
        )
    ).scalars().all()

    items = await _feed_response(db, list(posts), current_user.id)
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=(total + size - 1) // size if total else 0,
    )


@router.post("/feed", response_model=FeedPostResponse, status_code=status.HTTP_201_CREATED)
async def create_feed_post(
    data: FeedPostCreate,
    current_user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    if data.scope == "course" and data.course_id is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A course announcement needs a course_id.",
        )
    if data.course_id is not None:
        course = (
            await db.execute(select(Course.id).where(Course.id == data.course_id))
        ).scalar_one_or_none()
        if course is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    post = FeedPost(
        course_id=None if data.scope == "school" else data.course_id,
        author_id=current_user.id,
        title=data.title,
        body=data.body,
        scope=data.scope,
        is_pinned=data.is_pinned,
        attachment_url=data.attachment_url,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)
    items = await _feed_response(db, [post], current_user.id)
    return items[0]


@router.get("/feed/{post_id}", response_model=FeedPostResponse)
async def get_feed_post(
    post_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    post = (await db.execute(select(FeedPost).where(FeedPost.id == post_id))).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    await _require_course_access(db, current_user, post.course_id)
    items = await _feed_response(db, [post], current_user.id, include_comments=True)
    return items[0]


@router.post(
    "/feed/{post_id}/comments",
    response_model=FeedCommentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def comment_on_post(
    post_id: UUID,
    data: FeedCommentCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    post = (await db.execute(select(FeedPost).where(FeedPost.id == post_id))).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    await _require_course_access(db, current_user, post.course_id)

    comment = FeedComment(post_id=post_id, author_id=current_user.id, body=data.body)
    db.add(comment)
    await db.commit()
    await db.refresh(comment)
    return FeedCommentResponse(
        id=comment.id,
        author_id=comment.author_id,
        author_name=current_user.display_name,
        body=comment.body,
        created_at=comment.created_at,
    )


@router.post("/feed/{post_id}/reactions")
async def toggle_reaction(
    post_id: UUID,
    data: ReactionRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    post = (await db.execute(select(FeedPost).where(FeedPost.id == post_id))).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    await _require_course_access(db, current_user, post.course_id)

    existing = (
        await db.execute(
            select(FeedReaction).where(
                FeedReaction.post_id == post_id,
                FeedReaction.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        await db.delete(existing)
        reacted = False
    else:
        db.add(FeedReaction(post_id=post_id, user_id=current_user.id, reaction=data.reaction))
        reacted = True

    await db.commit()
    count = (
        await db.execute(
            select(func.count(FeedReaction.id)).where(FeedReaction.post_id == post_id)
        )
    ).scalar() or 0
    return {"reacted": reacted, "reaction_count": count}


@router.delete("/feed/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_feed_post(
    post_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    post = (await db.execute(select(FeedPost).where(FeedPost.id == post_id))).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    if post.author_id != current_user.id and not _is_staff(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    await db.delete(post)
    await db.commit()


# ── People search (start a conversation) ────────────────────────

@router.get("/people", response_model=PaginatedResponse)
async def search_people(
    q: str = Query(default="", max_length=100),
    limit: int = Query(default=20, ge=1, le=50),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(User).where(
        User.id != current_user.id,
        User.deleted_at.is_(None),
        User.is_active.is_(True),
    )
    if q.strip():
        pattern = f"%{q.strip()}%"
        query = query.where(or_(User.display_name.ilike(pattern), User.username.ilike(pattern)))
    users = (
        await db.execute(query.order_by(User.display_name).limit(limit))
    ).scalars().all()
    return PaginatedResponse(
        items=[
            UserSearchItem(
                id=u.id,
                display_name=u.display_name,
                username=u.username,
                role=u.role.value if hasattr(u.role, "value") else str(u.role),
                avatar_url=u.avatar_url,
            ).model_dump()
            for u in users
        ],
        total=len(users),
        page=1,
        size=limit,
        pages=1,
    )


# ── Messages ────────────────────────────────────────────────────

async def _thread_or_404(db: AsyncSession, thread_id: UUID) -> MessageThread:
    thread = (
        await db.execute(select(MessageThread).where(MessageThread.id == thread_id))
    ).scalar_one_or_none()
    if thread is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return thread


async def _participant_or_403(
    db: AsyncSession, thread_id: UUID, user_id: UUID
) -> ThreadParticipant:
    participant = (
        await db.execute(
            select(ThreadParticipant).where(
                ThreadParticipant.thread_id == thread_id,
                ThreadParticipant.user_id == user_id,
            )
        )
    ).scalar_one_or_none()
    if participant is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not a participant in this conversation",
        )
    return participant


@router.get("/threads", response_model=PaginatedResponse)
async def list_threads(
    page: int = Query(default=1, ge=1),
    size: int = Query(default=30, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    member_of = select(ThreadParticipant.thread_id).where(
        ThreadParticipant.user_id == current_user.id
    )
    total = (
        await db.execute(
            select(func.count(MessageThread.id)).where(MessageThread.id.in_(member_of))
        )
    ).scalar() or 0
    threads = (
        await db.execute(
            select(MessageThread)
            .where(MessageThread.id.in_(member_of))
            .order_by(MessageThread.last_message_at.desc().nullslast(), MessageThread.created_at.desc())
            .offset((page - 1) * size)
            .limit(size)
        )
    ).scalars().all()
    if not threads:
        return PaginatedResponse(items=[], total=total, page=page, size=size, pages=0)

    thread_ids = [t.id for t in threads]
    participants = (
        await db.execute(
            select(ThreadParticipant).where(ThreadParticipant.thread_id.in_(thread_ids))
        )
    ).scalars().all()
    names = await _names(db, {p.user_id for p in participants})
    part_by_thread: dict[UUID, list[ThreadParticipant]] = {tid: [] for tid in thread_ids}
    for p in participants:
        part_by_thread[p.thread_id].append(p)

    # One DISTINCT ON query gives the newest message per thread.
    latest = (
        await db.execute(
            select(Message)
            .where(Message.thread_id.in_(thread_ids))
            .distinct(Message.thread_id)
            .order_by(Message.thread_id, Message.created_at.desc())
        )
    ).scalars().all()
    latest_by_thread = {m.thread_id: m for m in latest}

    unread_rows = (
        await db.execute(
            select(Message.thread_id, func.count(Message.id))
            .join(
                ThreadParticipant,
                and_(
                    ThreadParticipant.thread_id == Message.thread_id,
                    ThreadParticipant.user_id == current_user.id,
                ),
            )
            .where(
                Message.thread_id.in_(thread_ids),
                Message.sender_id != current_user.id,
                or_(
                    ThreadParticipant.last_read_at.is_(None),
                    Message.created_at > ThreadParticipant.last_read_at,
                ),
            )
            .group_by(Message.thread_id)
        )
    ).all()
    unread = {row[0]: int(row[1]) for row in unread_rows}

    items = []
    for thread in threads:
        people = part_by_thread.get(thread.id, [])
        others = [p.user_id for p in people if p.user_id != current_user.id]
        display_names = [names.get(uid, "") for uid in others]
        title = thread.title
        if not title and not thread.is_group and len(display_names) == 1:
            title = display_names[0]
        last = latest_by_thread.get(thread.id)
        items.append(
            ThreadResponse(
                id=thread.id,
                title=title,
                course_id=thread.course_id,
                is_group=thread.is_group,
                participant_ids=[p.user_id for p in people],
                participant_names=display_names,
                last_message=last.body if last else None,
                last_message_at=last.created_at if last else thread.last_message_at,
                unread_count=unread.get(thread.id, 0),
                created_at=thread.created_at,
            ).model_dump()
        )

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=(total + size - 1) // size if total else 0,
    )


@router.post("/threads", response_model=ThreadResponse, status_code=status.HTTP_201_CREATED)
async def create_thread(
    data: ThreadCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    participant_ids = {pid for pid in data.participant_ids if pid != current_user.id}
    if not participant_ids:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Choose at least one other participant.",
        )
    found = (
        await db.execute(
            select(User).where(
                User.id.in_(participant_ids),
                User.deleted_at.is_(None),
                User.is_active.is_(True),
            )
        )
    ).scalars().all()
    if len(found) != len(participant_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="One or more participants were not found"
        )

    # Reuse an existing 1:1 conversation instead of creating a duplicate.
    if len(participant_ids) == 1:
        other_id = next(iter(participant_ids))
        candidates = (
            await db.execute(
                select(MessageThread.id)
                .join(ThreadParticipant, ThreadParticipant.thread_id == MessageThread.id)
                .where(
                    MessageThread.is_group.is_(False),
                    ThreadParticipant.user_id.in_([current_user.id, other_id]),
                )
                .group_by(MessageThread.id)
                .having(func.count(func.distinct(ThreadParticipant.user_id)) == 2)
                .having(func.count(ThreadParticipant.id) == 2)
            )
        ).scalars().all()
        if candidates:
            existing = await _thread_or_404(db, candidates[0])
            participant = await _participant_or_403(db, existing.id, current_user.id)
            participant.last_read_at = _now()
            await db.commit()
            names = await _names(db, participant_ids)
            return ThreadResponse(
                id=existing.id,
                title=existing.title or names.get(other_id, ""),
                course_id=existing.course_id,
                is_group=existing.is_group,
                participant_ids=[current_user.id, other_id],
                participant_names=[names.get(other_id, "")],
                last_message=None,
                last_message_at=None,
                unread_count=0,
                created_at=existing.created_at,
            ).model_dump()

    thread = MessageThread(
        title=data.title,
        course_id=data.course_id,
        is_group=len(participant_ids) > 1,
        created_by=current_user.id,
    )
    db.add(thread)
    await db.flush()
    db.add(ThreadParticipant(thread_id=thread.id, user_id=current_user.id, last_read_at=_now()))
    for pid in participant_ids:
        db.add(ThreadParticipant(thread_id=thread.id, user_id=pid))
    await db.commit()
    await db.refresh(thread)

    names = await _names(db, participant_ids)
    # A direct conversation is titled by the other person so the inbox reads
    # naturally without the client having to resolve participant names.
    title = thread.title
    if not title and not thread.is_group and len(participant_ids) == 1:
        title = names.get(next(iter(participant_ids)), "")
    return ThreadResponse(
        id=thread.id,
        title=title,
        course_id=thread.course_id,
        is_group=thread.is_group,
        participant_ids=[current_user.id, *participant_ids],
        participant_names=[names.get(pid, "") for pid in participant_ids],
        last_message=None,
        last_message_at=None,
        unread_count=0,
        created_at=thread.created_at,
    ).model_dump()


@router.get("/threads/{thread_id}/messages", response_model=list[MessageResponse])
async def get_messages(
    thread_id: UUID,
    limit: int = Query(default=200, ge=1, le=500),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    await _thread_or_404(db, thread_id)
    participant = await _participant_or_403(db, thread_id, current_user.id)

    rows = (
        await db.execute(
            select(Message)
            .where(Message.thread_id == thread_id)
            .order_by(Message.created_at.desc())
            .limit(limit)
        )
    ).scalars().all()
    rows = list(reversed(rows))
    names = await _names(db, {m.sender_id for m in rows})

    participant.last_read_at = _now()
    await db.commit()

    return [
        MessageResponse(
            id=m.id,
            thread_id=m.thread_id,
            sender_id=m.sender_id,
            sender_name=names.get(m.sender_id, ""),
            body=m.body,
            created_at=m.created_at,
        )
        for m in rows
    ]


@router.post(
    "/threads/{thread_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def send_message(
    thread_id: UUID,
    data: MessageCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    thread = await _thread_or_404(db, thread_id)
    await _participant_or_403(db, thread_id, current_user.id)

    message = Message(thread_id=thread_id, sender_id=current_user.id, body=data.body)
    db.add(message)
    thread.last_message_at = _now()
    await db.flush()

    # Notify the other members; a direct conversation is the common case.
    others = (
        await db.execute(
            select(ThreadParticipant.user_id).where(
                ThreadParticipant.thread_id == thread_id,
                ThreadParticipant.user_id != current_user.id,
            )
        )
    ).scalars().all()
    for user_id in others:
        db.add(
            Notification(
                user_id=user_id,
                type=NotificationType.SOCIAL,
                title=f"New message from {current_user.display_name}",
                body=data.body[:180],
                data={"thread_id": str(thread_id)},
            )
        )

    await db.commit()
    await db.refresh(message)
    return MessageResponse(
        id=message.id,
        thread_id=message.thread_id,
        sender_id=message.sender_id,
        sender_name=current_user.display_name,
        body=message.body,
        created_at=message.created_at,
    )


@router.get("/threads/unread-count")
async def unread_message_count(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    count = (
        await db.execute(
            select(func.count(Message.id))
            .join(
                ThreadParticipant,
                and_(
                    ThreadParticipant.thread_id == Message.thread_id,
                    ThreadParticipant.user_id == current_user.id,
                ),
            )
            .where(
                Message.sender_id != current_user.id,
                or_(
                    ThreadParticipant.last_read_at.is_(None),
                    Message.created_at > ThreadParticipant.last_read_at,
                ),
            )
        )
    ).scalar() or 0
    return {"unread_count": int(count)}


# ── Calendar ────────────────────────────────────────────────────

@router.get("/calendar", response_model=list[CalendarEventResponse])
async def list_calendar(
    start: datetime | None = Query(default=None),
    end: datetime | None = Query(default=None),
    course_id: UUID | None = Query(default=None),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    start = _aware(start) or (_now() - timedelta(days=30))
    end = _aware(end) or (_now() + timedelta(days=90))
    if end < start:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="end must be after start"
        )
    if end - start > timedelta(days=366):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Choose a window of a year or less.",
        )

    enrolled = await _enrolled_course_ids(db, current_user)
    conditions = [
        CalendarEvent.starts_at <= end,
        or_(CalendarEvent.ends_at.is_(None), CalendarEvent.ends_at >= start),
    ]
    if course_id is not None:
        await _require_course_access(db, current_user, course_id)
        conditions.append(CalendarEvent.course_id == course_id)
    elif not _is_staff(current_user):
        conditions.append(
            or_(
                CalendarEvent.course_id.is_(None),
                CalendarEvent.course_id.in_(enrolled),
                CalendarEvent.created_by == current_user.id,
            )
        )

    events = (
        await db.execute(
            select(CalendarEvent).where(*conditions).order_by(CalendarEvent.starts_at)
        )
    ).scalars().all()
    titles = await _course_titles(db, {e.course_id for e in events if e.course_id})
    names = await _names(db, {e.created_by for e in events if e.created_by})
    return [
        CalendarEventResponse(
            id=e.id,
            course_id=e.course_id,
            course_title=titles.get(e.course_id),
            created_by=e.created_by,
            created_by_name=names.get(e.created_by, ""),
            title=e.title,
            description=e.description,
            event_type=e.event_type,
            starts_at=e.starts_at,
            ends_at=e.ends_at,
            location=e.location,
            is_all_day=e.is_all_day,
        )
        for e in events
    ]


@router.post("/calendar", response_model=CalendarEventResponse, status_code=status.HTTP_201_CREATED)
async def create_calendar_event(
    data: CalendarEventCreate,
    current_user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    if data.course_id is not None:
        exists = (
            await db.execute(select(Course.id).where(Course.id == data.course_id))
        ).scalar_one_or_none()
        if exists is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    event = CalendarEvent(
        course_id=data.course_id,
        created_by=current_user.id,
        title=data.title,
        description=data.description,
        event_type=data.event_type,
        starts_at=data.starts_at,
        ends_at=data.ends_at,
        location=data.location,
        is_all_day=data.is_all_day,
    )
    db.add(event)
    await db.commit()
    await db.refresh(event)
    title = None
    if event.course_id:
        title = (await _course_titles(db, {event.course_id})).get(event.course_id)
    return CalendarEventResponse(
        id=event.id,
        course_id=event.course_id,
        course_title=title,
        created_by=event.created_by,
        created_by_name=current_user.display_name,
        title=event.title,
        description=event.description,
        event_type=event.event_type,
        starts_at=event.starts_at,
        ends_at=event.ends_at,
        location=event.location,
        is_all_day=event.is_all_day,
    )


@router.delete("/calendar/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_calendar_event(
    event_id: UUID,
    current_user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    event = (
        await db.execute(select(CalendarEvent).where(CalendarEvent.id == event_id))
    ).scalar_one_or_none()
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    if event.created_by != current_user.id and current_user.role not in (
        UserRole.ADMIN,
        UserRole.SUPERADMIN,
    ):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    await db.delete(event)
    await db.commit()


# ── Assignments ─────────────────────────────────────────────────

async def _submission_response(
    db: AsyncSession,
    submission: AssignmentSubmission,
    names: dict[UUID, str] | None = None,
) -> AssignmentSubmissionResponse:
    student_name = (names or {}).get(submission.user_id)
    if student_name is None:
        student_name = (await _names(db, {submission.user_id})).get(submission.user_id, "")
    return AssignmentSubmissionResponse(
        id=submission.id,
        user_id=submission.user_id,
        student_name=student_name,
        content=submission.content,
        attachment_url=submission.attachment_url,
        status=submission.status,
        is_late=submission.is_late,
        score=float(submission.score) if submission.score is not None else None,
        feedback=submission.feedback,
        submitted_at=submission.submitted_at,
        graded_at=submission.graded_at,
    )


async def _assignment_responses(
    db: AsyncSession,
    assignments: list[Assignment],
    user: User,
    *,
    include_class_submissions: bool,
) -> list[dict]:
    if not assignments:
        return []
    ids = [a.id for a in assignments]
    titles = await _course_titles(db, {a.course_id for a in assignments})

    mine_rows = (
        await db.execute(
            select(AssignmentSubmission).where(
                AssignmentSubmission.assignment_id.in_(ids),
                AssignmentSubmission.user_id == user.id,
            )
        )
    ).scalars().all()
    mine_by_assignment = {s.assignment_id: s for s in mine_rows}

    count_rows = (
        await db.execute(
            select(AssignmentSubmission.assignment_id, func.count(AssignmentSubmission.id))
            .where(AssignmentSubmission.assignment_id.in_(ids))
            .group_by(AssignmentSubmission.assignment_id)
        )
    ).all()
    counts = {row[0]: int(row[1]) for row in count_rows}

    class_submissions: dict[UUID, list[AssignmentSubmission]] = {aid: [] for aid in ids}
    names: dict[UUID, str] = {}
    if include_class_submissions:
        rows = (
            await db.execute(
                select(AssignmentSubmission)
                .where(AssignmentSubmission.assignment_id.in_(ids))
                .order_by(AssignmentSubmission.submitted_at)
            )
        ).scalars().all()
        names = await _names(db, {s.user_id for s in rows})
        for submission in rows:
            class_submissions[submission.assignment_id].append(submission)

    now = _now()
    items = []
    for assignment in assignments:
        submission = mine_by_assignment.get(assignment.id)
        item = AssignmentResponse(
            id=assignment.id,
            course_id=assignment.course_id,
            course_title=titles.get(assignment.course_id),
            module_id=assignment.module_id,
            title=assignment.title,
            instructions=assignment.instructions,
            due_at=assignment.due_at,
            max_points=assignment.max_points,
            allow_late=assignment.allow_late,
            attachment_url=assignment.attachment_url,
            created_at=assignment.created_at,
            is_overdue=(_aware(assignment.due_at) or now) < now and submission is None,
            submission_count=counts.get(assignment.id, 0),
            my_submission=(
                await _submission_response(db, submission) if submission is not None else None
            ),
            submissions=[
                await _submission_response(db, s, names)
                for s in class_submissions.get(assignment.id, [])
            ],
        )
        items.append(item.model_dump())
    return items


@router.get("/assignments", response_model=PaginatedResponse)
async def list_assignments(
    page: int = Query(default=1, ge=1),
    size: int = Query(default=50, ge=1, le=100),
    course_id: UUID | None = Query(default=None),
    status_filter: str = Query(
        default="all", alias="status", pattern=r"^(all|upcoming|overdue|submitted|graded)$"
    ),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    enrolled = await _enrolled_course_ids(db, current_user)
    conditions = []
    if course_id is not None:
        await _require_course_access(db, current_user, course_id)
        conditions.append(Assignment.course_id == course_id)
    elif not _is_staff(current_user):
        conditions.append(Assignment.course_id.in_(enrolled))

    if status_filter == "upcoming":
        conditions.append(Assignment.due_at >= _now())
        conditions.append(
            ~select(AssignmentSubmission.id)
            .where(
                AssignmentSubmission.assignment_id == Assignment.id,
                AssignmentSubmission.user_id == current_user.id,
            )
            .exists()
        )
    elif status_filter == "overdue":
        conditions.append(Assignment.due_at < _now())
        conditions.append(
            ~select(AssignmentSubmission.id)
            .where(
                AssignmentSubmission.assignment_id == Assignment.id,
                AssignmentSubmission.user_id == current_user.id,
            )
            .exists()
        )
    elif status_filter in ("submitted", "graded"):
        exists = select(AssignmentSubmission.id).where(
            AssignmentSubmission.assignment_id == Assignment.id,
        )
        # A teacher's queue is about the class, not their own (non-existent)
        # hand-in: match any learner's submission.
        if not _is_staff(current_user):
            exists = exists.where(AssignmentSubmission.user_id == current_user.id)
        if status_filter == "graded":
            # A reopened hand-in is ungraded work awaiting the learner, so it
            # belongs under "submitted", not in the graded queue.
            exists = exists.where(AssignmentSubmission.status == "graded")
        conditions.append(exists.exists())

    total = (
        await db.execute(select(func.count(Assignment.id)).where(*conditions))
    ).scalar() or 0
    assignments = (
        await db.execute(
            select(Assignment)
            .where(*conditions)
            .order_by(Assignment.due_at.desc())
            .offset((page - 1) * size)
            .limit(size)
        )
    ).scalars().all()

    # Newest deadlines first is fine for the archive, but the learner's
    # default list reads better with what is due next at the top.
    if status_filter in ("all", "upcoming", "overdue"):
        assignments = sorted(
            assignments,
            key=lambda a: _aware(a.due_at) or _now(),
            reverse=(status_filter == "overdue"),
        )

    items = await _assignment_responses(
        db, list(assignments), current_user, include_class_submissions=_is_staff(current_user)
    )
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=(total + size - 1) // size if total else 0,
    )


@router.get("/assignments/{assignment_id}", response_model=AssignmentResponse)
async def get_assignment(
    assignment_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    assignment = (
        await db.execute(select(Assignment).where(Assignment.id == assignment_id))
    ).scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    await _require_course_access(db, current_user, assignment.course_id)
    items = await _assignment_responses(
        db, [assignment], current_user, include_class_submissions=_is_staff(current_user)
    )
    return items[0]


@router.post("/assignments", response_model=AssignmentResponse, status_code=status.HTTP_201_CREATED)
async def create_assignment(
    data: AssignmentCreate,
    current_user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    course = (
        await db.execute(select(Course).where(Course.id == data.course_id))
    ).scalar_one_or_none()
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    assignment = Assignment(
        course_id=data.course_id,
        module_id=data.module_id,
        created_by=current_user.id,
        title=data.title,
        instructions=data.instructions,
        due_at=data.due_at,
        max_points=data.max_points,
        allow_late=data.allow_late,
        attachment_url=data.attachment_url,
    )
    db.add(assignment)
    await db.flush()

    # Put the deadline on the class calendar and tell enrolled learners.
    db.add(
        CalendarEvent(
            course_id=data.course_id,
            created_by=current_user.id,
            title=f"Due: {data.title}",
            description="Assignment deadline",
            event_type="assignment",
            starts_at=data.due_at,
            ends_at=data.due_at,
        )
    )
    enrolled = (
        await db.execute(select(Enrollment.user_id).where(Enrollment.course_id == data.course_id))
    ).scalars().all()
    for user_id in enrolled[:1000]:
        db.add(
            Notification(
                user_id=user_id,
                type=NotificationType.COURSE,
                title=f"New assignment: {data.title}",
                body=f"Due {data.due_at:%d %b %Y, %H:%M} · {course.title}",
                data={"assignment_id": str(assignment.id), "course_id": str(data.course_id)},
            )
        )
    await db.commit()
    await db.refresh(assignment)
    items = await _assignment_responses(
        db, [assignment], current_user, include_class_submissions=False
    )
    return items[0]


@router.post(
    "/assignments/{assignment_id}/submit",
    response_model=AssignmentSubmissionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_assignment(
    assignment_id: UUID,
    data: AssignmentSubmissionCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    assignment = (
        await db.execute(select(Assignment).where(Assignment.id == assignment_id))
    ).scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    await _require_course_access(db, current_user, assignment.course_id)

    if data.content is None and data.attachment_url is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Add a written answer or a file link before submitting.",
        )

    existing = (
        await db.execute(
            select(AssignmentSubmission).where(
                AssignmentSubmission.assignment_id == assignment_id,
                AssignmentSubmission.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()
    # A graded hand-in is locked unless the teacher reopened it.
    reopened = existing is not None and existing.status == "returned"
    if existing is not None and not reopened and existing.score is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This assignment has already been graded; ask your teacher for a resubmission.",
        )

    now = _now()
    late = now > (_aware(assignment.due_at) or now)
    # A granted resubmission overrides the late lock: the teacher chose to
    # reopen the hand-in after the deadline.
    if late and not assignment.allow_late and not reopened:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The deadline has passed and late submissions are closed.",
        )

    if existing is not None:
        existing.content = data.content
        existing.attachment_url = data.attachment_url
        existing.submitted_at = now
        existing.is_late = late
        existing.status = "submitted"
        # The replacement attempt starts ungraded; the learner keeps the old
        # grade and feedback in their notification history.
        existing.score = None
        existing.feedback = None
        existing.graded_by = None
        existing.graded_at = None
        submission = existing
    else:
        submission = AssignmentSubmission(
            assignment_id=assignment_id,
            user_id=current_user.id,
            content=data.content,
            attachment_url=data.attachment_url,
            is_late=late,
        )
        db.add(submission)
    await db.commit()
    await db.refresh(submission)
    return await _submission_response(db, submission, {current_user.id: current_user.display_name})


@router.put(
    "/assignments/submissions/{submission_id}/grade",
    response_model=AssignmentSubmissionResponse,
)
async def grade_submission(
    submission_id: UUID,
    data: GradeSubmissionRequest,
    current_user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    submission = (
        await db.execute(
            select(AssignmentSubmission).where(AssignmentSubmission.id == submission_id)
        )
    ).scalar_one_or_none()
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    assignment = (
        await db.execute(select(Assignment).where(Assignment.id == submission.assignment_id))
    ).scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    if data.score > assignment.max_points:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Score cannot exceed {assignment.max_points} points.",
        )

    submission.score = data.score
    submission.feedback = data.feedback
    submission.status = "graded"
    submission.graded_by = current_user.id
    submission.graded_at = _now()
    db.add(
        Notification(
            user_id=submission.user_id,
            type=NotificationType.COURSE,
            title=f"Feedback on {assignment.title}",
            body=f"{data.score:g}/{assignment.max_points} · {data.feedback[:160] if data.feedback else 'Open the assignment to review.'}",
            data={"assignment_id": str(assignment.id)},
        )
    )
    await db.commit()
    await db.refresh(submission)
    return await _submission_response(db, submission)


@router.post(
    "/assignments/submissions/{submission_id}/resubmission",
    response_model=AssignmentSubmissionResponse,
)
async def grant_resubmission(
    submission_id: UUID,
    data: ResubmissionGrantRequest | None = None,
    current_user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    """Reopen a graded hand-in so the learner can submit a new attempt.

    The score and feedback stay on the row while it is open, so the learner can
    see what to fix; the next submission replaces them with a fresh attempt.
    """
    submission = (
        await db.execute(
            select(AssignmentSubmission).where(AssignmentSubmission.id == submission_id)
        )
    ).scalar_one_or_none()
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    assignment = (
        await db.execute(select(Assignment).where(Assignment.id == submission.assignment_id))
    ).scalar_one_or_none()
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    if submission.status == "returned":
        return await _submission_response(db, submission)
    if submission.score is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This hand-in has not been graded yet; there is nothing to reopen.",
        )

    submission.status = "returned"
    note = (data.note or "").strip() if data else ""
    body = (
        f"Your teacher reopened “{assignment.title}”. "
        f"Previous grade: {float(submission.score):g}/{assignment.max_points}."
    )
    if note:
        body = f"{body} {note[:300]}"
    db.add(
        Notification(
            user_id=submission.user_id,
            type=NotificationType.COURSE,
            title=f"Resubmission open: {assignment.title}",
            body=body,
            data={"assignment_id": str(assignment.id)},
        )
    )
    await db.commit()
    await db.refresh(submission)
    return await _submission_response(db, submission)


# ── Resource library ────────────────────────────────────────────

@router.get("/resources", response_model=PaginatedResponse)
async def list_resources(
    page: int = Query(default=1, ge=1),
    size: int = Query(default=30, ge=1, le=100),
    q: str = Query(default="", max_length=100),
    resource_type: str | None = Query(default=None, pattern=r"^(link|pdf|note|video|dataset)$"),
    course_id: UUID | None = Query(default=None),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    enrolled = await _enrolled_course_ids(db, current_user)
    conditions = []
    if course_id is not None:
        await _require_course_access(db, current_user, course_id)
        conditions.append(LibraryResource.course_id == course_id)
    elif not _is_staff(current_user):
        conditions.append(
            or_(
                LibraryResource.course_id.is_(None),
                LibraryResource.course_id.in_(enrolled),
            )
        )
    if resource_type:
        conditions.append(LibraryResource.resource_type == resource_type)
    if q.strip():
        pattern = f"%{q.strip()}%"
        conditions.append(
            or_(
                LibraryResource.title.ilike(pattern),
                LibraryResource.description.ilike(pattern),
            )
        )

    total = (
        await db.execute(select(func.count(LibraryResource.id)).where(*conditions))
    ).scalar() or 0
    resources = (
        await db.execute(
            select(LibraryResource)
            .where(*conditions)
            .order_by(LibraryResource.created_at.desc())
            .offset((page - 1) * size)
            .limit(size)
        )
    ).scalars().all()
    titles = await _course_titles(db, {r.course_id for r in resources if r.course_id})
    names = await _names(db, {r.created_by for r in resources if r.created_by})

    return PaginatedResponse(
        items=[
            ResourceResponse(
                id=r.id,
                course_id=r.course_id,
                course_title=titles.get(r.course_id),
                created_by=r.created_by,
                created_by_name=names.get(r.created_by, ""),
                title=r.title,
                description=r.description,
                resource_type=r.resource_type,
                url=r.url,
                content=r.content,
                tags=r.tags or [],
                created_at=r.created_at,
            ).model_dump()
            for r in resources
        ],
        total=total,
        page=page,
        size=size,
        pages=(total + size - 1) // size if total else 0,
    )


@router.post("/resources", response_model=ResourceResponse, status_code=status.HTTP_201_CREATED)
async def create_resource(
    data: ResourceCreate,
    current_user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    if data.resource_type != "note" and not data.url and not data.content:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A link, file address or note body is required.",
        )
    if data.course_id is not None:
        exists = (
            await db.execute(select(Course.id).where(Course.id == data.course_id))
        ).scalar_one_or_none()
        if exists is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    resource = LibraryResource(
        course_id=data.course_id,
        created_by=current_user.id,
        title=data.title,
        description=data.description,
        resource_type=data.resource_type,
        url=data.url,
        content=data.content,
        tags=[tag.strip() for tag in data.tags if tag.strip()][:20] or None,
    )
    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    title = None
    if resource.course_id:
        title = (await _course_titles(db, {resource.course_id})).get(resource.course_id)
    return ResourceResponse(
        id=resource.id,
        course_id=resource.course_id,
        course_title=title,
        created_by=resource.created_by,
        created_by_name=current_user.display_name,
        title=resource.title,
        description=resource.description,
        resource_type=resource.resource_type,
        url=resource.url,
        content=resource.content,
        tags=resource.tags or [],
        created_at=resource.created_at,
    )


# ── Absence reporting ───────────────────────────────────────────

async def _absence_responses(
    db: AsyncSession, reports: list[AbsenceReport]
) -> list[AbsenceResponse]:
    names = await _names(db, {r.user_id for r in reports})
    return [
        AbsenceResponse(
            id=r.id,
            user_id=r.user_id,
            student_name=names.get(r.user_id, ""),
            course_id=r.course_id,
            date_from=r.date_from,
            date_to=r.date_to,
            reason=r.reason,
            status=r.status,
            review_note=r.review_note,
            reviewed_at=r.reviewed_at,
            created_at=r.created_at,
        )
        for r in reports
    ]


@router.get("/absences", response_model=list[AbsenceResponse])
async def list_absences(
    scope: str = Query(default="mine", pattern=r"^(mine|review)$"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(AbsenceReport)
    if scope == "review":
        if not _is_staff(current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
            )
        query = query.where(AbsenceReport.status == "pending")
    else:
        query = query.where(AbsenceReport.user_id == current_user.id)
    reports = (
        await db.execute(query.order_by(AbsenceReport.created_at.desc()).limit(200))
    ).scalars().all()
    return await _absence_responses(db, list(reports))


@router.post("/absences", response_model=AbsenceResponse, status_code=status.HTTP_201_CREATED)
async def create_absence(
    data: AbsenceCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    if data.course_id is not None:
        await _require_course_access(db, current_user, data.course_id)
    report = AbsenceReport(
        user_id=current_user.id,
        course_id=data.course_id,
        date_from=data.date_from,
        date_to=data.date_to,
        reason=data.reason,
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)
    return (await _absence_responses(db, [report]))[0]


@router.put("/absences/{report_id}/review", response_model=AbsenceResponse)
async def review_absence(
    report_id: UUID,
    data: AbsenceReviewRequest,
    current_user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    report = (
        await db.execute(select(AbsenceReport).where(AbsenceReport.id == report_id))
    ).scalar_one_or_none()
    if report is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Absence report not found")

    report.status = data.status
    report.review_note = data.note
    report.reviewer_id = current_user.id
    report.reviewed_at = _now()
    db.add(
        Notification(
            user_id=report.user_id,
            type=NotificationType.SYSTEM,
            title=f"Absence {data.status}",
            body=data.note or f"Your report for {report.date_from} – {report.date_to} was {data.status}.",
            data={"absence_id": str(report.id)},
        )
    )
    await db.commit()
    await db.refresh(report)
    return (await _absence_responses(db, [report]))[0]
