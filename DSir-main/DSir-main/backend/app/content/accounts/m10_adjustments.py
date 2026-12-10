"""Module 10 — Financial Statements of Sole Proprietorship II: adjustments."""

MODULE = {
    "slug": "adjustments-in-financial-statements",
    "title": "Financial Statements — II: Adjustments",
    "description": (
        "The eleven adjustments that separate a good final-accounts answer from a "
        "mediocre one, each with its double effect and its balance-sheet treatment."
    ),
    "objectives": [
        "Explain why adjustments are needed at the year end",
        "Treat closing stock, outstanding and prepaid items, and accrued income",
        "Account for depreciation, bad debts and provisions in final accounts",
        "Handle drawings of goods, free samples and interest on capital",
        "Present every adjustment in both the profit and loss account and the balance sheet",
    ],
    "estimated_duration_minutes": 270,
    "lessons": [
        {
            "slug": "timing-adjustments",
            "title": "Timing Adjustments: Stock, Outstanding, Prepaid and Accrued",
            "description": (
                "Four adjustments that move amounts between years, with the rule "
                "that every adjustment has two effects."
            ),
            "difficulty": "advanced",
            "minutes": 85,
            "tags": ["adjustments", "outstanding", "prepaid", "accrued", "closing-stock"],
            "objectives": [
                "Record closing stock in both statements",
                "Adjust for outstanding and prepaid expenses",
                "Adjust for accrued income and income received in advance",
                "State the double effect of each adjustment",
            ],
            "content": r'''# Timing Adjustments: Stock, Outstanding, Prepaid and Accrued

Final accounts are prepared on the **accrual basis**, so every adjustment makes the period's income and expense complete. The golden rule: **each adjustment has two effects** — one in the trading or profit and loss account, one in the balance sheet. Marks are awarded for both.

## Adjustments given outside the trial balance

Amounts in the trial balance are already recorded. Adjustments given *below* the trial balance are new information that changes at least two figures.

| Adjustment | Effect 1: income statement | Effect 2: balance sheet |
|---|---|---|
| Closing stock | Credit trading account | Current asset |
| Outstanding expense | Add to that expense | Current liability |
| Prepaid expense | Deduct from that expense | Current asset |
| Accrued income | Add to that income | Current asset |
| Income received in advance | Deduct from that income | Current liability |
| Depreciation | Debit P&L | Deduct from the asset |
| Bad debts | Debit P&L | Deduct from debtors |
| Provision for doubtful debts | Debit P&L (increase only) | Deduct from debtors |
| Goods withdrawn by proprietor | Deduct from purchases | Deduct from capital (drawings) |
| Goods given as free samples | Deduct from purchases; debit advertisement | — |
| Interest on capital | Debit P&L | Add to capital |

## Closing stock

Closing stock ₹1,60,000, discovered by count, not in the trial balance.

```text
Credit side of trading account                    1,60,000
Current assets in balance sheet                   1,60,000
```

If closing stock already appears in the trial balance, it is an opening figure misposted; use it only in the trading account, not the balance sheet.

## Outstanding expenses

Salaries paid ₹60,000; salary outstanding ₹5,000.

```text
Profit and loss: Salaries 65,000
Balance sheet: Current liabilities — Outstanding salaries 5,000
```

The expense belongs to this year even though cash leaves next year.

## Prepaid expenses

Rent paid ₹24,000, of which ₹4,000 relates to next year.

```text
Profit and loss: Rent 20,000
Balance sheet: Current assets — Prepaid rent 4,000
```

## Accrued income

Commission earned but not received ₹5,000.

```text
Profit and loss: credit side — Commission received 5,000 (added)
Balance sheet: Current assets — Accrued commission 5,000
```

## Income received in advance

Rent received ₹30,000, of which ₹6,000 is for next year.

```text
Profit and loss: Rent received 24,000
Balance sheet: Current liabilities — Rent received in advance 6,000
```

## Worked net profit

Gross profit ₹3,00,000. Salaries ₹60,000 plus ₹5,000 outstanding; rent ₹24,000 with ₹4,000 prepaid; depreciation ₹18,000; bad debts ₹6,000; new provision for doubtful debts ₹8,000 (existing ₹5,000).

```text
Gross profit                                3,00,000
Salaries (60,000 + 5,000)                   (65,000)
Rent (24,000 - 4,000)                       (20,000)
Depreciation                                (18,000)
Bad debts                                    (6,000)
Increase in provision (8,000 - 5,000)        (3,000)
Net profit                                  1,88,000
```

The increase in provision is the charge, not the whole ₹8,000, because the old balance already sits in the books.

## Check yourself

- Does each adjustment appear twice?
- Is an outstanding expense a liability or a reduction of an asset?
- Why is only the *increase* in the provision charged to P&L?

## Summary

Adjustments complete the accrual picture. Closing stock, prepaid expenses and accrued income are assets; outstanding expenses and income received in advance are liabilities; each also changes the income statement. Always show both effects.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part II",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
            ],
            "exercises": [
                {
                    "title": "Net profit after four adjustments",
                    "description": "Apply outstanding, prepaid, depreciation and provision adjustments together.",
                    "instructions": (
                        "Gross profit ₹3,00,000. Salaries ₹60,000 plus ₹5,000 outstanding; "
                        "rent ₹24,000 of which ₹4,000 is prepaid; depreciation ₹18,000; bad "
                        "debts ₹6,000; new provision for doubtful debts ₹8,000 against an "
                        "existing provision of ₹5,000. Compute net profit."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "hard",
                    "language": "accounting",
                    "starter": "Salaries 65,000\nRent 20,000\nDepreciation 18,000\nBad debts 6,000\nProvision charge 3,000\nNet profit = ?\n",
                    "solution": "3,00,000 - 65,000 - 20,000 - 18,000 - 6,000 - 3,000 = ₹1,88,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 188000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Net profit",
                        "decimals": 0,
                    },
                    "hints": [
                        "Add outstanding salary, subtract prepaid rent.",
                        "Charge only the increase in the provision: 8,000 − 5,000.",
                    ],
                    "points": 15,
                    "minutes": 15,
                    "tags": ["adjustments", "net-profit"],
                },
                {
                    "title": "Profit after interest on capital",
                    "description": "Treat interest on capital as an expense and an addition to capital.",
                    "instructions": (
                        "Profit before interest on capital is ₹3,00,000. Capital is "
                        "₹5,00,000 and interest on capital is allowed at 6% per annum. "
                        "Compute the profit after interest on capital."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Interest = 5,00,000 x 6%\nProfit = 3,00,000 - interest\n",
                    "solution": "Interest ₹30,000; profit ₹2,70,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 270000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Profit after interest on capital",
                        "decimals": 0,
                    },
                    "hints": [
                        "Interest on capital is a charge against profit.",
                        "It is also added to capital in the balance sheet.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["interest-on-capital", "adjustments"],
                },
                {
                    "title": "Corrected profit when closing stock was omitted",
                    "description": "Trace the effect of an omitted closing stock on profit.",
                    "instructions": (
                        "Reported net profit is ₹1,20,000. Closing stock of ₹40,000 was "
                        "completely omitted from the accounts. Compute the corrected net "
                        "profit."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Omitted closing stock understates gross profit by 40,000\nCorrected profit = ?\n",
                    "solution": "Corrected net profit = 1,20,000 + 40,000 = ₹1,60,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 160000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Corrected net profit",
                        "decimals": 0,
                    },
                    "hints": [
                        "Closing stock reduces cost of goods sold.",
                        "Higher gross profit means higher net profit.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["closing-stock", "profit"],
                },
            ],
            "quiz": None,
        },
        {
            "slug": "operating-adjustments-and-presentation",
            "title": "Operating Adjustments and Final Presentation",
            "description": (
                "Drawings in goods, free samples, interest on capital, and the order in "
                "which a full answer should be assembled."
            ),
            "difficulty": "advanced",
            "minutes": 80,
            "tags": ["drawings", "free-samples", "interest-on-capital", "presentation"],
            "objectives": [
                "Adjust purchases for goods withdrawn or distributed",
                "Record interest on capital and drawings",
                "Assemble final accounts in the correct order under exam conditions",
            ],
            "content": r'''# Operating Adjustments and Final Presentation

Some adjustments concern goods and the owner rather than timing. They change purchases, drawings and capital.

## Goods withdrawn by the proprietor

Goods costing ₹10,000 taken for personal use.

```text
Trading account: deduct ₹10,000 from purchases (cost of goods sold falls)
Balance sheet: add ₹10,000 to drawings (capital falls)
```

If the goods were taken at selling price ₹12,000, the difference ₹2,000 is a profit that must also be recognised; CBSE questions usually specify cost price.

## Goods given as free samples or charity

Goods costing ₹5,000 distributed as free samples:

```text
Trading account: deduct ₹5,000 from purchases
Profit and loss: Advertisement ₹5,000
```

The cost leaves stock and becomes an expense of the period. For charity, use "Charity" or "Donation" instead of Advertisement.

## Loss of stock by fire or theft

Stock costing ₹20,000 destroyed; insurance admits ₹15,000.

```text
Trading account: deduct ₹20,000 from purchases (goods not sold)
Profit and loss: Loss by fire ₹5,000 (uninsured portion)
Balance sheet: Insurance claim receivable ₹15,000 (current asset)
```

## Interest on capital

Capital ₹5,00,000, interest 6%:

```text
Profit and loss: Interest on capital ₹30,000 (expense)
Balance sheet: add ₹30,000 to capital
```

The two effects are equal, so the balance sheet still balances. Interest on capital is a way of measuring the owner's opportunity cost; it is not a cash payment.

## Interest on drawings

If the question charges interest on drawings, it is **income** to the business:

```text
Profit and loss: credit side — Interest on drawings
Balance sheet: deduct from drawings (or add to capital)
```

## Order of preparation

1. Read the trial balance and classify every item.
2. Write the trading account using opening stock, purchases, direct expenses and sales; credit closing stock.
3. Take gross profit to the profit and loss account; add indirect incomes; deduct indirect expenses including adjustments.
4. Compute net profit.
5. Prepare the balance sheet: assets on one side, capital adjusted for profit, drawings and interest on capital on the other, plus liabilities.
6. Verify: assets = liabilities + closing capital, and the two sides of each account agree.

## Common mistakes

- Deducting drawings in goods from the balance sheet only. Purchases must also fall, or the stock figure double-counts.
- Treating free samples as a reduction of sales.
- Forgetting that interest on capital increases capital as well as reducing profit.
- Recording an insurance claim as income instead of an asset until received.

## Summary

Goods taken by the owner reduce purchases and increase drawings; free samples reduce purchases and become an advertising expense; a fire loss splits between the uninsured expense and the claim receivable. Interest on capital is both an expense and an addition to capital. Assemble the statements in a fixed order and verify both balances.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part II",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "CBSE Academic — sample papers",
                    "url": "https://cbseacademic.nic.in/",
                    "resource_type": "syllabus",
                },
            ],
            "exercises": [],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 10 Assessment — Adjustments",
        "description": "Timing adjustments, operating adjustments and their double effects.",
        "passing_score": 70,
        "questions": [
            {
                "content": "Outstanding salaries are shown as:",
                "options": [
                    ("An addition to salaries in P&L and a current liability", True),
                    ("A deduction from salaries and a current asset", False),
                    ("Only a liability, with no P&L effect", False),
                    ("An addition to capital", False),
                ],
                "explanation": "The expense belongs to the year and is still unpaid, so it is added to the expense and shown as a liability.",
            },
            {
                "content": "Prepaid insurance is:",
                "options": [
                    ("Deducted from insurance expense and shown as a current asset", True),
                    ("Added to insurance expense and shown as a liability", False),
                    ("Ignored until next year", False),
                    ("Debited to capital", False),
                ],
                "explanation": "The benefit relates to the next period, so the amount is an asset and the current expense is reduced.",
            },
            {
                "content": "Goods costing ₹8,000 were taken by the proprietor for personal use. The effect is:",
                "options": [
                    ("Purchases reduced by ₹8,000 and drawings increased by ₹8,000", True),
                    ("Sales reduced by ₹8,000", False),
                    ("Only drawings increased", False),
                    ("Closing stock increased", False),
                ],
                "explanation": "The goods left the business for the owner, so purchases fall and drawings rise.",
            },
            {
                "content": "Existing provision ₹5,000; required provision ₹8,000. The P&L charge is:",
                "options": [
                    ("₹3,000", True),
                    ("₹8,000", False),
                    ("₹5,000", False),
                    ("₹13,000", False),
                ],
                "explanation": "Only the increase of ₹3,000 is charged because the old provision is already in the books.",
            },
            {
                "content": "Interest on capital is:",
                "options": [
                    ("Debited to P&L and added to capital", True),
                    ("Credited to P&L and deducted from capital", False),
                    ("Shown only as a liability", False),
                    ("A cash drawing", False),
                ],
                "explanation": "It is an expense for the business and an addition to the owner's capital.",
            },
            {
                "content": "Closing stock omitted from the accounts causes:",
                "options": [
                    ("Profit to be understated", True),
                    ("Profit to be overstated", False),
                    ("No effect on profit", False),
                    ("Only the balance sheet to change", False),
                ],
                "explanation": "Without closing stock, cost of goods sold is too high and gross profit too low.",
            },
        ],
    },
    "projects": [
        {
            "title": "Project — Comprehensive Final Accounts of a Sole Proprietor",
            "description": (
                "Bring the whole course together: take a trial balance, apply every "
                "kind of adjustment, and produce a trading account, profit and loss "
                "account and balance sheet that agree."
            ),
            "requirements": (
                "1. Choose or construct a realistic trial balance for a sole proprietor "
                "with at least 20 ledger balances.\n"
                "2. Apply at least eight adjustments, including closing stock, outstanding "
                "and prepaid items, depreciation, bad debts with a provision, drawings "
                "of goods, and interest on capital.\n"
                "3. Prepare the trading account, profit and loss account and balance "
                "sheet in the standard format, showing working notes.\n"
                "4. Prove the balance sheet by reconciling closing capital computed from "
                "the accounts with assets minus outside liabilities.\n"
                "5. Compute gross profit and net profit ratios and comment on them in "
                "120–180 words.\n"
                "6. List three adjustments you found hardest and explain their double effect."
            ),
            "difficulty": "hard",
            "is_capstone": True,
            "estimated_duration_hours": 15,
            "skill_tags": ["final-accounts", "adjustments", "balance-sheet", "project"],
            "starter_files": {
                "README.md": (
                    "Use this workbook for the capstone project. Prepare the statements "
                    "in order and keep a separate page of working notes."
                ),
                "trial_balance.csv": "account,debit,credit\n",
                "adjustments.md": "1. Closing stock ...\n2. Outstanding ...\n",
            },
            "rubric": [
                {"criterion": "Trial balance realistic and correctly classified", "points": 15},
                {"criterion": "Adjustments applied with double effect", "points": 25},
                {"criterion": "Trading account and gross profit", "points": 15},
                {"criterion": "Profit and loss account and net profit", "points": 15},
                {"criterion": "Balance sheet agrees", "points": 20},
                {"criterion": "Ratio analysis and reflection", "points": 10},
            ],
        }
    ],
}
