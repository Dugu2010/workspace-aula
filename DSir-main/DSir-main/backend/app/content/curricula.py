"""Registry of every authored DSir curriculum.

Each entry describes one course that the seeder can upsert idempotently. Adding
a subject only requires a content package plus one entry here; the seeder
itself knows nothing about individual subjects.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from app.content import COURSE_META
from app.content.accounts import ACCOUNTS_COURSE_META, ACCOUNTANCY_MODULES
from app.content.modules import MODULES

# Modules created by the first placeholder Python seed. They are soft-archived
# (never deleted) so a migration does not destroy rows or foreign-key history.
PYTHON_LEGACY_MODULE_SLUGS = frozenset(
    {
        "python-basics",
        "strings",
        "lists-tuples",
        "dicts-sets",
        "control-flow",
        "functions",
        "file-io",
        "oop-basics",
        "oop-advanced",
        "advanced-python",
        "projects",
    }
)


@dataclass(frozen=True)
class Curriculum:
    key: str
    course_slug: str
    meta: dict
    modules: list
    language: str
    # Stored in Course.language (display metadata), not the exercise language.
    course_language: str = "english"
    # Only the Python course needs these legacy-repair hooks.
    legacy_course_slug: str | None = None
    legacy_module_slug: str | None = None
    archive_module_slugs: frozenset[str] = field(default_factory=frozenset)


CURRICULA: dict[str, Curriculum] = {
    "python": Curriculum(
        key="python",
        course_slug="python-programming",
        meta=COURSE_META,
        modules=MODULES,
        language="python",
        course_language="python",
        legacy_course_slug="python",
        legacy_module_slug="python-foundations",
        archive_module_slugs=PYTHON_LEGACY_MODULE_SLUGS,
    ),
    "accountancy": Curriculum(
        key="accountancy",
        course_slug="cbse-class-11-accountancy",
        meta=ACCOUNTS_COURSE_META,
        modules=ACCOUNTANCY_MODULES,
        language="accounting",
    ),
}
