"""CBSE Class 11 Accountancy — complete authored course.

Every lesson, worked example, exercise, question and project here is written
for DSir. The sequence follows the CBSE Senior Secondary Accountancy (Code 055)
syllabus and the NCERT *Financial Accounting* textbooks for Class XI; the
prose and practice sets are original.
"""

from . import (
    m01_introduction,
    m02_theory_base,
    m03_recording_journal,
    m04_ledger_books,
    m05_bank_reconciliation,
    m06_trial_balance_errors,
    m07_depreciation,
    m08_provisions_reserves,
    m09_financial_statements,
    m10_adjustments,
    m11_computerised_accounting,
    m12_project_and_exam,
)

ACCOUNTANCY_MODULES = [
    m01_introduction.MODULE,
    m02_theory_base.MODULE,
    m03_recording_journal.MODULE,
    m04_ledger_books.MODULE,
    m05_bank_reconciliation.MODULE,
    m06_trial_balance_errors.MODULE,
    m07_depreciation.MODULE,
    m08_provisions_reserves.MODULE,
    m09_financial_statements.MODULE,
    m10_adjustments.MODULE,
    m11_computerised_accounting.MODULE,
    m12_project_and_exam.MODULE,
]

ACCOUNTANCY_PROJECTS = [
    project
    for module in ACCOUNTANCY_MODULES
    for project in module.get("projects", [])
]

ACCOUNTS_COURSE_META = {
    "slug": "cbse-class-11-accountancy",
    "title": "CBSE Class 11 Accountancy — Full Course",
    "description": (
        "The complete CBSE Class 11 Accountancy (Code 055) syllabus: theory base, "
        "journal, ledger, subsidiary books, bank reconciliation, trial balance and "
        "rectification, depreciation, provisions, and final accounts of a sole "
        "proprietor, with exam-style numerical practice and a project workbook."
    ),
    "long_description": (
        "This course follows the NCERT Financial Accounting textbooks and the CBSE "
        "Senior Secondary Accountancy syllabus unit by unit. You start with why "
        "accounting exists and the concepts that hold it together, then build the "
        "double-entry machine: source documents, the accounting equation, journal, "
        "ledger, subsidiary books, cash book and trial balance. You learn to explain "
        "every difference between a cash book and a pass book, to find and rectify "
        "errors with a suspense account, to compute depreciation under both methods, "
        "and to prepare trading and profit and loss accounts and a balance sheet with "
        "full adjustments. Each module ends with timed MCQ practice and numerical "
        "problems graded instantly, and the course closes with the CBSE project "
        "workbook and exam technique."
    ),
    "difficulty": "beginner",
    "estimated_duration_minutes": 5400,
    "learning_objectives": [
        "Explain the meaning, objectives and users of accounting",
        "Apply GAAP, accounting concepts and standards to real situations",
        "Record transactions using the accounting equation and double entry",
        "Prepare and balance ledger accounts and classify subsidiary books",
        "Prepare cash books and reconcile the bank statement",
        "Locate errors and rectify them through the suspense account",
        "Compute depreciation under SLM and WDV and account for asset disposal",
        "Distinguish provisions from reserves and present both correctly",
        "Prepare trading, profit and loss account and balance sheet with adjustments",
        "Complete the CBSE Class 11 accountancy project and answer exam questions",
    ],
    "prerequisites": [
        "Class 10 mathematics: percentages, ratios and simple arithmetic",
        "No prior accounting knowledge required",
        "A notebook for practising journal entries by hand",
    ],
    "skill_tags": [
        "Accountancy", "Financial Accounting", "Double Entry", "Journal",
        "Ledger", "Bank Reconciliation", "Depreciation", "Final Accounts",
        "CBSE Class 11", "Commerce",
    ],
    "sources": (
        "Original DSir material aligned to the CBSE Senior Secondary Accountancy "
        "(Code 055) syllabus and the NCERT Class XI Financial Accounting textbooks "
        "(https://ncert.nic.in/textbook.php). Syllabus structure cross-checked with "
        "CBSE Academic (https://cbseacademic.nic.in/). Accounting standards and GST "
        "frameworks referenced from ICAI (https://www.icai.org/) and CBIC "
        "(https://cbic-gst.gov.in/). These organisations do not endorse DSir; linked "
        "material remains the property of its authors."
    ),
    "language": "english",
}
