"""Module 6 — Trial Balance and Rectification of Errors (NCERT Chapter 6)."""

MODULE = {
    "slug": "trial-balance-and-rectification",
    "title": "Trial Balance and Rectification of Errors",
    "description": (
        "A trial balance proves arithmetic, not honesty. Learn what it can detect, "
        "what it cannot, and how the suspense account repairs one-sided mistakes."
    ),
    "objectives": [
        "Prepare a trial balance from ledger balances",
        "Identify the errors a trial balance cannot disclose",
        "Rectify one-sided and two-sided errors",
        "Use a suspense account and trace the effect on profit",
    ],
    "estimated_duration_minutes": 210,
    "lessons": [
        {
            "slug": "preparing-a-trial-balance",
            "title": "Preparing a Trial Balance",
            "description": (
                "Objectives, format and — more importantly — the six kinds of error "
                "that survive a perfectly balanced trial balance."
            ),
            "difficulty": "intermediate",
            "minutes": 65,
            "tags": ["trial-balance", "errors", "arithmetic"],
            "objectives": [
                "State the objectives and limitations of a trial balance",
                "List debit and credit balances correctly",
                "Explain errors of principle, omission, commission and compensating errors",
            ],
            "content": r'''# Preparing a Trial Balance

A **trial balance** lists every ledger account's balance on a date, with debit balances in one column and credit balances in another. If the totals agree, the arithmetic of posting is presumed correct.

## Objectives

1. Test the arithmetical accuracy of the ledger.
2. Provide the raw material for the trading account, profit and loss account and balance sheet.
3. Help locate errors when the totals disagree.

## Format

```text
Trial Balance as on 31 March 2025
S.No. | Account name          | L.F. | Debit (₹) | Credit (₹)
1     | Cash A/c              |      |   25,000  |
2     | Bank A/c              |      |   75,000  |
3     | Stock A/c             |      |   60,000  |
4     | Furniture A/c         |      |   90,000  |
5     | Sundry debtors        |      |   50,000  |
6     | Purchases A/c         |      | 1,50,000  |
7     | Rent A/c              |      |   20,000  |
8     | Salaries A/c          |      |   30,000  |
9     | Capital A/c           |      |           | 2,50,000
10    | Sundry creditors      |      |           |   60,000
11    | Bank loan             |      |           |   90,000
12    | Sales A/c             |      |           | 1,00,000
      | Total                 |      | 5,00,000  | 5,00,000
```

## Which balances go where

- **Debit:** assets (cash, bank, stock, furniture, debtors), purchases, sales returns, all expenses and losses, drawings.
- **Credit:** liabilities (creditors, loans), capital, sales, purchase returns, all incomes and gains, provisions.

A balance is simply the difference in its account; classify by the account, not by the size of the number.

## Errors a trial balance cannot reveal

1. **Complete omission** — a transaction never entered at all, so both debits and credits are missing.
2. **Error of principle** — wrong *type* of account, e.g. furniture purchase debited to Purchases. Both sides are debit accounts, so the trial balance agrees.
3. **Compensating errors** — two equal errors on opposite sides cancel, e.g. purchases overstated ₹1,000 and sales overstated ₹1,000.
4. **Error of commission with equal effect on both sides** — wrong personal account but same amount on each side.
5. **Posting to the correct side but wrong account of the same class.**
6. **Recording a transaction twice**, once on each side.

## Errors a trial balance does reveal

- Posting only one side of an entry (one-sided error).
- Posting an amount to the wrong side.
- Wrong amount posted on one side.
- Totalling errors in subsidiary books or the ledger.
- Omitting a balance from the trial balance.

## Error of principle versus error of commission

- **Principle:** wrong account class. Repairs to a building debited to Repairs A/c (revenue) instead of Building A/c (asset) — this affects profit, not the trial balance.
- **Commission:** right class, wrong account or wrong amount, e.g. goods sold to Ram posted to Shyam's account.

## Why this matters

A balanced trial balance is evidence, not proof. Auditors still verify documents because a carefully balanced set of books can be systematically wrong. CBSE questions often ask "will the trial balance agree?" — answer by checking whether the error changes a debit total and a credit total by *different* amounts.

## Check yourself

- Which errors leave the trial balance in agreement?
- Where does drawings appear, and why?
- What does an agreed trial balance actually prove?

## Summary

A trial balance lists debit and credit balances to test arithmetic accuracy and feed the final accounts. It cannot reveal complete omissions, errors of principle, compensating errors or equal two-sided errors.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
            ],
            "exercises": [],
        },
        {
            "slug": "rectification-and-suspense-account",
            "title": "Rectification of Errors and the Suspense Account",
            "description": (
                "Repair one-sided and two-sided errors, balance the suspense account, "
                "and work out what each correction does to reported profit."
            ),
            "difficulty": "advanced",
            "minutes": 80,
            "tags": ["rectification", "suspense-account", "profit-correction"],
            "objectives": [
                "Rectify two-sided errors without a suspense account",
                "Rectify one-sided errors through the suspense account",
                "Compute the corrected profit after each correction",
            ],
            "content": r'''# Rectification of Errors and the Suspense Account

When a trial balance disagrees, the difference is put in a temporary **Suspense Account** so that a balance sheet can still be prepared. Each one-sided error is then rectified through that account until it closes to nil.

## Two kinds of error, two routes

- **Two-sided error:** both the debit and the credit are wrong, but by the same amount — so the trial balance still agrees. Rectify with a normal journal entry; the suspense account is not involved.
- **One-sided error:** only one side is wrong, so the trial balance disagrees by the amount of the error. Rectify through **Suspense A/c**.

## Worked set

**1. Sales book undercast by ₹2,000.** Sales A/c is short by ₹2,000 on the credit side.

```text
Suspense A/c                Dr   2,000
        To Sales A/c                2,000
```

**2. Purchase book overcast by ₹1,500.** Purchases A/c is overstated on the debit side.

```text
Purchases A/c               Dr   1,500
        To Suspense A/c             1,500
```

After both, the suspense balance is ₹500 credit. Note the direction: an undercast credit balance is corrected by *crediting* Sales through a *debit* to suspense; an overcast debit is corrected by *crediting* suspense.

**3. Furniture purchased for ₹15,000 debited to Purchases A/c.** Two-sided error (both accounts debit) — trial balance agrees, so no suspense.

```text
Furniture A/c               Dr  15,000
        To Purchases A/c           15,000
```

**4. Goods returned by a customer ₹800 omitted from the books completely.** Complete omission, trial balance agrees, no suspense. Rectify:

```text
Sales Return A/c            Dr     800
        To Customer A/c              800
```

**5. ₹5,000 received from Mohan posted to the credit of Sohan.** Two-sided, same amount, trial balance agrees.

```text
Mohan A/c                   Dr   5,000
        To Sohan A/c                5,000
```

## Effect on profit — the table worth memorising

| Error | Effect on reported profit | Correction |
|---|---|---|
| Sales understated | Profit understated | Add to profit |
| Sales overstated | Profit overstated | Reduce profit |
| Purchases understated | Profit overstated | Reduce profit |
| Purchases overstated | Profit understated | Add to profit |
| Expense omitted | Profit overstated | Reduce profit |
| Income omitted | Profit understated | Add to profit |
| Closing stock overstated | Profit overstated | Reduce profit |

Example: reported profit ₹50,000. Purchases were overcast by ₹2,000 and sales undercast by ₹3,000. Corrected profit = 50,000 + 2,000 + 3,000 = **₹55,000**.

Example: reported profit ₹80,000, furniture ₹15,000 debited to Purchases. Purchases are overstated by ₹15,000, so corrected profit = 80,000 + 15,000 = **₹95,000**. Depreciation on the furniture, if any, would then be charged separately.

## Suspense account with several errors

Errors that raise the debit total by ₹3,500 more than the credit total produce a **credit** balance in suspense of ₹3,500. Rectifying entries debit suspense until it reaches zero. Never close suspense to profit and loss; it must disappear by correcting the underlying errors.

## Exam technique

For each error write three things before the entry:

1. What was recorded (Dr/Cr and account).
2. What should have been recorded.
3. Which side is now wrong, and by how much.

Then the entry writes itself, and you can state the effect on profit deliberately rather than guessing.

## Common mistakes

- Using suspense for a two-sided error (or failing to use it for a one-sided one).
- Reversing the rectification entry: you correct by posting the *missing* side, not by repeating the wrong one.
- Forgetting that an error of principle affects profit while leaving the trial balance balanced.
- Closing the suspense account to the profit and loss account.

## Summary

Two-sided errors are corrected by an ordinary journal entry; one-sided errors go through Suspense A/c. Profit corrections follow the direction of the misstatement: overstated expenses or understated revenue mean reported profit was too low, and vice versa.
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
                    "title": "Suspense account balance from one-sided errors",
                    "description": "Net the effect of an undercast sales book and an overcast purchase book.",
                    "instructions": (
                        "The sales book was undercast by ₹2,000 and the purchase book "
                        "overcast by ₹1,500. Both are one-sided errors. Compute the "
                        "balance of the Suspense Account (the amount, on its credit side)."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Sales undercast: credit side short by 2,000\nPurchases overcast: debit side excess 1,500\nSuspense balance = ?\n",
                    "solution": "Debit excess = 2,000 + 1,500 = ₹3,500, so Suspense A/c has a credit balance of ₹3,500.",
                    "tests": "",
                    "answer_spec": {
                        "value": 3500,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Suspense Account balance (credit)",
                        "decimals": 0,
                    },
                    "hints": [
                        "An undercast sales book makes the credit total too small.",
                        "An overcast purchase book makes the debit total too large.",
                    ],
                    "points": 15,
                    "minutes": 12,
                    "tags": ["suspense-account", "rectification"],
                },
                {
                    "title": "Corrected profit after two misstatements",
                    "description": "Adjust reported profit for an overstated purchase book and understated sales book.",
                    "instructions": (
                        "Reported net profit is ₹50,000. The purchase book was overcast by "
                        "₹2,000 and the sales book was undercast by ₹3,000. Compute the "
                        "corrected net profit."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Reported profit 50,000\n+ purchases overcast 2,000\n+ sales undercast 3,000\n= ?\n",
                    "solution": "Corrected profit = ₹55,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 55000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Corrected net profit",
                        "decimals": 0,
                    },
                    "hints": [
                        "Overstated purchases reduce profit, so correcting them increases profit.",
                        "Understated sales increase profit when corrected.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["rectification", "profit"],
                },
                {
                    "title": "Corrected profit after an error of principle",
                    "description": "Treat a capital expenditure wrongly debited to purchases.",
                    "instructions": (
                        "Reported net profit is ₹80,000. Furniture costing ₹15,000 was "
                        "debited to the Purchases account. Ignore depreciation. Compute "
                        "the corrected net profit."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "hard",
                    "language": "accounting",
                    "starter": "Reported profit 80,000\nPurchases overstated by 15,000\nCorrected profit = ?\n",
                    "solution": "Corrected profit = 80,000 + 15,000 = ₹95,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 95000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Corrected net profit",
                        "decimals": 0,
                    },
                    "hints": [
                        "Furniture is a capital expenditure, not a purchase expense.",
                        "Removing ₹15,000 from purchases removes ₹15,000 from expenses.",
                    ],
                    "points": 15,
                    "minutes": 10,
                    "tags": ["error-of-principle", "profit"],
                },
            ],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 6 Assessment — Trial Balance and Rectification",
        "description": "Limitations of the trial balance, rectification entries and profit effects.",
        "passing_score": 70,
        "questions": [
            {
                "content": "Which error leaves the trial balance in agreement?",
                "options": [
                    ("Furniture purchased for cash debited to Purchases A/c", True),
                    ("A credit sale posted only to the customer's account", False),
                    ("A purchase posted to the wrong side of the purchases account", False),
                    ("An amount recorded as ₹540 instead of ₹450 on the debit side only", False),
                ],
                "explanation": "Both Purchases and Furniture are debit accounts, so the totals still agree; only the classification is wrong.",
            },
            {
                "content": "A one-sided error is rectified through:",
                "options": [
                    ("The Suspense Account", True),
                    ("The Capital Account", False),
                    ("The Trading Account", False),
                    ("The Drawings Account", False),
                ],
                "explanation": "A one-sided error makes the trial balance disagree; the difference sits in suspense until corrected.",
            },
            {
                "content": "Sales book undercast by ₹1,000. The rectification entry is:",
                "options": [
                    ("Suspense A/c Dr 1,000; To Sales A/c 1,000", True),
                    ("Sales A/c Dr 1,000; To Suspense A/c 1,000", False),
                    ("Purchases A/c Dr 1,000; To Sales A/c 1,000", False),
                    ("No entry is required", False),
                ],
                "explanation": "Sales was short on the credit side, so it must be credited and suspense debited.",
            },
            {
                "content": "Reported profit is ₹60,000. Closing stock was overstated by ₹4,000. Corrected profit is:",
                "options": [
                    ("₹56,000", True),
                    ("₹64,000", False),
                    ("₹60,000", False),
                    ("₹52,000", False),
                ],
                "explanation": "Overstated closing stock overstates profit, so the correction reduces reported profit by ₹4,000.",
            },
            {
                "content": "An error of principle:",
                "options": [
                    ("Involves the wrong class of account and affects profit", True),
                    ("Always makes the trial balance disagree", False),
                    ("Is corrected only through the suspense account", False),
                    ("Is a totalling mistake", False),
                ],
                "explanation": "Recording capital expenditure as revenue expenditure is an error of principle; the trial balance still balances but profit is wrong.",
            },
            {
                "content": "An agreed trial balance proves:",
                "options": [
                    ("Arithmetical accuracy of posting, not the absence of errors", True),
                    ("That no fraud has occurred", False),
                    ("That all transactions are recorded", False),
                    ("That profit is correctly computed", False),
                ],
                "explanation": "It only shows that debits equal credits; omissions, compensating errors and errors of principle can survive.",
            },
        ],
    },
    "projects": [],
}
