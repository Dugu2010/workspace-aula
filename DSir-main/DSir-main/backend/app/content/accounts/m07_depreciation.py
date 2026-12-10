"""Module 7 — Depreciation (NCERT Chapter 7, part 1)."""

MODULE = {
    "slug": "depreciation",
    "title": "Depreciation",
    "description": (
        "Why a machine loses value in the books, how to compute SLM and WDV, and "
        "how to account for an asset sold in the middle of its life."
    ),
    "objectives": [
        "Explain depreciation, its causes and the factors that determine it",
        "Compute depreciation under the straight-line method, including part years",
        "Compute depreciation under the written-down-value method",
        "Account for the sale of an asset and the resulting profit or loss",
    ],
    "estimated_duration_minutes": 240,
    "lessons": [
        {
            "slug": "depreciation-and-straight-line-method",
            "title": "Depreciation and the Straight-Line Method",
            "description": (
                "The matching idea behind depreciation, the three factors that drive "
                "it, and a full SLM schedule with part-year charges."
            ),
            "difficulty": "intermediate",
            "minutes": 75,
            "tags": ["depreciation", "slm", "matching"],
            "objectives": [
                "Define depreciation and distinguish it from a cash expense",
                "State the causes of depreciation",
                "Compute SLM depreciation, including for part of a year",
                "Prepare a depreciation schedule",
            ],
            "content": r'''# Depreciation and the Straight-Line Method

**Depreciation** is the systematic allocation of the depreciable cost of a fixed asset over its useful life. It is not a cash payment and not a fund set aside; it is the accounting recognition that a machine used this year has given up part of its service potential.

## Why it is charged

- **Matching:** the cost of the machine must be spread over the periods that benefit from it.
- **True profit:** without depreciation, profit is overstated in early years and understated later.
- **True financial position:** the balance sheet shows the asset at cost less accumulated depreciation.

## Causes

1. **Wear and tear** from use.
2. **Passage of time** (leasehold property, patents).
3. **Obsolescence** — new technology makes the asset uneconomic.
4. **Depletion** for natural resources.
5. **Accident or damage**.

## Factors

- **Cost** of the asset (purchase price plus freight, installation, and duties that are not recoverable).
- **Estimated useful life**.
- **Estimated residual (scrap) value**.

```text
Depreciable cost = Cost - Residual value
```

## Straight-line method (SLM)

An equal amount each year:

```text
Annual depreciation = (Cost - Residual value) / Useful life
Rate = Annual depreciation / Cost × 100
```

Example: machine ₹5,00,000, residual ₹20,000, life 8 years.

```text
Annual depreciation = (5,00,000 - 20,000) / 8 = ₹60,000
```

Schedule, assuming purchase on 1 April 2023:

| Year ended | Opening book value | Depreciation | Closing book value |
|---|---|---|---|
| 31 Mar 2024 | 5,00,000 | 60,000 | 4,40,000 |
| 31 Mar 2025 | 4,40,000 | 60,000 | 3,80,000 |
| 31 Mar 2026 | 3,80,000 | 60,000 | 3,20,000 |

SLM is simple and gives an even charge, but it ignores that repairs usually rise as the asset ages.

## Part-year depreciation

The charge is pro-rated by months. Machine ₹5,00,000 at 10% SLM, purchased **1 July 2023**, year ends 31 March 2024:

```text
Full-year depreciation = 5,00,000 × 10% = 50,000
Months used = July to March = 9 months
Depreciation = 50,000 × 9/12 = ₹37,500
```

From the next year the full ₹50,000 is charged.

## Journal entries

Each year:

```text
Depreciation A/c            Dr  60,000
        To Machinery A/c            60,000
```

and at year end, transferred to the profit and loss account:

```text
Profit and Loss A/c         Dr  60,000
        To Depreciation A/c         60,000
```

Alternatively, a **Provision for Depreciation A/c** is credited instead of reducing the asset directly; the asset then shows at cost and the provision is deducted in the balance sheet. Both methods are acceptable if applied consistently. CBSE questions often specify which.

## SLM versus a repair-heavy asset

A machine costing ₹5,00,000 with 10% SLM charges ₹50,000 every year, although repairs may be small in year 1 and large in year 5. Total cost (depreciation + repairs) therefore rises over time. WDV partly compensates because the depreciation charge falls as the asset ages.

## Common mistakes

- Charging depreciation on the residual value instead of the depreciable cost.
- Forgetting to pro-rate in the year of purchase.
- Treating depreciation as a cash expense in the cash book.
- Charging depreciation after the asset has been sold without pro-rating to the date of sale.

## Summary

Depreciation allocates an asset's depreciable cost over its useful life. SLM charges an equal amount each year and is pro-rated for part years. The entry debits Depreciation and credits the asset (or a provision), and the expense reaches the profit and loss account.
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
                    "title": "SLM depreciation for a part year",
                    "description": "Pro-rate the annual charge from the date of purchase.",
                    "instructions": (
                        "Machinery costing ₹5,00,000 was purchased on 1 July 2023 and "
                        "depreciated at 10% per annum on the straight-line method. The "
                        "year ends on 31 March. Compute depreciation for the year ended "
                        "31 March 2024."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "Cost 5,00,000 x 10% = 50,000 per year\nMonths used = 9\nDepreciation = ?\n",
                    "solution": "5,00,000 × 10% × 9/12 = ₹37,500",
                    "tests": "",
                    "answer_spec": {
                        "value": 37500,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Depreciation for 2023-24",
                        "decimals": 0,
                    },
                    "hints": [
                        "Count the months from 1 July to 31 March: nine months.",
                        "Multiply the annual depreciation by 9/12.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["slm", "depreciation"],
                }
            ],
            "quiz": None,
        },
        {
            "slug": "written-down-value-method",
            "title": "Written-Down-Value Method",
            "description": (
                "Fixed percentage on the reducing balance, the schedule it produces, "
                "and how to compute the rate to reach a target residual value."
            ),
            "difficulty": "advanced",
            "minutes": 75,
            "tags": ["wdv", "diminishing-balance", "depreciation"],
            "objectives": [
                "Compute WDV depreciation on the opening book value",
                "Prepare a WDV schedule",
                "Explain when WDV is more appropriate than SLM",
            ],
            "content": r'''# Written-Down-Value Method

Under the **written-down-value (WDV)** or diminishing-balance method, depreciation is a fixed percentage of the **book value at the start of each year**. Because the book value falls, the depreciation charge also falls.

## Worked schedule

Machine ₹2,00,000, purchased 1 April 2023, depreciation 10% p.a. on WDV, year ends 31 March.

| Year | Opening WDV | Depreciation @10% | Closing WDV |
|---|---|---|---|
| 2023-24 | 2,00,000 | 20,000 | 1,80,000 |
| 2024-25 | 1,80,000 | 18,000 | 1,62,000 |
| 2025-26 | 1,62,000 | 16,200 | 1,45,800 |

In the second year the charge is ₹18,000, not ₹20,000: the base changed.

## Part-year under WDV

Same machine purchased 1 October 2023. Depreciation for 2023-24:

```text
2,00,000 × 10% × 6/12 = ₹10,000
Book value on 31 March 2024 = ₹1,90,000
```

The next year's charge is computed on ₹1,90,000, not on cost.

## Finding the rate for a target scrap value

Given cost C, scrap S after n years:

```text
Rate = 1 - (S / C)^(1/n)
```

Example: cost ₹1,00,000, scrap ₹40,960 after 4 years.

```text
S/C = 0.4096
0.4096^(1/4) = 0.8
Rate = 1 - 0.8 = 20% p.a.
```

Check: 1,00,000 × 0.8 = 80,000; × 0.8 = 64,000; × 0.8 = 51,200; × 0.8 = 40,960. Correct.

## SLM or WDV?

| Situation | Usually preferred |
|---|---|
| Asset wears evenly, benefit roughly equal each year | SLM |
| Asset loses value fastest when new; repairs rise later | WDV |
| Leased asset with a fixed term | SLM over the term |
| Tax rules specifying a rate on WDV | WDV |

The Income-tax Act generally prescribes WDV rates for blocks of assets, while many companies use SLM for buildings and WDV for plant.

## Sale of an asset under WDV

Machine cost ₹2,00,000, 10% WDV, sold on 1 October 2025 for ₹1,40,000. Book value on 1 April 2025 was ₹1,62,000. Depreciation to the date of sale:

```text
1,62,000 × 10% × 6/12 = ₹8,100
Book value on sale date = 1,62,000 - 8,100 = ₹1,53,900
Sale proceeds            = 1,40,000
Loss on sale             = ₹13,900
```

Entry:

```text
Bank A/c                    Dr  1,40,000
Loss on Sale of Machinery A/c Dr  13,900
        To Machinery A/c           1,53,900
```

## Comparing total charges

Over the asset's life, SLM and WDV charge the same total depreciation (cost less scrap); only the timing differs. WDV front-loads the charge. Neither method changes cash flow.

## Common mistakes

- Charging WDV depreciation on the original cost every year.
- Using the full-year rate in the year of purchase or sale.
- Deducting scrap value from the base under WDV when the question says a percentage on WDV; follow the question's wording.
- Recording the sale proceeds as sales revenue.

## Summary

WDV charges a fixed percentage of the opening book value, producing a declining charge. Pro-rate for part years. The implied rate to reach a scrap value is 1 − (S/C)^(1/n). On sale, compare proceeds with book value after depreciation to the date of sale.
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
                    "title": "WDV depreciation in the second year",
                    "description": "Apply the rate to the reduced book value, not to cost.",
                    "instructions": (
                        "A machine costing ₹2,00,000 was purchased on 1 April 2023 and "
                        "depreciated at 10% per annum on the written-down-value method. "
                        "Compute depreciation for the year ended 31 March 2025 (the "
                        "second year)."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Year 1: 2,00,000 x 10% = 20,000\nBook value = 1,80,000\nYear 2 depreciation = ?\n",
                    "solution": "1,80,000 × 10% = ₹18,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 18000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Depreciation for 2024-25",
                        "decimals": 0,
                    },
                    "hints": [
                        "Subtract the first year's depreciation before applying the rate.",
                        "The base is the opening book value of ₹1,80,000.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["wdv", "depreciation"],
                },
                {
                    "title": "Loss on sale of a machine",
                    "description": "Charge depreciation to the date of sale and compare book value with proceeds.",
                    "instructions": (
                        "A machine costing ₹1,00,000, purchased on 1 April 2022, is "
                        "depreciated at 10% per annum on the straight-line method. It was "
                        "sold on 1 October 2024 for ₹70,000. Compute the loss on sale."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "hard",
                    "language": "accounting",
                    "starter": "Depreciation: 2022-23 10,000; 2023-24 10,000; 2024-25 half year 5,000\nBook value on 1 Oct 2024 = ?\nLoss = book value - 70,000\n",
                    "solution": "Book value = 1,00,000 - 25,000 = ₹75,000; loss = 75,000 - 70,000 = ₹5,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 5000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Loss on sale",
                        "decimals": 0,
                    },
                    "hints": [
                        "Total depreciation to the date of sale is ₹25,000.",
                        "A loss occurs when the book value exceeds the sale proceeds.",
                    ],
                    "points": 15,
                    "minutes": 12,
                    "tags": ["depreciation", "asset-disposal", "profit-and-loss"],
                },
            ],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 7 Assessment — Depreciation",
        "description": "Causes, SLM, WDV, part-year charges and asset disposal.",
        "passing_score": 70,
        "questions": [
            {
                "content": "Depreciation is best described as:",
                "options": [
                    ("Allocation of the depreciable cost over the useful life", True),
                    ("A cash fund set aside to replace the asset", False),
                    ("The market value of the asset", False),
                    ("A payment made to the supplier", False),
                ],
                "explanation": "Depreciation spreads cost over the periods that benefit; no cash is set aside.",
            },
            {
                "content": "Machine ₹4,00,000, residual value ₹40,000, life 6 years, SLM. Annual depreciation is:",
                "options": [
                    ("₹60,000", True),
                    ("₹66,667", False),
                    ("₹40,000", False),
                    ("₹72,000", False),
                ],
                "explanation": "(4,00,000 − 40,000) / 6 = ₹60,000.",
            },
            {
                "content": "Under WDV, depreciation in later years:",
                "options": [
                    ("Decreases because the book value falls", True),
                    ("Increases because repairs rise", False),
                    ("Stays constant", False),
                    ("Becomes zero after the first year", False),
                ],
                "explanation": "The rate is applied to a declining book value, so the charge declines.",
            },
            {
                "content": "An asset bought on 1 October is depreciated for the year ending 31 March. The charge is:",
                "options": [
                    ("For 6 months", True),
                    ("For 12 months", False),
                    ("For 9 months", False),
                    ("For 3 months", False),
                ],
                "explanation": "October to March is six months; depreciation is pro-rated.",
            },
            {
                "content": "Book value on the date of sale ₹80,000 and sale proceeds ₹92,000. The result is:",
                "options": [
                    ("Profit on sale ₹12,000", True),
                    ("Loss on sale ₹12,000", False),
                    ("No profit or loss", False),
                    ("Capital reserve ₹12,000", False),
                ],
                "explanation": "Proceeds exceed book value by ₹12,000, so there is a gain shown in the profit and loss account.",
            },
            {
                "content": "Total depreciation charged over an asset's life under SLM compared with WDV is:",
                "options": [
                    ("The same in total", True),
                    ("Higher under SLM", False),
                    ("Higher under WDV", False),
                    ("Always equal in each year", False),
                ],
                "explanation": "Both methods allocate the same depreciable cost; only the annual pattern differs.",
            },
        ],
    },
    "projects": [
        {
            "title": "Project — Fixed Asset Register and Depreciation Schedule",
            "description": (
                "Build the fixed asset register a small business should keep, and compute "
                "depreciation for every asset under both SLM and WDV so the owner can "
                "compare the annual charge."
            ),
            "requirements": (
                "1. List at least six assets with date of purchase, cost, residual value, "
                "useful life and installation charges capitalised.\n"
                "2. Prepare an asset register with columns for cost, depreciation to date "
                "and book value.\n"
                "3. Compute depreciation for the current year under SLM and under WDV, "
                "pro-rating part years.\n"
                "4. Show the journal entry for depreciation and its presentation in the "
                "balance sheet under both the direct and provision methods.\n"
                "5. Assume one asset was sold during the year and compute the profit or "
                "loss on sale.\n"
                "6. Write a short note recommending a method for each asset class with reasons."
            ),
            "difficulty": "medium",
            "is_capstone": False,
            "estimated_duration_hours": 8,
            "skill_tags": ["depreciation", "slm", "wdv", "asset-register", "project"],
            "starter_files": {
                "README.md": (
                    "Use this workbook for Project 3. Keep one row per asset and one "
                    "column per year so part-year charges are visible."
                ),
                "asset_register.csv": "asset,date_purchased,cost,residual,life_years,method\n",
            },
            "rubric": [
                {"criterion": "Asset data complete and realistic", "points": 15},
                {"criterion": "SLM computations including part years", "points": 25},
                {"criterion": "WDV schedule correct", "points": 25},
                {"criterion": "Journal entries and balance sheet presentation", "points": 20},
                {"criterion": "Asset sale computation", "points": 10},
                {"criterion": "Method recommendation with reasons", "points": 5},
            ],
        }
    ],
}
