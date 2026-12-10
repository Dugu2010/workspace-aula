"""Module 5 — Bank Reconciliation Statement (NCERT Chapter 5)."""

MODULE = {
    "slug": "bank-reconciliation-statement",
    "title": "Bank Reconciliation Statement",
    "description": (
        "Two records of the same bank account rarely agree on the same day. Learn "
        "every cause of the gap and prepare a reconciliation in either direction."
    ),
    "objectives": [
        "Explain why the cash book and pass book balances differ",
        "Prepare a bank reconciliation statement from the cash book",
        "Prepare one from the pass book, including overdraft",
        "Update the cash book before reconciling",
    ],
    "estimated_duration_minutes": 180,
    "lessons": [
        {
            "slug": "causes-of-difference-and-format",
            "title": "Causes of Difference and the BRS Format",
            "description": (
                "Timing differences, bank-initiated entries and errors — and the "
                "addition/subtraction table that avoids memorising paragraphs."
            ),
            "difficulty": "intermediate",
            "minutes": 70,
            "tags": ["brs", "pass-book", "cash-book", "timing-differences"],
            "objectives": [
                "List the causes of difference between cash book and pass book",
                "Decide whether each cause is added or subtracted",
                "Prepare a BRS starting from the cash book balance",
            ],
            "content": r'''# Causes of Difference and the BRS Format

The business records bank transactions in the **cash book (bank column)**. The bank records the same transactions in the **pass book** from its own point of view. On any given day they differ, and the **Bank Reconciliation Statement (BRS)** explains the difference and proves both balances are correct.

## Who records what, when

When you deposit a cheque, you debit your bank column immediately. The bank credits your pass book only when the cheque is collected. When you issue a cheque, you credit your bank column immediately; the bank debits your pass book only when the cheque is presented.

## Causes of difference

1. **Cheques issued but not yet presented for payment.** Cash book already reduced; pass book not yet. Pass book balance is higher.
2. **Cheques deposited but not yet credited by the bank.** Cash book already increased; pass book not yet. Pass book balance is lower.
3. **Bank charges, commission, SMS charges** debited by the bank but not yet recorded by the business. Pass book lower.
4. **Interest allowed by the bank** credited in the pass book only. Pass book higher.
5. **Direct deposit by a customer into the bank** credited in the pass book only. Pass book higher.
6. **Direct payment by the bank** (insurance premium, loan instalment under standing instruction) debited in the pass book only. Pass book lower.
7. **Cheque deposited earlier is dishonoured.** The bank reverses the credit; if the business has not recorded the dishonour, the pass book is lower.
8. **Errors** by the business (wrong amount, wrong side, omitted entry) or by the bank.

Items 1–6 are **timing differences**: they disappear as the cheques clear. Errors do not disappear; they must be corrected.

## The direction table

Starting from the **cash book balance (debit / favourable)**:

| Item | Adjustment to reach pass book balance |
|---|---|
| Cheque issued but not presented | Add |
| Cheque deposited but not credited | Subtract |
| Interest allowed by bank | Add |
| Direct deposit by customer | Add |
| Bank charges, commission | Subtract |
| Direct payment by bank | Subtract |
| Cheque dishonoured, not recorded | Subtract |

Reverse every sign when you start from the pass book and work back to the cash book.

## Worked BRS

Cash book (bank column) shows a debit balance of ₹42,500 on 31 March.

```text
Cheques issued but not presented                 8,000
Cheques deposited but not credited               5,500
Bank charges not recorded in cash book             300
Interest allowed by bank, not recorded             700
Customer deposited directly into bank            2,000
```

```text
Balance as per cash book (Dr)                    42,500
Add: cheques issued but not presented             8,000
Add: interest allowed by bank                       700
Add: direct deposit by customer                   2,000
                                                 53,200
Less: cheques deposited but not credited          5,500
Less: bank charges                                  300
Balance as per pass book (Cr)                    47,400
```

The pass book shows ₹47,400. Both records are right; they are simply at different points in time.

## Presentation marks

CBSE awards marks for the **format**: a heading naming the statement and the date, a clear starting balance with Dr/Cr, + and − items with reasons, and the closing balance labelled as per the pass book. Write "Add" and "Less", not bare numbers.

## Common mistakes

- Adding a cheque deposited but not credited. It is already in the cash book, so the pass book is behind: subtract.
- Treating bank charges as an addition because they are "bank" items. They reduce the pass book balance.
- Reconciling with the cash column instead of the bank column.
- Forgetting to state the date or which balance is being reconciled.

## Summary

The BRS explains a timing gap between the cash book and pass book. Cheques issued but not presented, interest and direct deposits raise the pass book balance; cheques deposited but not credited, charges and direct payments lower it. Errors must be corrected, not reconciled.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
            ],
            "exercises": [
                {
                    "title": "Pass book balance from the cash book",
                    "description": "Apply the addition and subtraction table in a full reconciliation.",
                    "instructions": (
                        "Cash book (bank column) shows a debit balance of ₹42,500. "
                        "Cheques issued but not presented ₹8,000; cheques deposited but "
                        "not credited ₹5,500; bank charges ₹300; interest allowed by the "
                        "bank ₹700; a customer deposited ₹2,000 directly into the bank. "
                        "Compute the balance as per the pass book."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Start 42,500\n+ 8,000 (cheques issued not presented)\n- 5,500 (cheques deposited not credited)\n+ 700 (interest)\n+ 2,000 (direct deposit)\n- 300 (bank charges)\n= ?\n",
                    "solution": "₹47,400 as per the pass book",
                    "tests": "",
                    "answer_spec": {
                        "value": 47400,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Balance as per pass book",
                        "decimals": 0,
                    },
                    "hints": [
                        "Cheques issued but not presented make the pass book balance higher.",
                        "Cheques deposited but not credited make it lower.",
                    ],
                    "points": 15,
                    "minutes": 12,
                    "tags": ["brs", "pass-book"],
                },
                {
                    "title": "Cash book balance from the pass book",
                    "description": "Reverse every direction and reconcile backwards.",
                    "instructions": (
                        "The pass book shows a credit balance of ₹75,000. Cheques issued "
                        "but not presented ₹12,000; cheques deposited but not credited "
                        "₹9,000; bank charges ₹500; interest allowed ₹1,500. Compute the "
                        "balance as per the cash book (bank column)."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "hard",
                    "language": "accounting",
                    "starter": "Start 75,000 (pass book)\n- 12,000 cheques issued not presented\n+ 9,000 cheques deposited not credited\n+ 500 bank charges\n- 1,500 interest\n= ?\n",
                    "solution": "₹71,000 as per the cash book",
                    "tests": "",
                    "answer_spec": {
                        "value": 71000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Balance as per cash book",
                        "decimals": 0,
                    },
                    "hints": [
                        "Starting from the pass book, reverse every sign in the table.",
                        "Cheques issued but not presented must be subtracted now.",
                    ],
                    "points": 15,
                    "minutes": 14,
                    "tags": ["brs", "cash-book"],
                },
                {
                    "title": "Adjusted cash book balance",
                    "description": "Correct the cash book for bank-initiated entries before reconciling.",
                    "instructions": (
                        "Cash book debit balance ₹20,000. Bank charges ₹500; interest "
                        "allowed by bank ₹700; a customer deposited ₹3,000 directly; a "
                        "cheque for ₹2,000 deposited earlier was dishonoured. Compute the "
                        "adjusted cash book balance."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "20,000 - 500 + 700 + 3,000 - 2,000 = ?\n",
                    "solution": "Adjusted cash book balance = ₹21,200",
                    "tests": "",
                    "answer_spec": {
                        "value": 21200,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Adjusted cash book balance",
                        "decimals": 0,
                    },
                    "hints": [
                        "Bank charges and dishonour reduce the balance.",
                        "Interest and direct deposits increase it.",
                    ],
                    "points": 10,
                    "minutes": 10,
                    "tags": ["brs", "adjusted-cash-book"],
                },
            ],
            "quiz": None,
        },
        {
            "slug": "overdraft-and-reconciliation-practice",
            "title": "Overdraft and Reconciliation Practice",
            "description": (
                "When the bank column turns credit, every sign flips. Learn the "
                "overdraft treatment once and use it in both directions."
            ),
            "difficulty": "advanced",
            "minutes": 55,
            "tags": ["overdraft", "brs", "exam-practice"],
            "objectives": [
                "Recognise a bank overdraft in the cash book and pass book",
                "Reconcile starting from an overdraft balance",
                "Explain the effect of each adjustment on an overdraft",
            ],
            "content": r'''# Overdraft and Reconciliation Practice

A **bank overdraft** is a credit balance in the bank column: the business has withdrawn more than it holds. It is a current liability, not an error.

## Signs flip, logic does not

The rule that never changes: an item makes the pass book balance **more favourable to the business** or **less favourable**. A cheque issued but not presented makes the bank's record *higher* — if the account is overdrawn, it makes the overdraft *smaller*.

Cash book overdraft ₹15,000 (credit balance):

```text
Cheques issued but not presented                 4,000
Cheques deposited but not credited               2,500
Bank charges not recorded                          300
Interest allowed by the bank, not recorded        200
```

```text
Overdraft as per cash book                       15,000
Less: cheques issued but not presented           (4,000)   → 11,000
Add: cheques deposited but not credited           2,500    → 13,500
Add: bank charges                                   300    → 13,800
Less: interest allowed                              200    → 13,600
Overdraft as per pass book                       13,600
```

Every adjustment moved the overdraft in the same direction it would have moved a positive balance, because "more favourable" is the invariant.

## A reliable method for any question

1. Write the starting balance and mark it Dr (favourable) or Cr (overdraft).
2. For each item ask: *does the bank's record become higher or lower than the business's record?*
3. Higher = add to the balance, lower = subtract — then convert the result back to Dr/Cr, remembering that an overdraft is a negative balance.
4. Label the answer "as per pass book" or "as per cash book" as asked.

If arithmetic feels unsafe, convert the overdraft to a negative number, run the normal table, and read the sign at the end. Overdraft ₹15,000 becomes −15,000; adding 4,000 gives −11,000, which is an overdraft of ₹11,000. This trick prevents most sign errors.

## Errors in the cash book

If the business recorded ₹5,400 as ₹4,500 (understated receipt by ₹900), the cash book balance is ₹900 too low. Correct the cash book first (add ₹900), then reconcile. Exam questions often ask for the **adjusted cash book balance** and then the BRS; do them in that order.

## What the BRS proves

A BRS does not "correct" the pass book. It demonstrates that the two independent records are consistent once timing is considered. If it cannot be made to agree, the remaining difference is an unexplained error to be investigated — not a plug figure.

## Check yourself

- Which items appear only in the pass book until the business updates its records?
- What happens to an overdraft when a cheque issued but not presented clears?
- Why is a dishonoured cheque subtracted when starting from the cash book?

## Summary

An overdraft is a credit balance in the bank column. Reconciliation logic is unchanged: items that raise the bank's record add, items that lower it subtract, and the answer is converted back to favourable or overdraft. Correct the cash book first, then prepare the BRS.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "CBSE Academic — sample question papers",
                    "url": "https://cbseacademic.nic.in/",
                    "resource_type": "syllabus",
                },
            ],
            "exercises": [],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 5 Assessment — Bank Reconciliation Statement",
        "description": "Causes, direction of adjustments, overdraft and adjusted cash book.",
        "passing_score": 70,
        "questions": [
            {
                "content": "A cheque deposited but not yet credited by the bank means the pass book balance is:",
                "options": [
                    ("Lower than the cash book balance", True),
                    ("Higher than the cash book balance", False),
                    ("Equal to the cash book balance", False),
                    ("Always an overdraft", False),
                ],
                "explanation": "The business has already increased its bank column but the bank has not yet credited the account.",
            },
            {
                "content": "Bank charges debited by the bank but not recorded by the business are:",
                "options": [
                    ("Subtracted when starting from the cash book", True),
                    ("Added when starting from the cash book", False),
                    ("Ignored in the BRS", False),
                    ("Added because they are a bank item", False),
                ],
                "explanation": "Charges reduce the bank's record of the balance, so they are subtracted from the cash book balance.",
            },
            {
                "content": "Starting from a cash book overdraft of ₹15,000, a cheque issued but not presented of ₹4,000:",
                "options": [
                    ("Reduces the overdraft to ₹11,000", True),
                    ("Increases the overdraft to ₹19,000", False),
                    ("Has no effect on the overdraft", False),
                    ("Turns the overdraft into a positive balance", False),
                ],
                "explanation": "The bank has not yet paid the cheque, so its record is more favourable and the overdraft is smaller.",
            },
            {
                "content": "Which item is a timing difference rather than an error?",
                "options": [
                    ("Interest allowed by the bank not yet entered in the cash book", True),
                    ("A receipt of ₹5,400 recorded as ₹4,500", False),
                    ("A payment posted to the wrong account", False),
                    ("A sale completely omitted from the books", False),
                ],
                "explanation": "Interest is recorded by the bank before the business updates its books; it clears when the entry is made.",
            },
            {
                "content": "Cash book balance ₹30,000; cheques issued but not presented ₹6,000; cheques deposited but not credited ₹2,500. Pass book balance is:",
                "options": [
                    ("₹33,500", True),
                    ("₹26,500", False),
                    ("₹21,500", False),
                    ("₹38,500", False),
                ],
                "explanation": "30,000 + 6,000 - 2,500 = ₹33,500.",
            },
            {
                "content": "A bank overdraft in the cash book is shown as:",
                "options": [
                    ("A credit balance in the bank column", True),
                    ("A debit balance in the cash column", False),
                    ("An expense in the profit and loss account", False),
                    ("A contra entry", False),
                ],
                "explanation": "An overdraft is a liability of the business, hence a credit balance in the bank column, brought down on the credit side.",
            },
        ],
    },
    "projects": [
        {
            "title": "Project — Cash Book and Bank Reconciliation Workbook",
            "description": (
                "Reconstruct one month of a business's bank activity from its cash book "
                "and bank statement, then prove the two records agree with a bank "
                "reconciliation statement."
            ),
            "requirements": (
                "1. Obtain a month's bank statement (redact account numbers) and the "
                "corresponding cash book extract.\n"
                "2. Prepare a double-column cash book with at least 15 entries, marking "
                "contra entries.\n"
                "3. Identify every item causing a difference between the cash book and "
                "pass book and classify it as timing difference or error.\n"
                "4. Prepare an adjusted cash book and then a BRS, showing additions and "
                "deductions with reasons.\n"
                "5. List any differences you could not explain and state what evidence "
                "would resolve them."
            ),
            "difficulty": "medium",
            "is_capstone": False,
            "estimated_duration_hours": 8,
            "skill_tags": ["cash-book", "brs", "bank", "project"],
            "starter_files": {
                "README.md": (
                    "Use this workbook for Project 2. Work through the cash book first, "
                    "then the adjusted cash book, then the BRS."
                ),
            },
            "rubric": [
                {"criterion": "Cash book prepared and correctly balanced", "points": 25},
                {"criterion": "All differences identified and classified", "points": 25},
                {"criterion": "Adjusted cash book", "points": 20},
                {"criterion": "BRS with reasons and correct direction", "points": 25},
                {"criterion": "Presentation and unresolved items discussed", "points": 5},
            ],
        }
    ],
}
