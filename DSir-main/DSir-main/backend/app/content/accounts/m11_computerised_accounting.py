"""Module 11 — Computerised Accounting System (NCERT Chapter 10)."""

MODULE = {
    "slug": "computerised-accounting-system",
    "title": "Computerised Accounting System",
    "description": (
        "How accounting software stores transactions, what an accounting information "
        "system is made of, and the controls that keep computerised books trustworthy."
    ),
    "objectives": [
        "Explain the components of an accounting information system",
        "Compare manual and computerised accounting",
        "Describe coding, data security and the audit trail",
        "Use basic spreadsheet formulas for accounting tasks",
    ],
    "estimated_duration_minutes": 150,
    "lessons": [
        {
            "slug": "accounting-information-system-and-computerised-books",
            "title": "Accounting Information System and Computerised Books",
            "description": (
                "Components, advantages, limitations and the manual-versus-computerised "
                "comparison that exams ask for in a table."
            ),
            "difficulty": "beginner",
            "minutes": 70,
            "tags": ["computerised-accounting", "ais", "software", "comparison"],
            "objectives": [
                "List the components of an accounting information system",
                "State advantages and limitations of computerised accounting",
                "Compare manual and computerised systems on six bases",
            ],
            "content": r'''# Accounting Information System and Computerised Books

An **accounting information system (AIS)** is the combination of people, procedures, data, software and hardware that records, processes and reports accounting information.

## Components

1. **People** — accountants, data-entry operators, managers, auditors.
2. **Procedures** — the rules for recording, authorising and reporting.
3. **Data** — transactions, master files (ledger accounts), reference data.
4. **Software** — the accounting package or ERP module.
5. **Hardware** — computers, servers, scanners, printers, networks.
6. **Controls** — passwords, authorisation, backups, audit trails.

Software alone is not a system. A business with excellent software but no authorisation procedure and no backups has a weak AIS.

## How computerised accounting works

Transactions are entered once into a voucher form. The software then:

- validates the entry (debit must equal credit, account codes must exist),
- updates the ledger and subsidiary records immediately,
- recalculates trial balance, final accounts and GST summaries on demand,
- stores an **audit trail** of who entered or changed what.

Data is held in files: the **ledger master** (accounts and balances), the **transaction file** (vouchers), and **reference files** (GST rates, customer master, price lists).

## Advantages

- **Speed and volume:** thousands of entries without manual addition.
- **Accuracy:** built-in validation removes posting and totalling errors.
- **Instant reporting:** trial balance, ledgers and final accounts at any time.
- **Storage:** a whole year in a small database; easy retrieval.
- **Scalability and integration:** links with billing, inventory and GST filing.
- **Audit trail and control:** user-wise logs and restricted access.

## Limitations

- **Cost of setup**, training and maintenance.
- **Dependence on machines** — power, hardware and software failures.
- **Risk of systematic error:** one wrong GST rate applied to all invoices repeats the error everywhere.
- **Data security risk:** theft, malware, unauthorised access.
- **Rigidity:** a poorly chosen package may not fit the business.
- **Loss of the "feel" for figures** that manual posting can give a learner.

## Manual versus computerised

| Basis | Manual | Computerised |
|---|---|---|
| Recording | Handwritten books | Electronic vouchers |
| Speed | Slower, volume-limited | Fast, high volume |
| Accuracy | Human error in posting and totals | Validation checks |
| Reporting | Periodic, laborious | On demand |
| Storage | Registers, physical space | Database, minimal space |
| Security | Physical custody | Passwords, access rights, encryption |
| Audit trail | Manual initials and vouchers | Automatic logs |
| Cost | Low setup, high labour | High setup, lower running labour |

## Coding

Accounts are identified by **codes** so the software can classify them. Common schemes:

- **Sequential codes** — 001, 002, 003.
- **Block codes** — 1000–1999 assets, 2000–2999 liabilities, 4000–4999 income, 5000–5999 expenses.
- **Mnemonic codes** — CASH, BANK, SAL.

A good coding scheme is unique, stable, hierarchical and easy to remember.

## Summary

An AIS combines people, procedures, data, software, hardware and controls. Computerised accounting is fast, accurate and report-rich but depends on correct setup, security and training. Coding gives each account a stable identifier.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part II",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
            ],
            "exercises": [],
        },
        {
            "slug": "spreadsheet-formulas-security-and-audit-trail",
            "title": "Spreadsheet Formulas, Security and the Audit Trail",
            "description": (
                "Practical spreadsheet work for accounts — sums, percentages and "
                "reconciliation — plus the controls that make electronic books auditable."
            ),
            "difficulty": "intermediate",
            "minutes": 70,
            "tags": ["spreadsheet", "excel", "data-security", "audit-trail", "gst-filing"],
            "objectives": [
                "Use SUM, percentage and difference formulas in an accounting sheet",
                "Explain data security measures for accounting records",
                "Describe the audit trail and its importance",
            ],
            "content": r'''# Spreadsheet Formulas, Security and the Audit Trail

Spreadsheets are the most common accounting tool outside dedicated software. You do not need to memorise every function; you need to know how a formula refers to cells and what each result means.

## Cell references and basic formulas

```text
A1: 12500     B1: Sales
A2: 8000      B2: Purchases
A3: 15000     B3: Wages
A4: 4500      B4: Rent
A5: =SUM(A1:A4)     → 40000
A6: =AVERAGE(A1:A4) → 10000
A7: =A5*0.18        → 7200 (18% on the total)
A8: =A1-A2          → 4500 (difference)
```

A formula begins with `=`. `A1:A4` is a range. Changing a cell recalculates every dependent formula, which is why spreadsheets are excellent for "what-if" analysis.

## Useful accounting formulas

| Task | Formula idea |
|---|---|
| Total of a column | `=SUM(B2:B50)` |
| Gross profit | `=NetSales-COGS` |
| Gross profit ratio | `=GrossProfit/NetSales*100` |
| Depreciation (SLM) | `=(Cost-Scrap)/Life` |
| Provision for doubtful debts | `=Debtors*Rate` |
| GST on an invoice | `=TaxableValue*Rate` |
| Reconciliation difference | `=CashBookBalance-PassBookBalance` |

## A caution that earns marks

A spreadsheet computes whatever you type. If a percentage is applied to the wrong range, every result downstream is wrong and looks authoritative. Always keep an **input area**, a **calculation area** and a **report area** separate, and check one figure by hand.

## Data security

Controls for computerised accounting:

- **Authentication:** unique user IDs and strong passwords, changed regularly.
- **Authorisation:** access rights by role; a data-entry clerk cannot change GST rates.
- **Segregation of duties:** the person entering vouchers is not the person reconciling the bank.
- **Backups:** daily, stored off-site; a backup never tested is not a backup.
- **Encryption** of data at rest and in transit.
- **Physical security** of servers and devices.
- **Anti-malware and patching.**
- **Disaster recovery plan.**

## Audit trail

An audit trail is the chronological record of every entry, edit and deletion, with user, time and value. It answers the auditor's question: *who changed this, when, and from what?*

Modern accounting software is required to preserve an audit trail; editing an already-posted voucher is restricted or logged. Without it, computerised books are easier to manipulate than manual books, because a change leaves no crossing-out.

## GST and e-filing

Computerised systems generate GSTR-1 (outward supplies) and GSTR-3B (summary and payment) data from the same vouchers. If invoices are coded consistently, filing becomes a report rather than a re-entry exercise. Mismatches between books and returns are a common audit issue.

## Summary

Spreadsheets use cell references and formulas to compute balances, ratios and adjustments. Security rests on authentication, authorisation, segregation of duties, backups and encryption. The audit trail makes electronic records verifiable, and consistent coding turns GST filing into a report.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part II",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "CBIC — GST return filing",
                    "url": "https://cbic-gst.gov.in/",
                    "resource_type": "reference",
                },
            ],
            "exercises": [
                {
                    "title": "Spreadsheet total of four ledger balances",
                    "description": "Evaluate a SUM formula the way the software would.",
                    "instructions": (
                        "A spreadsheet contains 12500 in A1, 8000 in A2, 15000 in A3 and "
                        "4500 in A4. What does =SUM(A1:A4) return?"
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "A1 12500\nA2 8000\nA3 15000\nA4 4500\n=SUM(A1:A4) = ?\n",
                    "solution": "12,500 + 8,000 + 15,000 + 4,500 = 40,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 40000,
                        "tolerance": 0,
                        "unit": "",
                        "label": "SUM(A1:A4)",
                        "decimals": 0,
                    },
                    "hints": [
                        "A1:A4 includes all four cells.",
                        "Add the four values.",
                    ],
                    "points": 10,
                    "minutes": 5,
                    "tags": ["spreadsheet", "sum"],
                }
            ],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 11 Assessment — Computerised Accounting",
        "description": "AIS components, advantages, coding, security and the audit trail.",
        "passing_score": 70,
        "questions": [
            {
                "content": "Which is NOT a component of an accounting information system?",
                "options": [
                    ("The competitor's price list", True),
                    ("People and procedures", False),
                    ("Software and hardware", False),
                    ("Data and controls", False),
                ],
                "explanation": "An AIS is made of people, procedures, data, software, hardware and controls within the business.",
            },
            {
                "content": "The main advantage of computerised accounting over manual books is:",
                "options": [
                    ("Speed, accuracy through validation, and instant reporting", True),
                    ("It removes the need for an accountant", False),
                    ("It eliminates all errors", False),
                    ("It needs no backups", False),
                ],
                "explanation": "Software validates entries and reports instantly, but wrong inputs still produce wrong outputs.",
            },
            {
                "content": "In a block coding scheme, 4000–4999 usually represents:",
                "options": [
                    ("Income accounts", True),
                    ("Fixed assets", False),
                    ("Current liabilities", False),
                    ("Expenses", False),
                ],
                "explanation": "Block codes reserve ranges by account class; income commonly occupies a block such as 4000–4999.",
            },
            {
                "content": "An audit trail in accounting software records:",
                "options": [
                    ("Who entered or changed each transaction, when, and what changed", True),
                    ("Only the final trial balance", False),
                    ("The password of each user", False),
                    ("Only deleted vouchers", False),
                ],
                "explanation": "The trail provides accountability for every entry and edit, which is essential for audit.",
            },
            {
                "content": "Segregation of duties means:",
                "options": [
                    ("Different people record, authorise and reconcile", True),
                    ("One person does everything to save cost", False),
                    ("Duties are rotated monthly regardless of skill", False),
                    ("Only managers can use the software", False),
                ],
                "explanation": "Separating recording from authorisation and reconciliation reduces the risk of undetected error or fraud.",
            },
            {
                "content": "If =A5*0.18 is entered and A5 contains 40,000, the result is:",
                "options": [
                    ("7,200", True),
                    ("4,000", False),
                    ("47,200", False),
                    ("720", False),
                ],
                "explanation": "40,000 × 0.18 = 7,200, which is 18% GST on the amount.",
            },
        ],
    },
    "projects": [],
}
