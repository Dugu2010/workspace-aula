"""Module 8 — Provisions and Reserves (NCERT Chapter 7, part 2)."""

MODULE = {
    "slug": "provisions-and-reserves",
    "title": "Provisions and Reserves",
    "description": (
        "Money kept inside the business for two very different reasons: a provision "
        "for a known obligation, and a reserve that strengthens the financial position."
    ),
    "objectives": [
        "Explain the nature of a provision and when it must be created",
        "Account for bad debts and a provision for doubtful debts",
        "Distinguish revenue reserve from capital reserve",
        "Differentiate a provision from a reserve",
    ],
    "estimated_duration_minutes": 150,
    "lessons": [
        {
            "slug": "provisions-and-doubtful-debts",
            "title": "Provisions and Provision for Doubtful Debts",
            "description": (
                "A provision is a charge against profit for an expected loss. Work "
                "through bad debts, the provision account and its profit and loss effect."
            ),
            "difficulty": "intermediate",
            "minutes": 70,
            "tags": ["provision", "doubtful-debts", "bad-debts", "prudence"],
            "objectives": [
                "Define a provision and state its conditions",
                "Pass entries for bad debts and for a provision for doubtful debts",
                "Compute the charge to profit and loss for the year",
            ],
            "content": r'''# Provisions and Provision for Doubtful Debts

A **provision** is an amount charged against profit to meet a liability or a reduction in the value of an asset whose amount or timing is uncertain but which is expected to arise. It follows the prudence concept: recognise expected losses now.

Three conditions:

1. There is a present obligation or a probable loss.
2. The amount can be estimated reliably.
3. It relates to the current or a prior period.

## Provision for doubtful debts

Some debtors will not pay. Instead of waiting for each default, the business estimates a percentage of debtors as doubtful and charges it to the profit and loss account now.

Example: debtors ₹2,00,000; provision required 5%; existing provision ₹8,000; bad debts written off during the year ₹6,000 (already removed from debtors).

```text
Required provision = 5% of 2,00,000 = 10,000
Existing provision                  =  8,000
Increase required                   =  2,000
Charge to P&L = bad debts 6,000 + increase 2,000 = 8,000
```

Entries:

```text
Bad Debts A/c               Dr   6,000
        To Sundry Debtors A/c        6,000

Profit and Loss A/c         Dr   8,000
        To Bad Debts A/c             6,000
        To Provision for Doubtful Debts A/c  2,000
```

Balance sheet presentation:

```text
Sundry debtors                      2,00,000
Less: Provision for doubtful debts   (10,000)
                                    1,90,000
```

## The provision account over time

The **Provision for Doubtful Debts A/c** carries a credit balance. Each year:

- If the required provision rises, the increase is charged to P&L.
- If it falls, the reduction is **credited** to P&L (an income).
- Bad debts are written off against debtors, and the bad-debt expense is charged separately; if a question says bad debts are adjusted through the provision, follow its wording.

A full answer often shows:

```text
Dr Provision for Doubtful Debts A/c          Cr
To Bad Debts        6,000 | By Balance b/d      8,000
To Balance c/d     10,000 | By P&L (increase)   2,000
```

## Provision for discount on debtors

A business may allow cash discount to debtors who pay early. A provision for discount on debtors is computed on debtors **after** deducting the doubtful-debt provision, because only good debts are likely to be settled early.

## Other provisions

- Provision for depreciation (Module 7).
- Provision for taxation.
- Provision for repairs under a contractual obligation.

A provision is not a saving: the cash is not set aside in a separate account. It is an accounting recognition that part of the reported profit is not really available.

## Common mistakes

- Computing the new provision on debtors *before* writing off bad debts when the question says otherwise.
- Charging the whole new provision to P&L while ignoring the existing balance.
- Treating a reduction in provision as an expense.
- Showing the provision inside debtors without deduction in the balance sheet.

## Summary

A provision is a charge against profit for an expected loss of uncertain amount. For doubtful debts, compute the required closing provision, compare it with the existing balance, and charge only the increase (plus bad debts) to profit and loss. Present debtors net of the provision.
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
                    "title": "Charge for bad debts and doubtful debts",
                    "description": "Combine a write-off with an increase in the provision.",
                    "instructions": (
                        "Debtors before adjustments are ₹2,00,000. Bad debts of ₹6,000 "
                        "are to be written off. A provision of 5% is required on the "
                        "remaining debtors, and the existing provision is ₹8,000. Compute "
                        "the total amount charged to the profit and loss account."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "hard",
                    "language": "accounting",
                    "starter": "Debtors after write-off = 1,94,000\nProvision required = 5%\nExisting provision = 8,000\nCharge to P&L = bad debts + increase in provision\n",
                    "solution": "Provision ₹9,700; increase ₹1,700; charge = 6,000 + 1,700 = ₹7,700",
                    "tests": "",
                    "answer_spec": {
                        "value": 7700,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Charge to profit and loss",
                        "decimals": 0,
                    },
                    "hints": [
                        "Compute 5% of ₹1,94,000 first: ₹9,700.",
                        "Only the increase over the existing ₹8,000 goes to P&L as a provision; bad debts are charged separately.",
                    ],
                    "points": 15,
                    "minutes": 12,
                    "tags": ["provision", "bad-debts"],
                },
                {
                    "title": "Closing provision for doubtful debts",
                    "description": "Compute the required balance on closing debtors.",
                    "instructions": (
                        "Sundry debtors on 31 March are ₹3,00,000. A provision for "
                        "doubtful debts is to be maintained at 5%. Compute the closing "
                        "provision."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "3,00,000 x 5% = ?\n",
                    "solution": "Closing provision = ₹15,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 15000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Closing provision",
                        "decimals": 0,
                    },
                    "hints": [
                        "Apply the percentage to closing debtors after any write-offs stated.",
                        "The provision is shown as a deduction from debtors.",
                    ],
                    "points": 10,
                    "minutes": 6,
                    "tags": ["provision", "doubtful-debts"],
                },
            ],
            "quiz": None,
        },
        {
            "slug": "reserves-and-the-provision-difference",
            "title": "Reserves and How They Differ from Provisions",
            "description": (
                "Revenue reserve, capital reserve, general and specific reserves, "
                "secret reserves — and the four-line answer that earns the comparison marks."
            ),
            "difficulty": "intermediate",
            "minutes": 65,
            "tags": ["reserves", "capital-reserve", "revenue-reserve", "secret-reserve"],
            "objectives": [
                "Explain why reserves are created",
                "Distinguish revenue reserve from capital reserve",
                "Distinguish general from specific reserves",
                "Compare a provision with a reserve in a table",
            ],
            "content": r'''# Reserves and How They Differ from Provisions

A **reserve** is an appropriation of profit — profit retained in the business to strengthen its financial position rather than distributed to the owner. Unlike a provision, a reserve is created from profits that have already been computed, and it is not created to meet a known loss.

## Why create reserves

- **Financial strength:** absorb future losses without borrowing.
- **Growth:** finance expansion, new machinery, or working capital.
- **Stability:** equalise dividends across years (companies).
- **Legal requirements:** transfer to reserves under company law.

## Revenue reserve

Created out of **revenue profits** (normal trading profit). It is available for distribution.

- **General reserve** — no specific purpose; strengthens the business generally.
- **Specific reserve** — earmarked: reserve for plant expansion, reserve for research, debenture redemption reserve.
- **Dividend equalisation reserve** — smooths dividends.

## Capital reserve

Created out of **capital profits** — profits not arising from normal trading:

- profit on sale of a fixed asset,
- premium on issue of shares,
- profit on revaluation of assets,
- capital subsidy.

A capital reserve is normally **not available for distribution as dividend**; it is a capital receipt retained in the business. Writing off goodwill or preliminary expenses against it is common.

## Secret reserve

A reserve that is not disclosed in the balance sheet, created by understating assets or overstating liabilities. It is generally prohibited for companies because it misleads readers; prudence does not justify hidden reserves.

## Provision versus reserve

| Basis | Provision | Reserve |
|---|---|---|
| Purpose | Meet a known obligation or expected loss | Strengthen the financial position |
| Charge or appropriation | Charge against profit (before profit is computed) | Appropriation of profit (after profit is computed) |
| Certainty | Obligation exists; amount uncertain | No present obligation |
| Created out of | Profits, necessarily | Profits or capital profits |
| Use | Specific purpose for which it is created | General or specific use |
| Distribution | Cannot be distributed | Revenue reserve may be distributed |
| Presentation | Deducted from the asset or shown as a liability | Shown under reserves and surplus |

A one-line way to remember: **a provision is for something you expect to lose; a reserve is for something you hope to build.**

## Journal entries

Creating a general reserve:

```text
Profit and Loss Appropriation A/c   Dr  50,000
        To General Reserve A/c              50,000
```

Using a specific reserve for its purpose:

```text
Reserve for Plant Expansion A/c     Dr  80,000
        To Plant and Machinery A/c          80,000
```

## Worked classification

| Item | Type |
|---|---|
| General reserve | Revenue reserve |
| Workmen compensation fund | Specific reserve |
| Premium on issue of shares | Capital reserve |
| Provision for doubtful debts | Provision, not a reserve |
| Profit on revaluation of land | Capital reserve |
| Reserve for repairs | Provision if contractual, otherwise specific reserve |

## Common mistakes

- Calling a provision a reserve because both "set aside" money.
- Treating capital reserve as available for dividend.
- Crediting a reserve created from profit to the profit and loss account (it is an appropriation, not an expense).
- Describing a secret reserve as prudent.

## Summary

A provision is a charge against profit for an expected obligation; a reserve is an appropriation of profit retained to strengthen the business. Revenue reserves come from trading profits and may be distributed; capital reserves come from capital profits and normally may not.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "ICAI — guidance on provisions and reserves",
                    "url": "https://www.icai.org/",
                    "resource_type": "reference",
                },
            ],
            "exercises": [],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 8 Assessment — Provisions and Reserves",
        "description": "Provision mechanics, reserve types and the provision-versus-reserve table.",
        "passing_score": 70,
        "questions": [
            {
                "content": "A provision is:",
                "options": [
                    ("A charge against profit for an expected loss or obligation", True),
                    ("An appropriation of profit for future growth", False),
                    ("A cash fund kept in a separate bank account", False),
                    ("A capital receipt", False),
                ],
                "explanation": "A provision recognises an expected loss before profit is computed; it is not a fund.",
            },
            {
                "content": "Debtors ₹1,50,000; provision required 4%; existing provision ₹4,000. The increase charged to P&L is:",
                "options": [
                    ("₹2,000", True),
                    ("₹6,000", False),
                    ("₹4,000", False),
                    ("₹1,000", False),
                ],
                "explanation": "Required provision = ₹6,000. Increase over ₹4,000 = ₹2,000.",
            },
            {
                "content": "Premium received on the issue of shares is credited to:",
                "options": [
                    ("Capital reserve", True),
                    ("General reserve", False),
                    ("Profit and loss account", False),
                    ("Provision for doubtful debts", False),
                ],
                "explanation": "Share premium is a capital profit and is transferred to capital reserve.",
            },
            {
                "content": "A reserve is created:",
                "options": [
                    ("By appropriating profit after it is computed", True),
                    ("Before computing profit, as a charge", False),
                    ("Only when a loss is certain", False),
                    ("Only by banks", False),
                ],
                "explanation": "Reserves are appropriations of already-computed profit, unlike provisions which are charges.",
            },
            {
                "content": "Which is a specific reserve?",
                "options": [
                    ("Debenture redemption reserve", True),
                    ("General reserve", False),
                    ("Provision for depreciation", False),
                    ("Provision for doubtful debts", False),
                ],
                "explanation": "A debenture redemption reserve is earmarked for a stated purpose; a general reserve has no specific use.",
            },
            {
                "content": "A reduction in the required provision for doubtful debts is:",
                "options": [
                    ("Credited to the profit and loss account", True),
                    ("Debited to the profit and loss account", False),
                    ("Added to capital reserve", False),
                    ("Ignored", False),
                ],
                "explanation": "Writing back an excess provision reduces the expense, so it is credited to profit and loss.",
            },
        ],
    },
    "projects": [],
}
