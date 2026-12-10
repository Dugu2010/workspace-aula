"""Seed the Aula-style classroom layer and the accountancy mock exams.

Run after the curriculum is seeded::

    python -m app.seed_curriculum --course accountancy
    python -m app.seed_classroom

Everything is keyed by a natural key (course + title, thread title, quiz
title) and created only when missing, so a second run reports zero new rows
and never duplicates an announcement, deadline, resource or paper.
"""

import asyncio
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.database import async_session_factory
from app.models import (
    Assignment,
    CalendarEvent,
    Course,
    FeedPost,
    LibraryResource,
    Message,
    MessageThread,
    Question,
    QuestionOption,
    Quiz,
    ThreadParticipant,
    User,
    UserRole,
)

ACCOUNTANCY_SLUG = "cbse-class-11-accountancy"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _day(offset: int, hour: int = 9) -> datetime:
    base = _now().replace(hour=hour, minute=0, second=0, microsecond=0)
    return base + timedelta(days=offset)


FEED_POSTS = [
    {
        "title": "Welcome to Class 11 Accountancy",
        "body": (
            "This is our class feed. Lesson material, deadlines and exam notices land here. "
            "Start with the accounting equation, then work through the journal module before "
            "the first hand-in. Bring a calculator and a ruled practice book to every class."
        ),
        "is_pinned": True,
    },
    {
        "title": "Journal workshop on Friday",
        "body": (
            "We will solve a full set of transactions together: capital introduced, goods "
            "purchased on credit, cash sales, discount allowed and a bad debt. Attempt the "
            "journal exercise in Module 3 before class so we can compare treatments."
        ),
    },
    {
        "title": "Unit test syllabus",
        "body": (
            "The unit test covers Modules 1–4: meaning and objectives of accounting, basic "
            "terms, accounting equation, journal, ledger and subsidiary books. Objective "
            "section is 20 marks and the practical section is 30 marks."
        ),
    },
    {
        "title": "Project groups published",
        "body": (
            "Check the Projects tab for your group's sole-proprietorship project. Submit the "
            "trial balance and final accounts file by the deadline on the calendar. Marks "
            "follow the rubric in the library."
        ),
    },
    {
        "title": "Doubt-clearing session",
        "body": (
            "Optional doubt session on depreciation and provisions this Saturday at 10:00. "
            "Post your question in the feed or bring the exact line where you got stuck."
        ),
    },
    {
        "title": "Reminder: show your working",
        "body": (
            "In numerical answers, write the formula, the substitution and the final value "
            "with the rupee symbol. The practice engine accepts a number, but the board exam "
            "awards marks for the working."
        ),
    },
]

CALENDAR = [
    ("Accountancy class", "class", 0, 9, 60, "Room 11-A"),
    ("Accountancy class", "class", 2, 9, 60, "Room 11-A"),
    ("Journal entries workshop", "class", 4, 10, 90, "Room 11-A"),
    ("Unit test: Modules 1–4", "exam", 7, 9, 120, "Exam hall"),
    ("Half-yearly mock examination", "exam", 14, 9, 180, "Exam hall"),
    ("Assignment: journal entries", "assignment", 3, 23, 0, None),
    ("Assignment: final accounts", "assignment", 10, 23, 0, None),
    ("Pre-board mock examination", "exam", 28, 9, 180, "Exam hall"),
]

