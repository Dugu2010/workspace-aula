"""Module 2 — Theory Base of Accounting (NCERT Chapter 2)."""

MODULE = {
    "slug": "theory-base-of-accounting",
    "title": "Theory Base of Accounting",
    "description": (
        "The assumptions that make accounts comparable: GAAP, the basic concepts, "
        "accounting standards, and the accrual versus cash basis of accounting."
    ),
    "objectives": [
        "Explain GAAP and why shared assumptions matter",
        "Apply the basic accounting concepts to given situations",
        "Describe accounting standards, IFRS and Ind-AS in outline",
        "Distinguish accrual from cash basis and compute profit under both",
    ],
    "estimated_duration_minutes": 180,
    "lessons": [
        {
            "slug": "gaap-and-basic-accounting-concepts",
            "title": "GAAP and the Basic Accounting Concepts",
            "description": (
                "Fourteen assumptions that quietly decide what gets recorded and "
                "when — each with the situation that violates it."
            ),
            "difficulty": "beginner",
            "minutes": 70,
            "tags": ["gaap", "accounting-concepts", "going-concern", "prudence"],
            "objectives": [
                "Define GAAP and list the concepts it contains",
                "Apply entity, going concern, period and cost concepts",
                "Apply dual aspect, matching and revenue recognition",
                "Recognise violations of consistency, materiality and prudence",
            ],
            "content": r'''# GAAP and the Basic Accounting Concepts

**GAAP** (Generally Accepted Accounting Principles) are the rules commonly followed when preparing financial statements. They are not laws; they are conventions that make statements comparable and trustworthy. Their foundation is a short list of concepts.

## 1. Separate entity concept

The business is separate from its owner. Ram's personal house is not a business asset, and Ram's household spending is a drawing, not a business expense.

*Violation:* recording the owner's electricity bill as a business expense.

## 2. Money measurement concept

Only transactions that can be measured in money are recorded. A skilled, loyal workforce is valuable but is not recorded as an asset because no reliable money amount exists.

## 3. Going concern concept

A business is assumed to continue operating for the foreseeable future. This is why machinery is depreciated over years instead of being valued at scrap, and why prepaid expenses are carried forward.

*Violation:* valuing all assets at forced-sale prices in normal accounts.

## 4. Accounting period concept

Life is divided into periods (usually a year) so performance can be measured. The financial year in India runs 1 April to 31 March for most reporting.

## 5. Cost concept (historical cost)

Assets are recorded at the amount paid, not at current market value. A building bought for ₹20,00,000 stays at cost less depreciation, even if its market value is ₹35,00,000.

## 6. Dual aspect concept

Every transaction has two effects, so debits equal credits and:

```text
Assets = Liabilities + Capital
```

Buy furniture for ₹50,000 cash: furniture rises ₹50,000, cash falls ₹50,000. Total assets are unchanged.

## 7. Revenue recognition (realisation) concept

Revenue is recognised when the right to receive it arises — normally when goods are transferred or services performed — not necessarily when cash is received. A sale on credit in March is March's revenue even if paid in April.

## 8. Matching concept

Expenses are matched with the revenue of the period they helped earn. If goods sold in March sat in stock since October, the cost of those goods belongs to March's trading account.

## 9. Accrual concept

Revenue and expenses are recorded when they are earned or incurred, whether or not cash moves. This concept produces outstanding expenses, prepaid expenses, accrued income and income received in advance.

## 10. Consistency concept

The same accounting methods are used period after period. Switching depreciation from SLM to WDV every year would make profits incomparable. A change is allowed only with disclosure and good reason.

## 11. Materiality concept

Only items large enough to influence a decision need separate disclosure. A ₹200 stapler may be expensed although it will last years; a ₹5,00,000 machine may not.

## 12. Prudence (conservatism) concept

Do not anticipate profits, but provide for all known losses. Closing stock is valued at the lower of cost or net realisable value; a doubtful debt is provided for.

Prudence is not an excuse for hidden reserves. Deliberately understating a certain profit is also a distortion.

## 13. Full disclosure concept

Statements must disclose everything material: accounting policies, contingent liabilities, changes in method.

## 14. Objectivity concept

Entries must be supported by verifiable evidence — invoices, receipts, bank statements — not opinion.

## Worked exercise: name the concept

| Situation | Concept involved |
|---|---|
| Owner's household rent paid from the business bank account | Separate entity; treat as drawings |
| A customer who bought goods on credit in March pays in April | Revenue recognition and accrual: March revenue |
| Machinery depreciated over 10 years rather than expensed at once | Going concern and matching |
| Closing stock valued at cost or realisable value, whichever is lower | Prudence |
| A ₹50 pen posted to the purchases account among ₹4,00,000 of stock | Materiality |
| Same inventory valuation method used each year | Consistency |

## Why this matters for exams

CBSE questions frequently ask you to *identify the concept* behind a policy, or to *state the effect* of violating it. Answer in two parts: name the concept, then explain the consequence in one sentence.

Example: "A firm changed its method of depreciation from WDV to SLM without disclosure." Answer: consistency concept violated; profits of the two years are no longer comparable, so the change must be disclosed and its effect quantified.

## Common mistakes

- Confusing going concern with consistency. Going concern is about continuity; consistency is about stable methods.
- Treating prudence as permission to create secret reserves.
- Recording a credit sale only when cash is received — that mixes cash basis with accrual.

## Summary

GAAP rests on the separate entity, money measurement, going concern, accounting period, cost, dual aspect, revenue recognition, matching, accrual, consistency, materiality, prudence, full disclosure and objectivity concepts. Each one resolves a specific ambiguity in recording.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "ICAI — Accounting Standards",
                    "url": "https://www.icai.org/",
                    "resource_type": "reference",
                },
            ],
            "exercises": [],
        },
        {
            "slug": "standards-ifrs-gst-and-bases-of-accounting",
            "title": "Standards, GST and Accrual vs Cash Basis",
            "description": (
                "Where the rules come from, how GST fits into the books, and how the "
                "same facts produce two different profits under two bases."
            ),
            "difficulty": "beginner",
            "minutes": 65,
            "tags": ["accounting-standards", "ifrs", "gst", "accrual", "cash-basis"],
            "objectives": [
                "Explain the purpose of accounting standards and the role of ICAI",
                "Distinguish AS, Ind-AS and IFRS in outline",
                "Describe the basic GST mechanism in accounting",
                "Compute profit on accrual and on cash basis from the same data",
            ],
            "content": r'''# Standards, GST and Accrual vs Cash Basis

## Accounting standards

An **accounting standard** is a written policy document that prescribes how a transaction should be recognised, measured and disclosed. In India, the Institute of Chartered Accountants of India (ICAI) issues Accounting Standards (AS) for smaller entities, while **Ind-AS** (converged with IFRS) applies to larger companies.

Standards exist because two honest accountants could otherwise value the same stock differently. They reduce:

- **diversity** in accounting treatment,
- **manipulation** of reported profit, and
- the cost of comparing companies.

**IFRS** (International Financial Reporting Standards) are issued by the IASB and used in over 140 jurisdictions. Ind-AS is India's converged version, with limited carve-outs.

## GST and the books

Goods and Services Tax is a destination-based indirect tax on the supply of goods and services. From an accountant's point of view:

- Tax charged by a supplier on your purchases is **input GST** — an asset (claim against the government), not a cost.
- Tax charged by you on your sales is **output GST** — a liability.
- **GST payable** = output GST − input GST. If input exceeds output, the balance is a claim, not an expense.

Within a state, CGST and SGST are charged; across states, IGST.

Worked entry: goods bought for ₹40,000 with CGST 6% and SGST 6%:

```text
Purchases A/c            Dr  40,000
Input CGST A/c           Dr   2,400
Input SGST A/c           Dr   2,400
     To Creditor / Bank      44,800
```

The ₹4,800 tax is not an expense. Recording it as one overstates expenses and understates profit — a common exam error.

## Accrual basis vs cash basis

Under the **cash basis**, revenue is recorded when cash is received and expenses when cash is paid. Under the **accrual basis**, revenue is recorded when earned and expenses when incurred. The Companies Act and accounting standards require accrual for published accounts.

The four adjustment types that reconcile the two:

| Adjustment | Effect on accrual profit |
|---|---|
| Outstanding expense (incurred, unpaid) | Add to expense: profit falls |
| Prepaid expense (paid, not incurred) | Remove from expense: profit rises |
| Accrued income (earned, not received) | Add to income: profit rises |
| Income received in advance | Remove from income: profit falls |

## Worked example

For the year ended 31 March:

```text
Cash sales received                     4,00,000
Credit sales made                       1,20,000   (of which ₹80,000 was received)
Expenses paid                           2,60,000
Salary outstanding at year end            15,000
Insurance prepaid at year end              5,000
Interest accrued but not received          4,000
```

**Cash basis profit**

```text
Receipts = 4,00,000 + 80,000        = 4,80,000
Payments                            = 2,60,000
Profit                              = 2,20,000
```

**Accrual basis profit**

```text
Revenue = 4,00,000 + 1,20,000 + 4,000 = 5,24,000
Expenses = 2,60,000 + 15,000 - 5,000  = 2,70,000
Profit                                = 2,54,000
```

The ₹34,000 difference is exactly the net of the adjustments: +40,000 credit sales not yet received, −15,000 outstanding salary, +5,000 prepaid insurance, +4,000 accrued interest. Check: 40,000 − 15,000 + 5,000 + 4,000 = 34,000. This reconciliation is the fastest way to catch a mistake.

## Accounting policies

Policies are the specific methods a business chooses within the standards — inventory valuation, depreciation method, revenue timing. They must be applied consistently and disclosed. A change of policy is applied with disclosure of its effect, not silently.

## Summary

Standards (AS, Ind-AS, IFRS) make treatment comparable. GST is a balance-sheet item, not an expense. Accrual accounting recognises earned revenue and incurred expenses; cash accounting recognises movement of cash, and the four adjustment types explain the difference.
''',
            "resources": [
                {
                    "title": "CBIC — Goods and Services Tax portal",
                    "url": "https://cbic-gst.gov.in/",
                    "resource_type": "reference",
                },
                {
                    "title": "ICAI — Accounting Standards",
                    "url": "https://www.icai.org/",
                    "resource_type": "reference",
                },
            ],
            "exercises": [
                {
                    "title": "Profit on the accrual basis",
                    "description": "Convert cash records into accrual profit using outstanding, prepaid and accrued items.",
                    "instructions": (
                        "Cash sales received ₹4,00,000. Credit sales made ₹1,20,000, of "
                        "which ₹80,000 was received. Expenses paid ₹2,60,000. Salary "
                        "outstanding ₹15,000, insurance prepaid ₹5,000, interest accrued "
                        "₹4,000. Compute the profit on the accrual basis."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Revenue = 4,00,000 + 1,20,000 + 4,000\nExpenses = 2,60,000 + 15,000 - 5,000\nProfit = ?\n",
                    "solution": (
                        "Revenue ₹5,24,000 - Expenses ₹2,70,000 = Profit ₹2,54,000"
                    ),
                    "tests": "",
                    "answer_spec": {
                        "value": 254000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Accrual basis profit",
                        "decimals": 0,
                    },
                    "hints": [
                        "Accrual revenue includes all credit sales, whether or not cash arrived.",
                        "Add outstanding salary to expenses and subtract prepaid insurance.",
                    ],
                    "points": 10,
                    "minutes": 10,
                    "tags": ["accrual", "matching", "profit"],
                },
                {
                    "title": "Profit on the cash basis",
                    "description": "Compute profit from cash movement only and compare it with accrual profit.",
                    "instructions": (
                        "Using the same data: cash sales received ₹4,00,000; credit sales "
                        "collected ₹80,000; expenses paid ₹2,60,000. Compute profit on the "
                        "cash basis. Ignore outstanding, prepaid and accrued items."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "Cash receipts = 4,00,000 + 80,000\nCash payments = 2,60,000\nProfit = ?\n",
                    "solution": "Cash basis profit = ₹4,80,000 - ₹2,60,000 = ₹2,20,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 220000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Cash basis profit",
                        "decimals": 0,
                    },
                    "hints": [
                        "Only money actually received or paid is counted.",
                        "Do not include the ₹40,000 of credit sales still uncollected.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["cash-basis", "profit"],
                },
            ],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 2 Assessment — Theory Base of Accounting",
        "description": "Concepts, standards, GST treatment and both bases of accounting.",
        "passing_score": 70,
        "questions": [
            {
                "content": "Valuing closing stock at cost or net realisable value, whichever is lower, applies the:",
                "options": [
                    ("Prudence concept", True),
                    ("Money measurement concept", False),
                    ("Cost concept", False),
                    ("Full disclosure concept", False),
                ],
                "explanation": "Prudence provides for expected losses without anticipating profits, so stock is written down when its realisable value falls below cost.",
            },
            {
                "content": "A business continues to depreciate machinery because it expects to keep operating. This is the:",
                "options": [
                    ("Going concern concept", True),
                    ("Consistency concept", False),
                    ("Materiality concept", False),
                    ("Realisation concept", False),
                ],
                "explanation": "The going concern assumption justifies spreading an asset's cost over its useful life.",
            },
            {
                "content": "GST charged by a supplier on goods purchased is:",
                "options": [
                    ("Input GST, an asset until set off", True),
                    ("An expense in the profit and loss account", False),
                    ("Output GST, a liability", False),
                    ("A trade discount", False),
                ],
                "explanation": "Input GST is a claim against the government and is set off against output GST; it is not a cost of the goods.",
            },
            {
                "content": "An expense incurred but not yet paid is recorded under accrual accounting because of the:",
                "options": [
                    ("Accrual concept", True),
                    ("Cost concept", False),
                    ("Entity concept", False),
                    ("Dual aspect concept", False),
                ],
                "explanation": "Accrual accounting records expenses when incurred, so an outstanding expense is provided even though cash has not moved.",
            },
            {
                "content": "Changing the method of inventory valuation every year mainly violates:",
                "options": [
                    ("Consistency", True),
                    ("Materiality", False),
                    ("Objectivity", False),
                    ("Going concern", False),
                ],
                "explanation": "Consistency requires stable methods so that results of different periods remain comparable.",
            },
            {
                "content": "Cash sales ₹3,00,000; credit sales ₹1,00,000 of which ₹60,000 collected; expenses paid ₹2,00,000; outstanding rent ₹10,000. Accrual profit is:",
                "options": [
                    ("₹1,90,000", True),
                    ("₹2,00,000", False),
                    ("₹1,60,000", False),
                    ("₹1,50,000", False),
                ],
                "explanation": "Revenue ₹4,00,000 less expenses ₹2,10,000 = ₹1,90,000. Credit sales count when earned and outstanding rent when incurred.",
            },
        ],
    },
    "projects": [],
}
