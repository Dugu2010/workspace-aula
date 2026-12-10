"""Module 4 — Recording of Transactions II: ledger, books, cash book."""

MODULE = {
    "slug": "recording-transactions-ledger-books",
    "title": "Recording of Transactions — II",
    "description": (
        "The journal is only the first record. Post to the ledger, organise repetitive "
        "entries into subsidiary books, and control cash and bank through the cash book."
    ),
    "objectives": [
        "Post journal entries to ledger accounts and balance them",
        "Prepare purchase, sales, return books and journal proper",
        "Maintain simple, double-column and triple-column cash books",
        "Use an imprest system of petty cash",
    ],
    "estimated_duration_minutes": 270,
    "lessons": [
        {
            "slug": "ledger-posting-and-balancing",
            "title": "Ledger Posting and Balancing",
            "description": (
                "Turn a chronological journal into account-wise history, then work out "
                "each balance the way an examiner expects."
            ),
            "difficulty": "beginner",
            "minutes": 80,
            "tags": ["ledger", "posting", "balancing", "t-account"],
            "objectives": [
                "Explain the purpose of the ledger",
                "Post journal entries to the correct sides of ledger accounts",
                "Balance an account and state whether it is debit or credit",
            ],
            "content": r'''# Ledger Posting and Balancing

The journal is chronological: it answers "what happened, in order?". The **ledger** is analytical: it answers "what is the position of this account?". Posting is the transfer of journal entries into ledger accounts.

## Format of a ledger account

```text
Dr                                Cash A/c                               Cr
Date     Particulars    J.F.  Amount | Date     Particulars    J.F.  Amount
```

Every journal entry produces two postings: the debit to the left side of the debited account, the credit to the right side of the credited account. The narration is not repeated; the journal folio (J.F.) links back.

## Worked example

Journal for April:

```text
Apr 1  Cash A/c                  Dr  1,00,000
              To Capital A/c              1,00,000

Apr 4  Purchases A/c             Dr     40,000
              To Cash A/c                   40,000

Apr 9  Cash A/c                  Dr     55,000
              To Sales A/c                 55,000

Apr 15 Rent A/c                  Dr      6,000
              To Cash A/c                   6,000

Apr 20 Furniture A/c             Dr     30,000
              To Cash A/c                  30,000
```

Cash account:

```text
Dr Cash A/c                                                    Cr
Apr 1  To Capital       1,00,000 | Apr 4  By Purchases          40,000
Apr 9  To Sales           55,000 | Apr 15 By Rent                6,000
                                 | Apr 20 By Furniture          30,000
                                 | Apr 30 By Balance c/d        79,000
        Total           1,55,000 |        Total               1,55,000
May 1  To Balance b/d     79,000 |
```

Balancing procedure:

1. Add both sides.
2. Insert the difference on the smaller side as **Balance c/d** so both sides agree.
3. Bring that balance down on the opposite side on the first day of the next period as **Balance b/d**.

Here the debit total exceeds credit by ₹79,000, so the balance carried down is written on the credit side; the account has a **debit balance** of ₹79,000. Cash is an asset, so a debit balance is expected.

## Which balance is normal?

| Account | Normal balance |
|---|---|
| Assets (cash, bank, stock, furniture, debtors) | Debit |
| Expenses and losses | Debit |
| Drawings | Debit |
| Liabilities (creditors, loans) | Credit |
| Capital | Credit |
| Revenue (sales, interest received) | Credit |

An asset with a credit balance is not automatically wrong — a bank account can be overdrawn — but it always deserves a check.

## Posting a compound entry

Purchases ₹40,000, paid ₹10,000 cash, balance to Karan:

```text
Purchases A/c    Dr 40,000   → debit side of Purchases
Cash A/c         Cr 10,000   → credit side of Cash
Karan A/c        Cr 30,000   → credit side of Karan
```

Each line is posted separately; the entry's equality guarantees the ledger stays in balance.

## Ledger versus journal

- Journal = book of original entry, chronological, with narration.
- Ledger = book of final entry, account-wise, with balances.
- A trial balance is then drawn from ledger balances (Module 6).

## Common mistakes

- Posting the credit side of an entry to the debit side of the ledger account.
- Writing the narration in the ledger instead of the J.F. reference.
- Balancing an account before posting every entry for the period.
- Forgetting the opening balance brought down in the next period.

## Summary

Posting transfers each journal line to the correct side of its ledger account. Balance an account by equalising both sides with balance c/d, then bring the balance b/d forward. Assets and expenses normally carry debit balances; liabilities, capital and revenue carry credit balances.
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
            "slug": "subsidiary-books",
            "title": "Subsidiary Books",
            "description": (
                "Why a business does not journalise every credit sale, and how the "
                "purchase, sales and return books replace hundreds of entries."
            ),
            "difficulty": "intermediate",
            "minutes": 80,
            "tags": ["subsidiary-books", "purchase-book", "sales-book", "journal-proper"],
            "objectives": [
                "Explain the advantages of subdividing the journal",
                "Prepare purchase, sales, purchase return and sales return books",
                "Identify transactions that belong in the journal proper",
                "Post the monthly totals to the ledger",
            ],
            "content": r'''# Subsidiary Books

A business with 400 credit sales a month would drown in journal entries. Subdividing the journal into **subsidiary books** (also called books of original entry) groups similar transactions, saves time, and allows different clerks to work in parallel.

## The usual set

| Book | Records |
|---|---|
| Cash book | All cash and bank receipts and payments |
| Purchase book | Credit purchases of goods only |
| Sales book | Credit sales of goods only |
| Purchase return book | Goods returned to suppliers |
| Sales return book | Goods returned by customers |
| Bills receivable / payable books | Bills drawn and accepted |
| Journal proper | Everything else |

**Cash transactions never enter the purchase or sales book.** Cash purchases go to the cash book and are posted to the purchases account. **Asset purchases on credit** also stay out of the purchase book; they go to the journal proper.

## Purchase book

Format: date, supplier, invoice number, L.F., details, amount.

```text
2025 Apr  5  Mohan Traders, invoice 214      18,000
Apr 12  Sunrise Supplies, invoice 87         25,000
Apr 20  Mohan Traders, invoice 231           9,500
                                   Total    52,500
```

Posting: each supplier is credited individually; the monthly total ₹52,500 is debited to Purchases A/c once, at month end. That single posting is the efficiency gain.

Trade discount is deducted in the book; the amount recorded is the net invoice value. Cash discount is irrelevant here because no payment occurs at the time of a credit purchase.

## Sales book

```text
Apr  3  Priya & Co.                           30,000
Apr 16  Rahul Stores                          42,000
Apr 28  Priya & Co.                           18,000
                         Total                90,000
```

Posting: each customer debited individually; Sales A/c credited with the total at month end.

## Return books

- **Purchase return (return outwards)**: goods sent back to a supplier. Supplier's account is debited; the total is credited to Purchase Return A/c.
- **Sales return (return inwards)**: goods returned by a customer. Customer's account is credited; the total is debited to Sales Return A/c.

Both reduce the gross figure: purchase returns reduce purchases, sales returns reduce sales.

## Journal proper

Used for transactions that fit no specialised book:

- opening entries (assets, liabilities and capital brought forward),
- credit purchase or sale of assets (furniture, machinery, vehicles),
- goods withdrawn by the owner for personal use,
- goods distributed as free samples or charity,
- bad debts written off,
- rectification entries,
- adjusting and closing entries.

## Worked identification

Classify each:

| Transaction | Book |
|---|---|
| Sold goods on credit to Anil ₹15,000 | Sales book |
| Bought office computer on credit ₹45,000 | Journal proper |
| Returned goods to Mohan ₹2,000 | Purchase return book |
| Bought goods for cash ₹6,000 | Cash book |
| Anil returned goods ₹1,500 | Sales return book |
| Proprietor took goods for family use ₹3,000 | Journal proper (drawings) |

The rule of thumb: **goods + credit + routine → purchase/sales book**; anything else → journal proper.

## Posting totals: a caution

Only the *monthly total* of a specialised book is posted to the nominal account (Purchases, Sales, Returns). The individual entries are posted to personal accounts daily. Posting both the individual entries and the total to the nominal account double-counts the amount — a classic exam error.

## Common mistakes

- Recording a credit purchase of machinery in the purchase book.
- Deducting cash discount inside the sales book.
- Posting individual credit sales to the Sales account as well as the monthly total.
- Mixing a credit sale with the customer's later payment in the same book.

## Summary

Subsidiary books group routine transactions. Purchase and sales books hold only credit transactions in goods; returns have their own books; everything else goes to the journal proper. Individual personal accounts are posted as they occur, nominal accounts from the monthly total.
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
            "slug": "cash-book-and-petty-cash",
            "title": "Cash Book and Petty Cash",
            "description": (
                "Single, double and triple column cash books, contra entries, and the "
                "imprest system that keeps small payments under control."
            ),
            "difficulty": "intermediate",
            "minutes": 80,
            "tags": ["cash-book", "bank-column", "contra-entry", "petty-cash"],
            "objectives": [
                "Prepare a simple cash book and balance it",
                "Record discount and bank columns in a triple-column cash book",
                "Identify and treat contra entries",
                "Operate an imprest petty cash book",
            ],
            "content": r'''# Cash Book and Petty Cash

The cash book is both a journal (it records original transactions) and a ledger (it is the cash account). Receipts go on the debit side, payments on the credit side.

## Simple cash book

```text
Dr Cash Book                                                    Cr
Date  Particulars        ₹   | Date  Particulars              ₹
Apr 1 To Balance b/d  25,000 | Apr 5  By Purchases          22,000
Apr 8 To Sales        40,000 | Apr 12 By Rent                8,000
Apr 15 To Debtors     18,000 | Apr 20 By Salaries           26,000
                             | Apr 30 By Balance c/d        27,000
        Total         83,000 |        Total                 83,000
May 1 To Balance b/d  27,000 |
```

A cash book always has a debit balance (cash in hand cannot be negative).

## Double-column cash book

Adds a **bank** column beside cash. Each column is balanced separately. Discount columns may also be added, producing a triple-column book. Note that the discount columns are **not** balanced — they are memorandum totals posted to Discount Allowed (Dr) and Discount Received (Cr).

## Contra entries

A transaction between cash and bank affects the same book twice. It is marked **C** in the L.F. column and is *not* posted to the ledger, because both effects are already inside the cash book.

- Deposited cash into bank: debit Bank column, credit Cash column.
- Withdrew cash for office use: debit Cash column, credit Bank column.

## Triple-column worked example

Opening balances: cash ₹20,000; bank ₹60,000.

```text
Apr  2  Cash sales                          30,000
Apr  5  Deposited into bank                 40,000       C
Apr  8  Paid rent by cheque                 12,000
Apr 12  Received cheque from debtor in full
        settlement of ₹16,000 (discount 1,000) 15,000
Apr 18  Paid creditor ₹25,000 by cheque,
        discount received ₹1,000            25,000
```

Bank column:

```text
Dr side: opening 60,000 + deposit 40,000 + debtor's cheque 15,000 = 1,15,000
Cr side: rent 12,000 + creditor 25,000 + balance c/d 78,000      = 1,15,000
Closing bank balance = ₹78,000 (debit)
```

Cash column:

```text
Dr: opening 20,000 + sales 30,000 = 50,000
Cr: deposit 40,000 + balance c/d 10,000 = 50,000
Closing cash = ₹10,000
```

Discount columns: discount allowed ₹1,000 (debit side), discount received ₹1,000 (credit side). They are posted separately, and coincidentally equal here.

## Bank overdraft

If the bank column's credit side exceeds the debit side, the balance is a **credit balance** shown as "By Balance b/d" on the credit side next period. That is a bank overdraft — a current liability, not negative cash.

## Petty cash book (imprest system)

Small payments (postage, tea, stationery) would clutter the main cash book. The cashier advances a fixed **float** — say ₹5,000 — to the petty cashier. At the end of the period, the petty cashier submits vouchers for what was spent, and the cashier reimburses exactly that amount, restoring the float.

```text
Float                5,000
Spent (vouchers)     3,240
Cash remaining       1,760
Reimbursement        3,240  → float back to 5,000
```

Advantages: control through a fixed maximum, simple verification, and only one summary entry in the main cash book each period.

## Common mistakes

- Balancing the discount columns like cash columns.
- Posting contra entries to the ledger (double counting).
- Treating an overdrawn bank column as an error rather than a credit balance.
- Recording a cheque received on the date it is deposited when the question dates it later; use the date given.

## Summary

Receipts debit the cash book, payments credit it. Separate columns are balanced separately; discount columns are memorandum. Contra entries stay inside the cash book. Petty cash under the imprest system is restored to a fixed float after each reimbursement.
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
                    "title": "Closing cash balance",
                    "description": "Balance a simple cash book from receipts and payments.",
                    "instructions": (
                        "Opening cash ₹25,000. Receipts during the month ₹1,20,000. "
                        "Payments during the month ₹95,000. Compute the closing cash "
                        "balance."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "Opening 25,000\n+ Receipts 1,20,000\n- Payments 95,000\n= ?\n",
                    "solution": "25,000 + 1,20,000 - 95,000 = ₹50,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 50000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Closing cash balance",
                        "decimals": 0,
                    },
                    "hints": [
                        "Receipts are added to the debit side, payments to the credit side.",
                        "A cash book can never have a credit balance.",
                    ],
                    "points": 10,
                    "minutes": 6,
                    "tags": ["cash-book", "balancing"],
                },
                {
                    "title": "Closing bank balance in a triple-column cash book",
                    "description": "Track contra entries, cheques and discounts across the bank column.",
                    "instructions": (
                        "Opening bank balance ₹60,000. Deposited cash ₹40,000. Paid rent "
                        "by cheque ₹12,000. Received a cheque of ₹15,000 from a debtor in "
                        "full settlement of ₹16,000. Paid a creditor ₹25,000 by cheque, "
                        "receiving a discount of ₹1,000. Find the closing bank balance."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "hard",
                    "language": "accounting",
                    "starter": "Opening bank 60,000\n+ Deposit 40,000\n+ Cheque from debtor 15,000\n- Rent 12,000\n- Creditor 25,000\n= ?\n",
                    "solution": "60,000 + 40,000 + 15,000 - 12,000 - 25,000 = ₹78,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 78000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Closing bank balance",
                        "decimals": 0,
                    },
                    "hints": [
                        "The deposit into the bank is a contra entry and increases the bank column.",
                        "Discount received does not change the bank column; only the cheque amount does.",
                    ],
                    "points": 15,
                    "minutes": 12,
                    "tags": ["cash-book", "bank", "contra"],
                },
                {
                    "title": "Total of the trial balance",
                    "description": "Add up a balanced list of ledger balances.",
                    "instructions": (
                        "Ledger balances: Cash ₹25,000; Bank ₹75,000; Stock ₹60,000; "
                        "Furniture ₹90,000; Debtors ₹50,000; Purchases ₹1,50,000; Rent "
                        "₹20,000; Salaries ₹30,000; Capital ₹2,50,000; Creditors ₹60,000; "
                        "Bank loan ₹90,000; Sales ₹1,00,000. Find the total of the trial "
                        "balance (the total of either column)."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "medium",
                    "language": "accounting",
                    "starter": "Add all debit balances, then confirm with the credit balances.\nTotal = ?\n",
                    "solution": "Debit total = Credit total = ₹5,00,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 500000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Trial balance total",
                        "decimals": 0,
                    },
                    "hints": [
                        "Assets, expenses, purchases and drawings are debit balances.",
                        "Capital, liabilities and sales are credit balances.",
                    ],
                    "points": 10,
                    "minutes": 12,
                    "tags": ["trial-balance"],
                },
            ],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 4 Assessment — Ledger, Books and Cash Book",
        "description": "Posting, balancing, subsidiary-book classification and the cash book.",
        "passing_score": 70,
        "questions": [
            {
                "content": "Which transaction is recorded in the journal proper?",
                "options": [
                    ("Credit purchase of furniture for the office", True),
                    ("Credit sale of goods to a customer", False),
                    ("Cash paid for stationery", False),
                    ("Goods returned by a customer", False),
                ],
                "explanation": "Credit purchase of an asset is not a routine goods transaction, so it goes to the journal proper.",
            },
            {
                "content": "The monthly total of the sales book is posted to:",
                "options": [
                    ("The credit side of the Sales account", True),
                    ("The debit side of the Sales account", False),
                    ("Each customer's account", False),
                    ("The cash book", False),
                ],
                "explanation": "Individual customers are debited daily; the Sales account is credited with the monthly total only.",
            },
            {
                "content": "Cash deposited into the bank is:",
                "options": [
                    ("A contra entry: Bank column Dr, Cash column Cr", True),
                    ("Posted to the Bank account only", False),
                    ("A cash receipt with no bank effect", False),
                    ("An entry in the journal proper", False),
                ],
                "explanation": "Both effects are inside the cash book, so the entry is marked C and needs no ledger posting.",
            },
            {
                "content": "Discount columns in a triple-column cash book are:",
                "options": [
                    ("Totalled but not balanced", True),
                    ("Balanced like the cash column", False),
                    ("Ignored completely", False),
                    ("Carried forward as an opening balance", False),
                ],
                "explanation": "Discount columns are memorandum columns; their totals are posted to Discount Allowed and Discount Received.",
            },
            {
                "content": "Under the imprest system, the petty cashier is reimbursed:",
                "options": [
                    ("The exact amount spent, restoring the fixed float", True),
                    ("A fixed salary equal to the float", False),
                    ("Only half of the amount spent", False),
                    ("Nothing until the float is exhausted twice", False),
                ],
                "explanation": "Reimbursement equals vouchers spent so the float returns to its original amount.",
            },
            {
                "content": "A ledger account has debit total ₹1,55,000 and credit total ₹76,000 before balancing. The balance is:",
                "options": [
                    ("₹79,000 debit", True),
                    ("₹79,000 credit", False),
                    ("₹2,31,000 debit", False),
                    ("₹76,000 credit", False),
                ],
                "explanation": "The difference ₹79,000 is placed on the credit side as balance c/d, so the account carries a debit balance.",
            },
        ],
    },
    "projects": [],
}