RESOURCES = [
    {
        "title": "NCERT Class 11 Accountancy — Part I",
        "description": "Official textbook: theoretical framework, journal, ledger and trial balance.",
        "resource_type": "link",
        "url": "https://ncert.nic.in/textbook.php",
        "tags": ["ncert", "textbook", "theory"],
    },
    {
        "title": "Accounting equation cheat sheet",
        "description": "Assets = Liabilities + Capital, with the effect of every common transaction.",
        "resource_type": "note",
        "content": (
            "Assets = Liabilities + Capital\n\n"
            "Increase an asset → increase capital/liability or decrease another asset.\n"
            "Purchase on credit → increase stock/asset and increase creditor (liability).\n"
            "Cash sales → increase cash, decrease stock, increase capital by profit.\n"
            "Drawings → decrease cash and decrease capital.\n"
            "Expense paid → decrease cash and decrease capital."
        ),
        "tags": ["equation", "foundations"],
    },
    {
        "title": "Depreciation formula sheet",
        "description": "Straight-line, written-down value and the two common exam variants.",
        "resource_type": "note",
        "content": (
            "Straight line: (Cost − Scrap) / Useful life, charged on original cost.\n"
            "Written down value: Cost × rate%, charged on the opening book value each year.\n"
            "If an asset is purchased during the year, pro-rate the first charge by months used.\n"
            "Disposal: book value on the date of sale = cost − accumulated depreciation."
        ),
        "tags": ["depreciation", "formulas"],
    },
    {
        "title": "Bank reconciliation statement template",
        "description": "A start-from-pass-book layout with the usual timing differences.",
        "resource_type": "note",
        "content": (
            "Balance as per pass book\n"
            "+ Cheques issued but not yet presented\n"
            "+ Interest credited by bank\n"
            "− Cheques deposited but not yet cleared\n"
            "− Bank charges, direct debits, standing instructions\n"
            "± Errors committed by the business or the bank\n"
            "= Balance as per cash book"
        ),
        "tags": ["bank reconciliation", "template"],
    },
    {
        "title": "Practice dataset: 40 journal transactions",
        "description": "A clean transaction list to post into the journal and ledger.",
        "resource_type": "dataset",
        "content": (
            "1 Jan: Started business with cash 5,00,000.\n"
            "2 Jan: Opened a bank account with 3,00,000.\n"
            "3 Jan: Purchased furniture for cash 40,000.\n"
            "4 Jan: Purchased goods on credit from Mehta Traders 80,000.\n"
            "6 Jan: Sold goods for cash 25,000.\n"
            "8 Jan: Sold goods on credit to Riya 35,000.\n"
            "10 Jan: Paid rent 12,000 by cheque.\n"
            "12 Jan: Received 20,000 from Riya in full settlement, discount allowed 500.\n"
            "15 Jan: Returned goods worth 4,000 to Mehta Traders.\n"
            "20 Jan: Paid salaries 18,000."
        ),
        "tags": ["journal", "practice", "ledger"],
    },
    {
        "title": "How to read a trial balance",
        "description": "Debit balances, credit balances and the errors a trial balance cannot catch.",
        "resource_type": "video",
        "url": "https://www.youtube.com/results?search_query=trial+balance+class+11+accountancy",
        "tags": ["trial balance", "revision"],
    },
    {
        "title": "Final accounts project rubric",
        "description": "Marking scheme for the sole-proprietorship project file.",
        "resource_type": "pdf",
        "url": "https://ncert.nic.in/textbook/pdf/keac1ps.pdf",
        "tags": ["project", "rubric", "final accounts"],
    },
    {
        "title": "Board exam blueprint and marks split",
        "description": "How the theory paper is structured and where the time goes.",
        "resource_type": "note",
        "content": (
            "Theory paper: 80 marks, 3 hours.\n"
            "Section A: 20 objective questions × 1 mark.\n"
            "Section B: 4 short answers × 3 marks.\n"
            "Section C: 4 medium answers × 4 marks.\n"
            "Section D: 2 practical problems × 6 marks.\n"
            "Section E: 2 long practical problems × 8 marks.\n"
            "Internal assessment: 20 marks (project 12, viva 4, practical file 4)."
        ),
        "tags": ["exam", "blueprint", "board"],
    },
]

ASSIGNMENTS = [
    {
        "title": "Journal entries: 20 transactions",
        "instructions": (
            "Record the twenty transactions from the practice dataset in the journal. "
            "Show the narration for every entry and total both sides. Submit a written "
            "answer naming each account debited and credited, with amounts."
        ),
        "due_in_days": 3,
        "max_points": 20,
    },
    {
        "title": "Post the journal to the ledger",
        "instructions": (
            "Post your journal from the previous hand-in into the ledger. Balance every "
            "account and prepare a trial balance. Explain any account that does not balance "
            "in two sentences."
        ),
        "due_in_days": 7,
        "max_points": 20,
    },
    {
        "title": "Bank reconciliation statement",
        "instructions": (
            "From the cash book and pass book extracts in Module 5, prepare a bank "
            "reconciliation statement as on 31 March. Identify each timing difference and "
            "state why it disappears next month."
        ),
        "due_in_days": 12,
        "max_points": 15,
    },
    {
        "title": "Depreciation schedule",
        "instructions": (
            "A machine costing ₹8,00,000 is depreciated at 15% per annum. Prepare the "
            "depreciation schedule for four years under straight-line and written-down "
            "value methods, then compare the two closing book values."
        ),
        "due_in_days": 18,
        "max_points": 15,
    },
    {
        "title": "Final accounts of a sole proprietor",
        "instructions": (
            "Prepare the trading account, profit and loss account and balance sheet from "
            "the adjusted trial balance provided. Include closing stock, outstanding "
            "salaries and prepaid insurance adjustments."
        ),
        "due_in_days": 24,
        "max_points": 30,
    },
    {
        "title": "Computerised accounting reflection",
        "instructions": (
            "In 300 words, compare recording transactions in a spreadsheet with accounting "
            "software. Cover audit trail, data validation and one risk of computerised books."
        ),
        "due_in_days": 30,
        "max_points": 10,
    },
]

