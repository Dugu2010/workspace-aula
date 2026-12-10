"""Module 3 — Recording of Transactions I: equation, rules, journal."""

MODULE = {
    "slug": "recording-transactions-journal",
    "title": "Recording of Transactions — I",
    "description": (
        "From evidence to entry: source documents, the accounting equation, the "
        "rules of debit and credit, and the journal — including GST entries."
    ),
    "objectives": [
        "Identify source documents and vouchers for common transactions",
        "Analyse transactions with the accounting equation",
        "Apply the traditional and modern rules of debit and credit",
        "Journalise transactions, including compound entries and GST",
    ],
    "estimated_duration_minutes": 240,
    "lessons": [
        {
            "slug": "source-documents-and-accounting-equation",
            "title": "Source Documents and the Accounting Equation",
            "description": (
                "Every entry needs evidence. Learn the documents, then watch the "
                "equation stay balanced through six transactions."
            ),
            "difficulty": "beginner",
            "minutes": 70,
            "tags": ["source-documents", "voucher", "accounting-equation"],
            "objectives": [
                "Name the document that supports each common transaction",
                "Analyse a transaction into its two effects",
                "Maintain the accounting equation after every transaction",
            ],
            "content": r'''# Source Documents and the Accounting Equation

## Evidence first

No entry is made without a **source document**: the paper or electronic record created when the transaction happened. The accountant then prepares a **voucher** — the internal instruction to record it.

| Transaction | Source document |
|---|---|
| Cash sale | Cash memo / cash register receipt |
| Credit sale | Sales invoice (duplicate copy kept) |
| Credit purchase | Purchase invoice received from supplier |
| Cash payment | Cash voucher with the payee's receipt |
| Cash receipt | Receipt voucher |
| Bank deposit / withdrawal | Pay-in slip, cheque counterfoil, bank statement |
| Goods returned by customer | Credit note |
| Goods returned to supplier | Debit note |

A **debit note** tells the supplier their account is being debited (goods returned); a **credit note** tells the customer their account is being credited. Students routinely reverse the two, so fix the direction now: *I return goods to you → I debit you → debit note.*

## The accounting equation

```text
Assets = Liabilities + Capital
```

Every transaction changes at least two items and keeps the equation balanced. Capital grows with profit and fresh investment, and shrinks with losses and drawings.

## Six transactions, tracked

Ravi starts a stationery business.

**1. Invests ₹5,00,000 cash**

```text
Assets: Cash +5,00,000        = 5,00,000
Capital: +5,00,000            = 5,00,000
```

**2. Buys furniture for ₹80,000 cash**

```text
Cash 5,00,000 - 80,000 = 4,20,000
Furniture +80,000
Assets 5,00,000 (unchanged); Capital 5,00,000
```

**3. Buys goods on credit ₹1,50,000**

```text
Stock +1,50,000; Creditors +1,50,000
Assets 6,50,000 = Liabilities 1,50,000 + Capital 5,00,000
```

**4. Sells goods costing ₹60,000 for ₹90,000 cash**

```text
Cash +90,000; Stock -60,000; Capital +30,000 (profit)
Assets 6,80,000 = Liabilities 1,50,000 + Capital 5,30,000
```

**5. Pays rent ₹10,000 cash**

```text
Cash -10,000; Capital -10,000 (expense)
Assets 6,70,000 = Liabilities 1,50,000 + Capital 5,20,000
```

**6. Withdraws ₹20,000 for personal use**

```text
Cash -20,000; Capital -20,000 (drawings)
Assets 6,50,000 = Liabilities 1,50,000 + Capital 5,00,000
```

Notice that profit appears as an increase in capital, not as a separate "profit" asset. The equation has no profit line; profit is simply why capital changed.

## Using a table

CBSE answers often use a worked table. Columns: transaction, assets affected, liabilities, capital.

| No. | Cash | Stock | Furniture | Creditors | Capital |
|---|---|---|---|---|---|
| 1 | +5,00,000 | | | | +5,00,000 |
| 2 | -80,000 | | +80,000 | | |
| 3 | | +1,50,000 | | +1,50,000 | |
| 4 | +90,000 | -60,000 | | | +30,000 |
| 5 | -10,000 | | | | -10,000 |
| 6 | -20,000 | | | | -20,000 |
| **Total** | **4,80,000** | **90,000** | **80,000** | **1,50,000** | **5,00,000** |

Assets total ₹6,50,000; liabilities plus capital total ₹6,50,000. Balanced.

## Check before you move on

- Does every transaction change two items (or one item and capital)?
- Have you valued stock at cost when goods are sold, not at selling price?
- Have you separated a profit from a cash receipt?

## Summary

Source documents prove a transaction; vouchers instruct the book-keeper. The accounting equation stays balanced because every transaction has two effects. Profit and drawings change capital, not assets alone.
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
                    "title": "Total assets after a series of transactions",
                    "description": "Track the accounting equation through cash, credit and stock movements.",
                    "instructions": (
                        "Ram started business with cash ₹5,00,000. He bought furniture "
                        "for ₹80,000 cash, purchased goods on credit ₹1,50,000, and sold "
                        "goods costing ₹60,000 for ₹90,000 cash. Find total assets now."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Cash = 5,00,000 - 80,000 + 90,000\nStock = 1,50,000 - 60,000\nFurniture = 80,000\nTotal assets = ?\n",
                    "solution": (
                        "Cash ₹5,10,000 + Stock ₹90,000 + Furniture ₹80,000 = "
                        "Total assets ₹6,80,000"
                    ),
                    "tests": "",
                    "answer_spec": {
                        "value": 680000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Total assets",
                        "decimals": 0,
                    },
                    "hints": [
                        "Stock falls by the cost of goods sold (₹60,000), not by the selling price.",
                        "Add cash, stock and furniture only; creditors are a liability.",
                    ],
                    "points": 10,
                    "minutes": 12,
                    "tags": ["accounting-equation", "assets"],
                },
                {
                    "title": "Closing capital from profit and drawings",
                    "description": "Compute closing capital when fresh capital is introduced.",
                    "instructions": (
                        "Opening capital ₹3,00,000. Additional capital introduced during "
                        "the year ₹50,000. Drawings ₹40,000. Profit for the year ₹80,000. "
                        "Compute closing capital."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "Opening capital 3,00,000\n+ Additional capital 50,000\n+ Profit 80,000\n- Drawings 40,000\n= ?\n",
                    "solution": "Closing capital = 3,00,000 + 50,000 + 80,000 - 40,000 = ₹3,90,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 390000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Closing capital",
                        "decimals": 0,
                    },
                    "hints": [
                        "Additional capital and profit increase capital.",
                        "Drawings reduce capital.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["capital", "drawings", "profit"],
                },
            ],
            "quiz": None,
        },
        {
            "slug": "rules-of-debit-and-credit-and-journal",
            "title": "Rules of Debit and Credit and the Journal",
            "description": (
                "Two ways to decide which side of an account an entry belongs on, and "
                "the journal format CBSE expects in the exam."
            ),
            "difficulty": "beginner",
            "minutes": 75,
            "tags": ["debit-credit", "journal", "double-entry", "compound-entry"],
            "objectives": [
                "Apply the traditional rules for personal, real and nominal accounts",
                "Apply the modern rules for assets, liabilities, capital, expenses and revenue",
                "Write a journal entry in the correct four-column format",
                "Combine entries into a compound journal entry",
            ],
            "content": r'''# Rules of Debit and Credit and the Journal

Double entry means every transaction is recorded twice: a debit in one account and an equal credit in another. Debit (Dr) is the left side, credit (Cr) the right side. "Debit" does not mean decrease; its effect depends on the account.

## Traditional (British) rules

| Type of account | Examples | Debit when | Credit when |
|---|---|---|---|
| Personal | Ram, SBI, Capital, Drawings | The person receives a benefit | The person gives a benefit |
| Real | Cash, furniture, stock, machinery | Something comes in | Something goes out |
| Nominal | Rent, salaries, sales, purchases, interest | Expense or loss | Income or gain |

Memory hook: **Debit the receiver, credit the giver** (personal); **debit what comes in, credit what goes out** (real); **debit expenses and losses, credit incomes and gains** (nominal).

## Modern (American) rules

| Account | Increase | Decrease |
|---|---|---|
| Asset | Debit | Credit |
| Expense / drawings | Debit | Credit |
| Liability | Credit | Debit |
| Capital / revenue | Credit | Debit |

Both systems must produce the same entry. Use whichever is faster, then verify with the other.

## Journal format

```text
Date | Particulars | L.F. | Debit (₹) | Credit (₹)
```

A conventional entry:

```text
2025 Apr 1  Cash A/c                         Dr   5,00,000
                 To Capital A/c                        5,00,000
            (Business started with cash)
```

Rules of presentation that carry marks:

1. The debited account is written first with **Dr**.
2. The credited account is indented and begins with **To** (except in some institutions' conventions, but NCERT uses "To").
3. The narration, in brackets, explains the entry.
4. Amounts are written in the two separate money columns, never combined.

## Worked set of entries

Transactions of a trader in April 2025:

```text
Apr 1  Started business with cash ₹2,00,000
Apr 3  Opened a bank account by depositing ₹1,20,000
Apr 5  Bought goods for cash ₹30,000
Apr 8  Sold goods for cash ₹45,000
Apr 10 Bought furniture from Manish on credit ₹25,000
Apr 12 Paid rent ₹8,000 by cheque
Apr 15 Sold goods to Priya on credit ₹60,000
Apr 18 Received ₹20,000 from Priya
Apr 22 Paid Manish ₹15,000 by cheque
Apr 25 Withdrew ₹5,000 from bank for office use
Apr 28 Paid salaries ₹12,000
Apr 30 Bought goods from Karan on credit ₹40,000
```

Selected entries:

```text
Apr 3   Bank A/c                             Dr  1,20,000
              To Cash A/c                            1,20,000
        (Cash deposited into bank)

Apr 15  Priya A/c                            Dr     60,000
              To Sales A/c                           60,000
        (Goods sold on credit)

Apr 18  Cash A/c                             Dr     20,000
              To Priya A/c                           20,000
        (Amount received from a debtor)

Apr 30  Purchases A/c                        Dr     40,000
              To Karan A/c                           40,000
        (Goods purchased on credit)
```

## Compound entries

When several accounts are involved in one transaction, combine them:

Bought goods ₹40,000, paid ₹10,000 cash and the balance on credit from Karan:

```text
Purchases A/c            Dr  40,000
      To Cash A/c               10,000
      To Karan A/c              30,000
```

Or: paid ₹18,000 to Mohan in full settlement of his ₹20,000 claim:

```text
Mohan A/c                Dr  20,000
      To Cash A/c               18,000
      To Discount Received A/c   2,000
```

The compound form is acceptable in exams and faster, provided each line is correct.

## Comparing a bank account and cash account

A deposit into the bank debits Bank and credits Cash. A withdrawal for office use reverses it. Both are asset accounts, so the modern rule (increase = debit) applies to each separately.

## Common mistakes

- Writing "To Cash" as the debit line. Cash paid is credited.
- Recording a credit sale and its collection as one entry when they happen on different dates. Each event is its own transaction.
- Debiting purchases for furniture bought for office use. Furniture is an asset.
- Forgetting the narration, which is a marked element in CBSE papers.

## Summary

Use the traditional rules by account type or the modern rules by increase/decrease; both give one debit and one credit of equal amount. Write the journal with dates, particulars, Dr/Cr, amounts and a narration. Combine related accounts into compound entries.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "CBSE Academic — sample papers and marking schemes",
                    "url": "https://cbseacademic.nic.in/",
                    "resource_type": "syllabus",
                },
            ],
            "exercises": [],
        },
        {
            "slug": "journalising-with-gst",
            "title": "Journalising with GST",
            "description": (
                "Intra-state and inter-state entries, input and output tax, and the "
                "monthly set-off that decides how much cash actually leaves."
            ),
            "difficulty": "intermediate",
            "minutes": 65,
            "tags": ["gst", "journal", "cgst", "sgst", "igst"],
            "objectives": [
                "Pass journal entries with CGST, SGST and IGST",
                "Distinguish input tax from output tax",
                "Compute net GST payable after set-off",
            ],
            "content": r'''# Journalising with GST

GST is levied on the supply of goods and services. The rate depends on the goods; the split depends on *where* the buyer is.

- **Intra-state supply** (buyer and seller in the same state): CGST + SGST, each at half the total rate.
- **Inter-state supply**: IGST at the full rate.

## Purchases with GST

Bought goods from a supplier in the same state for ₹50,000, GST 12% (CGST 6% + SGST 6%), paid by cheque.

```text
Purchases A/c               Dr  50,000
Input CGST A/c              Dr   3,000
Input SGST A/c              Dr   3,000
        To Bank A/c                 56,000
```

The tax is an **asset** (input tax credit), not an expense.

## Sales with GST

Sold goods in the same state for ₹80,000, GST 12%, received by cheque.

```text
Bank A/c                    Dr  89,600
        To Sales A/c                80,000
        To Output CGST A/c           4,800
        To Output SGST A/c           4,800
```

## Set-off and payment

```text
Output CGST 4,800 - Input CGST 3,000 = 1,800 payable
Output SGST 4,800 - Input SGST 3,000 = 1,800 payable
Total cash paid to government          = 3,600
```

Entry for payment:

```text
Output CGST A/c             Dr   4,800
Output SGST A/c             Dr   4,800
        To Input CGST A/c            3,000
        To Input SGST A/c            3,000
        To Bank A/c                  3,600
```

## Inter-state

Bought goods from another state for ₹40,000, IGST 12%:

```text
Purchases A/c               Dr  40,000
Input IGST A/c              Dr   4,800
        To Creditor A/c             44,800
```

IGST credit can be set off against IGST, then against CGST and SGST in the prescribed order.

## If input exceeds output

Output GST ₹5,000, input GST ₹6,500. Nothing is paid this month; the ₹1,500 balance is a **GST credit carried forward**, shown as an asset. It is never treated as income.

## Worked question

Goods purchased for ₹40,000 attract CGST 6% and SGST 6%, paid immediately. What is the total amount paid?

```text
Base 40,000
CGST 6% = 2,400
SGST 6% = 2,400
Total = 44,800
```

The ₹4,800 is not an expense: it is input tax credit recoverable against future output tax.

## Discounts inside GST entries

Trade discount is deducted before GST is computed. Cash discount does not reduce GST, because GST is charged on the invoice value.

Example: list price ₹20,000, trade discount 10%, GST 18%.

```text
Taxable value = 20,000 - 2,000 = 18,000
GST 18%       = 3,240
Invoice value = 21,240
```

## Common mistakes

- Debiting an expense account for GST paid on purchases.
- Charging CGST and SGST on an inter-state supply.
- Computing GST before deducting trade discount.
- Showing a GST credit balance as a liability.

## Summary

Input GST is a recoverable asset; output GST is a liability; the difference is paid in cash or carried forward. Intra-state uses CGST and SGST, inter-state uses IGST. Trade discount reduces the taxable value; cash discount does not.
''',
            "resources": [
                {
                    "title": "CBIC — GST rates and rules",
                    "url": "https://cbic-gst.gov.in/",
                    "resource_type": "reference",
                },
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
            ],
            "exercises": [
                {
                    "title": "Amount payable with CGST and SGST",
                    "description": "Compute the invoice total when goods attract both central and state GST.",
                    "instructions": (
                        "Goods are purchased for ₹40,000 and attract CGST 6% and SGST "
                        "6%. The supplier is paid immediately. What total amount is paid?"
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "Base = 40,000\nCGST = 6% of base\nSGST = 6% of base\nTotal = ?\n",
                    "solution": "40,000 + 2,400 + 2,400 = ₹44,800",
                    "tests": "",
                    "answer_spec": {
                        "value": 44800,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Total amount paid",
                        "decimals": 0,
                    },
                    "hints": [
                        "CGST and SGST each apply to the taxable value of ₹40,000.",
                        "Add both taxes to the base amount.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["gst", "cgst", "sgst"],
                },
                {
                    "title": "GST payable after set-off",
                    "description": "Use input credit against output tax to find the cash payment.",
                    "instructions": (
                        "Output CGST ₹4,800 and output SGST ₹4,800. Input CGST ₹3,000 "
                        "and input SGST ₹3,000. Compute the total GST paid in cash after "
                        "set-off."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "CGST payable = 4,800 - 3,000\nSGST payable = 4,800 - 3,000\nCash paid = ?\n",
                    "solution": "1,800 + 1,800 = ₹3,600 paid in cash",
                    "tests": "",
                    "answer_spec": {
                        "value": 3600,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "GST paid in cash",
                        "decimals": 0,
                    },
                    "hints": [
                        "Set off input CGST only against output CGST in this example.",
                        "Add the two balances payable.",
                    ],
                    "points": 10,
                    "minutes": 10,
                    "tags": ["gst", "set-off"],
                },
            ],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 3 Assessment — Recording of Transactions I",
        "description": "Equation analysis, debit and credit rules, journal and GST entries.",
        "passing_score": 70,
        "questions": [
            {
                "content": "A debit note is issued when:",
                "options": [
                    ("Goods are returned to a supplier", True),
                    ("A customer returns goods to us", False),
                    ("Cash is deposited into the bank", False),
                    ("A bad debt is written off", False),
                ],
                "explanation": "The buyer issues a debit note to the supplier to reduce the amount payable for goods returned.",
            },
            {
                "content": "Cash withdrawn from the bank for office use is recorded as:",
                "options": [
                    ("Cash A/c Dr; Bank A/c Cr", True),
                    ("Bank A/c Dr; Cash A/c Cr", False),
                    ("Drawings A/c Dr; Bank A/c Cr", False),
                    ("Cash A/c Dr; Capital A/c Cr", False),
                ],
                "explanation": "Cash comes into the office and the bank balance falls; both are asset accounts.",
            },
            {
                "content": "Which rule applies to a nominal account?",
                "options": [
                    ("Debit expenses and losses, credit incomes and gains", True),
                    ("Debit the receiver, credit the giver", False),
                    ("Debit what comes in, credit what goes out", False),
                    ("Debit increases in liabilities", False),
                ],
                "explanation": "Nominal accounts record expenses, losses, incomes and gains; the traditional rule debits expenses and losses.",
            },
            {
                "content": "Goods sold for ₹30,000 with IGST 12% to a buyer in another state. The entry credits Output IGST with:",
                "options": [
                    ("₹3,600", True),
                    ("₹1,800", False),
                    ("₹33,600", False),
                    ("₹2,400", False),
                ],
                "explanation": "IGST is charged at the full rate on the taxable value: ₹30,000 × 12% = ₹3,600.",
            },
            {
                "content": "Paid ₹9,500 to a creditor in full settlement of ₹10,000. The ₹500 is:",
                "options": [
                    ("Discount received, credited", True),
                    ("Discount allowed, debited", False),
                    ("An expense, debited", False),
                    ("A drawing", False),
                ],
                "explanation": "The ₹500 saved on settlement is income to the business and is credited to Discount Received.",
            },
            {
                "content": "A business has cash ₹80,000, stock ₹70,000, furniture ₹1,00,000 and creditors ₹50,000. Capital is:",
                "options": [
                    ("₹2,00,000", True),
                    ("₹1,50,000", False),
                    ("₹3,00,000", False),
                    ("₹1,20,000", False),
                ],
                "explanation": "Assets ₹2,50,000 less liabilities ₹50,000 = capital ₹2,00,000.",
            },
        ],
    },
    "projects": [
        {
            "title": "Project — Journal, Ledger and Trial Balance of a Small Business",
            "description": (
                "Choose a small real business you can talk to — a stationery shop, a "
                "tailor, a canteen. Record one month of its transactions from source "
                "documents, post to the ledger and prove the books with a trial balance."
            ),
            "requirements": (
                "1. Describe the business, its owner, goods and scale (150–250 words).\n"
                "2. Collect at least 20 transactions for one month with supporting "
                "documents or a signed statement from the owner.\n"
                "3. Journalise every transaction with narration, including at least one "
                "compound entry and one GST entry if the business is registered.\n"
                "4. Post to ledger accounts and balance each account with balance c/d and b/d.\n"
                "5. Prepare a trial balance and state whether it agrees.\n"
                "6. Add a one-page reflection: the three entries you found hardest and why."
            ),
            "difficulty": "medium",
            "is_capstone": False,
            "estimated_duration_hours": 10,
            "skill_tags": ["journal", "ledger", "trial-balance", "project"],
            "starter_files": {
                "README.md": (
                    "Use this workbook for Project 1. Keep a rough book for entries, "
                    "then transfer to fair only after the trial balance agrees."
                ),
                "transactions.csv": "date,description,amount,document\n",
            },
            "rubric": [
                {"criterion": "Business description and source documents", "points": 15},
                {"criterion": "Journal entries complete and narrated", "points": 30},
                {"criterion": "Ledger posting and balancing", "points": 25},
                {"criterion": "Trial balance agreement", "points": 20},
                {"criterion": "Reflection and presentation", "points": 10},
            ],
        }
    ],
}
