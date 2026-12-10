"""Module 9 — Financial Statements of Sole Proprietorship I (NCERT Chapter 8)."""

MODULE = {
    "slug": "financial-statements-of-sole-proprietor",
    "title": "Financial Statements of Sole Proprietorship — I",
    "description": (
        "Turn a trial balance into a trading account, a profit and loss account and "
        "a balance sheet — the three statements every CBSE answer needs."
    ),
    "objectives": [
        "Distinguish capital from revenue expenditure and receipts",
        "Prepare a trading account and compute gross profit",
        "Prepare a profit and loss account and compute net profit",
        "Prepare a balance sheet and state closing capital",
    ],
    "estimated_duration_minutes": 270,
    "lessons": [
        {
            "slug": "capital-and-revenue-and-trading-account",
            "title": "Capital vs Revenue, and the Trading Account",
            "description": (
                "The classification that decides everything, then the trading account "
                "and the cost-of-goods-sold formula with a full worked answer."
            ),
            "difficulty": "intermediate",
            "minutes": 85,
            "tags": ["capital-expenditure", "trading-account", "gross-profit", "cogs"],
            "objectives": [
                "Classify expenditure and receipts as capital or revenue",
                "Prepare a trading account in the standard format",
                "Compute cost of goods sold and gross profit",
            ],
            "content": r'''# Capital vs Revenue, and the Trading Account

Every amount in the trial balance must be classified before the final accounts can be prepared. The first question is always: is this **capital** or **revenue**?

## Capital expenditure and receipts

**Capital expenditure** creates or increases a long-term asset or its earning capacity:

- purchase of machinery, furniture, buildings, vehicles,
- installation, freight and non-refundable duties on those assets,
- major improvement or extension.

It appears in the **balance sheet**, not as an expense.

**Capital receipts** are not from normal trading:

- additional capital introduced,
- loan taken,
- proceeds from sale of a fixed asset,
- capital subsidy.

## Revenue expenditure and receipts

**Revenue expenditure** is consumed in the ordinary course:

- purchases of goods, wages, rent, salaries, electricity, repairs, depreciation,
- selling and distribution costs.

**Revenue receipts** arise from normal operations: sales, commission received, interest received.

An error here changes profit and the balance sheet together. Debiting furniture to Purchases understates profit by the furniture's cost and understates assets by the same amount.

**Deferred revenue expenditure** is a large revenue-type expense whose benefit extends over several years (for example, a heavy advertising launch). It is written off over the benefiting years; modern standards restrict its use, but CBSE still asks the concept.

## The trading account

The trading account compares **net sales** with the **cost of goods sold** to find **gross profit**.

```text
Dr Trading Account for the year ended 31 March 2025          Cr
Opening stock                1,20,000 | Sales             8,00,000
Purchases          5,40,000           | Closing stock       1,60,000
Carriage inward       20,000          |
Gross profit c/d   2,80,000           |
                             9,60,000 |                     9,60,000
```

### The cost of goods sold formula

```text
COGS = Opening stock + Net purchases + Direct expenses - Closing stock
Net purchases = Purchases - Purchase returns
```

In the example: 1,20,000 + 5,40,000 + 20,000 − 1,60,000 = 5,20,000. Then gross profit = 8,00,000 − 5,20,000 = 2,80,000.

### What belongs on each side

| Debit side (cost) | Credit side (revenue) |
|---|---|
| Opening stock | Sales less sales returns |
| Purchases less purchase returns | Closing stock |
| Direct expenses: wages, carriage inward, freight, octroi, factory rent, power, coal, manufacturing expenses | Gross loss (if any) |
| Gross profit (if any) | |

Only **direct** expenses belong here. Salaries of office staff, rent of the showroom and advertising are indirect and go to the profit and loss account.

Closing stock appears on the credit side of the trading account **and** as a current asset in the balance sheet. It is not in the trial balance because it is discovered by physical count at the year end.

### Adjustments that touch the trading account

- **Goods taken by the proprietor**: deduct from purchases (drawings increase).
- **Goods given as free samples or charity**: deduct from purchases, charge to P&L as advertisement or charity.
- **Abnormal loss by fire**: remove from purchases to the extent of the loss; insurance claim is a separate receivable.

## Gross profit ratio

```text
Gross profit ratio = Gross profit / Net sales × 100
```

Here 2,80,000 / 8,00,000 × 100 = 35%. A falling ratio with rising sales usually signals higher purchase costs, theft, or unrecorded sales.

## Common mistakes

- Including carriage outward in the trading account (it is a selling expense).
- Forgetting to deduct purchase returns from purchases.
- Showing closing stock on the debit side.
- Treating installation charges on machinery as a revenue expense.

## Summary

Classify capital versus revenue first. The trading account compares net sales with cost of goods sold to give gross profit. Direct expenses enter COGS; indirect expenses go to the profit and loss account. Closing stock is credited to trading and shown as an asset.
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
                    "title": "Gross profit from stock and purchases",
                    "description": "Build cost of goods sold, then find gross profit.",
                    "instructions": (
                        "Sales ₹8,00,000; opening stock ₹1,20,000; purchases ₹5,40,000; "
                        "carriage inward ₹20,000; closing stock ₹1,60,000. Compute gross "
                        "profit."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "COGS = 1,20,000 + 5,40,000 + 20,000 - 1,60,000\nGross profit = 8,00,000 - COGS\n",
                    "solution": "COGS ₹5,20,000; gross profit ₹2,80,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 280000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Gross profit",
                        "decimals": 0,
                    },
                    "hints": [
                        "Carriage inward is a direct expense, so add it to purchases.",
                        "Closing stock is deducted to find goods actually sold.",
                    ],
                    "points": 15,
                    "minutes": 12,
                    "tags": ["trading-account", "gross-profit"],
                }
            ],
            "quiz": None,
        },
        {
            "slug": "profit-and-loss-account-and-balance-sheet",
            "title": "Profit and Loss Account and Balance Sheet",
            "description": (
                "From gross profit to net profit, then the balance sheet that proves "
                "assets equal liabilities plus capital."
            ),
            "difficulty": "advanced",
            "minutes": 90,
            "tags": ["profit-and-loss", "balance-sheet", "closing-capital", "net-profit"],
            "objectives": [
                "Prepare a profit and loss account in standard format",
                "Distinguish operating from non-operating income and expense",
                "Prepare a balance sheet and compute closing capital",
                "Pass closing entries",
            ],
            "content": r'''# Profit and Loss Account and Balance Sheet

## Profit and loss account

The profit and loss account starts with gross profit, adds **indirect incomes**, and deducts **indirect expenses**. The result is net profit, which increases capital.

```text
Dr Profit and Loss Account for the year ended 31 March 2025        Cr
Salaries              45,000 | Gross profit b/d          3,00,000
Rent                  20,000 | Discount received            8,000
Bad debts              5,000 |
Depreciation          15,000 |
Interest on loan      12,000 |
Net profit c/d      2,11,000 |
        Total       3,08,000 |          Total             3,08,000
```

Expenses total ₹97,000 (45,000 + 20,000 + 5,000 + 15,000 + 12,000). Incomes total ₹3,08,000 (3,00,000 + 8,000). Net profit is ₹2,11,000, and both sides total ₹3,08,000. **Cross-check both totals before writing your final answer**: unequal totals lose marks even when the profit is correct.

### Indirect expenses

Office and administration: salaries, rent, printing, postage, insurance, legal charges, audit fees.
Selling and distribution: advertising, carriage outward, bad debts, discount allowed, packing.
Financial: interest on loan, bank charges.
Other: depreciation, loss on sale of an asset, charity.

### Indirect incomes

Discount received, commission received, interest on investments, rent received, profit on sale of an asset, and an excess provision written back.

## Balance sheet

The balance sheet lists what the business owns against who has a claim on it, on the closing date. It is a statement, though it is often written in T-form.

```text
Liabilities and Capital              ₹ | Assets                            ₹
Capital                  5,00,000     | Cash                       60,000
Add: Net profit             80,000     | Bank                     1,40,000
Less: Drawings             (30,000)    | Stock                    1,20,000
                         5,50,000     | Furniture                1,80,000
Creditors                   60,000     | Debtors                  1,10,000
                          6,10,000     |                          6,10,000
```

**Closing capital** can be computed two ways and both must agree:

```text
Closing capital = Opening capital + Additional capital + Net profit - Drawings
Closing capital = Total assets - Outside liabilities
```

In the example: 5,00,000 + 80,000 − 30,000 = ₹5,50,000. Assets total ₹6,10,000 and creditors are ₹60,000, so capital is also ₹6,10,000 − ₹60,000 = ₹5,50,000. When the two methods disagree, an item is missing from the balance sheet or a figure has been misclassified.

## Closing entries

```text
Trading A/c                 Dr
      To Opening Stock A/c
      To Purchases A/c
      To Direct Expenses A/c

Sales A/c                   Dr
Closing Stock A/c           Dr
      To Trading A/c

Trading A/c                 Dr
      To Profit and Loss A/c        (gross profit transferred)

Profit and Loss A/c         Dr
      To Capital A/c                (net profit transferred)

Drawings A/c                Dr
      To Purchases A/c              (goods taken by the owner)
```

## Marshalling and grouping

- **Marshalling** is the order of presentation: liquidity order (most liquid current asset first) or permanence order (fixed assets first).
- **Grouping** combines similar items under one head, such as "Sundry debtors" or "Current liabilities".

## Closing entries

```text
Trading A/c                 Dr
      To Opening Stock A/c
      To Purchases A/c
      To Direct Expenses A/c

Sales A/c                   Dr
Closing Stock A/c           Dr
      To Trading A/c

Trading A/c                 Dr
      To Profit and Loss A/c        (gross profit transferred)

Profit and Loss A/c         Dr
      To Net Profit (Capital) A/c   (net profit transferred)
Drawings A/c                Dr
      To Capital A/c                (in some presentations)
```

## Common mistakes

- Adding carriage outward to the trading account instead of the P&L.
- Omitting drawings from the capital computation.
- Showing net profit as a liability without adding it to capital.
- Forgetting that a bank overdraft is a liability, not a negative asset.

## Summary

The profit and loss account converts gross profit into net profit using indirect expenses and incomes. The balance sheet lists assets against capital and liabilities, and closing capital must equal opening capital plus profit less drawings. Cross-check totals before writing the final answer.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "CBSE Academic — marking schemes",
                    "url": "https://cbseacademic.nic.in/",
                    "resource_type": "syllabus",
                },
            ],
            "exercises": [
                {
                    "title": "Net profit from gross profit",
                    "description": "Deduct indirect expenses and add indirect income.",
                    "instructions": (
                        "Gross profit ₹3,00,000. Salaries ₹45,000; rent ₹20,000; bad "
                        "debts ₹5,000; depreciation ₹15,000; interest on loan ₹12,000; "
                        "discount received ₹8,000. Compute net profit."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Total expenses = 45,000 + 20,000 + 5,000 + 15,000 + 12,000\nNet profit = 3,00,000 + 8,000 - expenses\n",
                    "solution": "3,08,000 - 97,000 = ₹2,11,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 211000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Net profit",
                        "decimals": 0,
                    },
                    "hints": [
                        "Discount received is income, so it is added.",
                        "Interest on loan is a financial expense, so it is deducted.",
                    ],
                    "points": 15,
                    "minutes": 12,
                    "tags": ["profit-and-loss", "net-profit"],
                },
                {
                    "title": "Closing capital",
                    "description": "Roll forward opening capital with profit and drawings.",
                    "instructions": (
                        "Opening capital ₹4,00,000. Net profit for the year ₹2,11,000. "
                        "Drawings ₹50,000. Compute closing capital."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "4,00,000 + 2,11,000 - 50,000 = ?\n",
                    "solution": "Closing capital = ₹5,61,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 561000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Closing capital",
                        "decimals": 0,
                    },
                    "hints": [
                        "Profit increases capital; drawings reduce it.",
                        "Do not deduct drawings twice.",
                    ],
                    "points": 10,
                    "minutes": 6,
                    "tags": ["balance-sheet", "capital"],
                },
            ],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 9 Assessment — Financial Statements I",
        "description": "Classification, trading account, profit and loss account and balance sheet.",
        "passing_score": 70,
        "questions": [
            {
                "content": "Installation charges on a new machine are:",
                "options": [
                    ("Capital expenditure added to the cost of the machine", True),
                    ("Revenue expenditure debited to wages", False),
                    ("A deferred revenue expenditure", False),
                    ("A drawing", False),
                ],
                "explanation": "Costs necessary to bring the asset into working condition are capitalised.",
            },
            {
                "content": "Carriage outward is shown in:",
                "options": [
                    ("The profit and loss account as a selling expense", True),
                    ("The trading account as a direct expense", False),
                    ("The balance sheet as an asset", False),
                    ("The trading account credit side", False),
                ],
                "explanation": "Carriage outward delivers goods to customers, so it is a selling and distribution expense.",
            },
            {
                "content": "Opening stock ₹80,000; purchases ₹4,00,000; closing stock ₹1,00,000; direct expenses ₹20,000. Cost of goods sold is:",
                "options": [
                    ("₹4,00,000", True),
                    ("₹4,20,000", False),
                    ("₹3,80,000", False),
                    ("₹5,00,000", False),
                ],
                "explanation": "80,000 + 4,00,000 + 20,000 − 1,00,000 = ₹4,00,000.",
            },
            {
                "content": "Closing stock appears:",
                "options": [
                    ("On the credit side of the trading account and as a current asset", True),
                    ("Only in the trading account", False),
                    ("On the debit side of the trading account", False),
                    ("As a liability in the balance sheet", False),
                ],
                "explanation": "It reduces cost of goods sold in the trading account and is an asset on the closing date.",
            },
            {
                "content": "Net profit is transferred to:",
                "options": [
                    ("Capital, increasing it", True),
                    ("The trading account", False),
                    ("Drawings, reducing it", False),
                    ("Suspense account", False),
                ],
                "explanation": "Net profit belongs to the owner and is added to capital in the balance sheet.",
            },
            {
                "content": "Gross profit ₹2,00,000; indirect expenses ₹80,000; indirect income ₹10,000. Net profit is:",
                "options": [
                    ("₹1,30,000", True),
                    ("₹1,20,000", False),
                    ("₹2,10,000", False),
                    ("₹90,000", False),
                ],
                "explanation": "2,00,000 + 10,000 − 80,000 = ₹1,30,000.",
            },
        ],
    },
    "projects": [],
}