MOCK_EXAMS = [
    {
        "title": "Half-Yearly Mock Examination",
        "description": "Covers Modules 1–6: foundations, journal, ledger, subsidiary books, reconciliation and trial balance.",
        "time_limit_minutes": 90,
        "max_attempts": 2,
        "passing_score": 33,
        "question_target": 30,
        "display_order": 100,
        "blueprint": {
            "sections": [
                {"name": "Section A · Objective", "marks": 30, "questions": 30},
                {"name": "Section B · Practical", "marks": 20, "questions": 0},
            ],
            "syllabus": ["Modules 1–6"],
        },
    },
    {
        "title": "Annual Mock Examination",
        "description": "Full-syllabus paper modelled on the CBSE theory blueprint.",
        "time_limit_minutes": 180,
        "max_attempts": 2,
        "passing_score": 33,
        "question_target": 48,
        "display_order": 101,
        "blueprint": {
            "sections": [
                {"name": "Section A · Objective", "marks": 20, "questions": 20},
                {"name": "Section B · Short answer", "marks": 12, "questions": 4},
                {"name": "Section C · Medium answer", "marks": 16, "questions": 4},
                {"name": "Section D · Practical", "marks": 32, "questions": 4},
            ],
            "syllabus": ["Modules 1–12"],
        },
    },
    {
        "title": "Pre-Board Mock Examination",
        "description": "Timed pre-board paper focused on depreciation, provisions, final accounts and adjustments.",
        "time_limit_minutes": 120,
        "max_attempts": 3,
        "passing_score": 40,
        "question_target": 36,
        "display_order": 102,
        "blueprint": {
            "sections": [
                {"name": "Section A · Objective", "marks": 25, "questions": 25},
                {"name": "Section B · Practical", "marks": 25, "questions": 0},
            ],
            "syllabus": ["Modules 7–10"],
        },
    },
]

MOCK_EXAM_INSTRUCTIONS = (
    "This is a timed mock examination. All questions are auto-graded objective items; "
    "the practical marks in the blueprint are practised separately in the exercise workspace. "
    "Your attempt starts the clock immediately and the paper is submitted automatically when "
    "time runs out. Review the explanations after submitting, then revisit weak modules in the "
    "mistake notebook."
)


async def _seed_accountancy_classroom(db) -> dict[str, int]:
    created = {"feed": 0, "calendar": 0, "resources": 0, "assignments": 0, "mock_exams": 0, "threads": 0}

    course = (
        await db.execute(select(Course).where(Course.slug == ACCOUNTANCY_SLUG))
    ).scalar_one_or_none()
    if course is None:
        raise SystemExit(
            f"Course {ACCOUNTANCY_SLUG} is missing. Run: python -m app.seed_curriculum --course accountancy"
        )

    teacher = (
        await db.execute(select(User).where(User.email == "admin@dsir.dev"))
    ).scalar_one_or_none()
    if teacher is None:
        teacher = (
            await db.execute(
                select(User)
                .where(User.role.in_([UserRole.TEACHER, UserRole.ADMIN, UserRole.SUPERADMIN]))
                .order_by(User.created_at)
            )
        ).scalars().first()
    if teacher is None:
        teacher = (await db.execute(select(User).order_by(User.created_at))).scalars().first()
    if teacher is None:
        raise SystemExit("No user exists to author classroom content; run app.seed first.")

    existing_posts = set(
        (
            await db.execute(
                select(FeedPost.title).where(FeedPost.course_id == course.id)
            )
        ).scalars().all()
    )
    for post in FEED_POSTS:
        if post["title"] in existing_posts:
            continue
        db.add(
            FeedPost(
                course_id=course.id,
                author_id=teacher.id,
                title=post["title"],
                body=post["body"],
                scope="course",
                is_pinned=post.get("is_pinned", False),
            )
        )
        created["feed"] += 1

    existing_events = set(
        (
            await db.execute(
                select(CalendarEvent.title).where(CalendarEvent.course_id == course.id)
            )
        ).scalars().all()
    )
    for title, event_type, offset, hour, minutes, location in CALENDAR:
        if title in existing_events:
            continue
        starts = _day(offset, hour)
        db.add(
            CalendarEvent(
                course_id=course.id,
                created_by=teacher.id,
                title=title,
                description=None,
                event_type=event_type,
                starts_at=starts,
                ends_at=starts + timedelta(minutes=minutes) if minutes else starts,
                location=location,
            )
        )
        created["calendar"] += 1

    existing_resources = set(
        (
            await db.execute(
                select(LibraryResource.title).where(LibraryResource.course_id == course.id)
            )
        ).scalars().all()
    )
    for resource in RESOURCES:
        if resource["title"] in existing_resources:
            continue
        db.add(
            LibraryResource(
                course_id=course.id,
                created_by=teacher.id,
                title=resource["title"],
                description=resource.get("description"),
                resource_type=resource["resource_type"],
                url=resource.get("url"),
                content=resource.get("content"),
                tags=resource.get("tags"),
            )
        )
        created["resources"] += 1

    existing_assignments = set(
        (
            await db.execute(
                select(Assignment.title).where(Assignment.course_id == course.id)
            )
        ).scalars().all()
    )
    for assignment in ASSIGNMENTS:
        if assignment["title"] in existing_assignments:
            continue
        db.add(
            Assignment(
                course_id=course.id,
                created_by=teacher.id,
                title=assignment["title"],
                instructions=assignment["instructions"],
                due_at=_day(assignment["due_in_days"], 23),
                max_points=assignment["max_points"],
                allow_late=True,
            )
        )
        created["assignments"] += 1

    # ── Mock papers: copies of the authored question bank ──────
    bank = (
        await db.execute(
            select(Question, Quiz)
            .join(Quiz, Quiz.id == Question.quiz_id)
            .where(Quiz.course_id == course.id, Quiz.kind == "quiz")
            .order_by(Quiz.display_order, Question.display_order, Question.id)
        )
    ).all()
    existing_papers = {
        quiz.title: quiz
        for quiz in (
            await db.execute(
                select(Quiz).where(Quiz.course_id == course.id, Quiz.kind == "mock_exam")
            )
        ).scalars().all()
    }
    for paper in MOCK_EXAMS:
        if paper["title"] in existing_papers:
            continue
        quiz = Quiz(
            course_id=course.id,
            title=paper["title"],
            description=paper["description"],
            passing_score=paper["passing_score"],
            time_limit_minutes=paper["time_limit_minutes"],
            max_attempts=paper["max_attempts"],
            question_count=0,
            display_order=paper["display_order"],
            kind="mock_exam",
            instructions=MOCK_EXAM_INSTRUCTIONS,
            blueprint=paper["blueprint"],
        )
        db.add(quiz)
        await db.flush()

        selected = bank[: paper["question_target"]]
        for order, (question, _source_quiz) in enumerate(selected):
            copy = Question(
                quiz_id=quiz.id,
                question_type=question.question_type,
                content=question.content,
                explanation=question.explanation,
                points=question.points,
                display_order=order,
            )
            db.add(copy)
            await db.flush()
            options = (
                await db.execute(
                    select(QuestionOption)
                    .where(QuestionOption.question_id == question.id)
                    .order_by(QuestionOption.display_order)
                )
            ).scalars().all()
            for option in options:
                db.add(
                    QuestionOption(
                        question_id=copy.id,
                        content=option.content,
                        is_correct=option.is_correct,
                        display_order=option.display_order,
                    )
                )
        quiz.question_count = len(selected)
        created["mock_exams"] += 1

    # ── A welcome conversation between the teacher and demo learner ──
    demo = (
        await db.execute(select(User).where(User.email == "demo@dsir.dev"))
    ).scalar_one_or_none()
    if demo is not None and demo.id != teacher.id:
        thread = (
            await db.execute(
                select(MessageThread).where(MessageThread.title == "Welcome to Class 11 Accountancy")
            )
        ).scalar_one_or_none()
        if thread is None:
            thread = MessageThread(
                title="Welcome to Class 11 Accountancy",
                course_id=course.id,
                is_group=False,
                created_by=teacher.id,
                last_message_at=_now(),
            )
            db.add(thread)
            await db.flush()
            db.add_all(
                [
                    ThreadParticipant(thread_id=thread.id, user_id=teacher.id),
                    ThreadParticipant(thread_id=thread.id, user_id=demo.id),
                ]
            )
            db.add_all(
                [
                    Message(
                        thread_id=thread.id,
                        sender_id=teacher.id,
                        body=(
                            "Welcome to Class 11 Accountancy. The full course, the mock papers "
                            "and the project are open. Start with the accounting equation, then "
                            "post your journal practice in the assignments tab."
                        ),
                    ),
                    Message(
                        thread_id=thread.id,
                        sender_id=demo.id,
                        body="Thank you. I have started Module 1 and will attempt the first hand-in this week.",
                    ),
                ]
            )
            created["threads"] += 1

    return created


async def seed_classroom() -> None:
    async with async_session_factory() as db:
        created = await _seed_accountancy_classroom(db)
        await db.commit()
        print("Classroom seeded:")
        print(f"  announcements: {created['feed']} created")
        print(f"  calendar:      {created['calendar']} created")
        print(f"  assignments:   {created['assignments']} created")
        print(f"  resources:     {created['resources']} created")
        print(f"  mock papers:   {created['mock_exams']} created")
        print(f"  conversations: {created['threads']} created")


def main() -> None:
    asyncio.run(seed_classroom())


if __name__ == "__main__":
    main()
