"""Module 1 — Introduction to Accounting (NCERT Chapter 1)."""

MODULE = {
    "slug": "introduction-to-accounting",
    "title": "Introduction to Accounting",
    "description": (
        "Start with the purpose: who needs financial information, what questions "
        "they ask, and the vocabulary you will use for the rest of the course."
    ),
    "objectives": [
        "State the meaning and objectives of accounting",
        "Identify internal and external users of accounting information",
        "Distinguish book-keeping, accounting and accountancy",
        "Use the basic accounting terms correctly in sentences",
    ],
    "estimated_duration_minutes": 150,
    "lessons": [
        {
            "slug": "meaning-objectives-and-users-of-accounting",
            "title": "Meaning, Objectives and Users of Accounting",
            "description": (
                "Why every business keeps books, what the books are expected to "
                "tell each reader, and the qualities that make a report trustworthy."
            ),
            "difficulty": "beginner",
            "minutes": 55,
            "tags": ["accounting", "users-of-accounts", "book-keeping", "basics"],
            "objectives": [
                "Define accounting and explain its three activities",
                "List the objectives of accounting",
                "Classify users as internal or external and name their questions",
                "State the qualitative characteristics of useful accounting information",
            ],
            "content": r'''# Meaning, Objectives and Users of Accounting

Accounting is the process of **identifying, recording, classifying, summarising, analysing, interpreting and communicating** financial information about a business so that the people who use that information can make decisions.

Notice the order. A transaction is first *identified* as one worth recording, then *recorded* in a journal, *classified* into ledger accounts, *summarised* in a trial balance and final accounts, and finally *communicated* through reports. If the last step fails, the first six are wasted.

## Why businesses need accounts

A business separates its money, goods and obligations into a system because memory does not scale. Consider a tea stall run by Meera:

- She buys 10 kg of tea leaves for ₹8,000 on credit.
- She sells tea during the week and receives ₹22,000 in cash.
- She pays ₹6,000 to the supplier and keeps the rest.

Without records she knows she "has some money" but cannot answer: Did I make a profit? How much do I still owe? Is the business growing? Accounting turns these into answerable questions.

## Objectives of accounting

1. **Maintain systematic records** — a permanent, comparable history of transactions.
2. **Ascertain profit or loss** — compare revenue earned with the expenses incurred to earn it.
3. **Ascertain financial position** — list what the business owns and owes on a date.
4. **Provide information to users** — owners, lenders, government and others.
5. **Assist decision making and control** — budgets, cost control, performance comparison.

## Who reads the accounts?

| User | Internal or external | The question they ask |
|---|---|---|
| Owner / proprietor | Internal | Did the business earn a profit this year? |
| Manager | Internal | Which product line is losing money? |
| Employee | Internal / external | Is the business stable enough to pay wages? |
| Bank (lender) | External | Can this business repay a loan with interest? |
| Supplier | External | Will this customer pay for goods bought on credit? |
| Investor | External | Is this business worth putting money into? |
| Government / GST authority | External | Is the correct tax being declared and paid? |

Each reader needs the *same* records for a *different* decision. That is why accounting follows shared rules — so a bank, an owner and a tax officer can all read the same report.

## Book-keeping, accounting and accountancy

- **Book-keeping** is the clerical stage: recording and classifying transactions. It is mechanical and can be delegated.
- **Accounting** includes book-keeping plus summarising, analysing, interpreting and communicating. It requires judgement.
- **Accountancy** is the widest term: the body of knowledge, the profession, and the practice.

> Book-keeping answers "what happened?". Accounting answers "what does it mean, and what should we do?".

## Qualitative characteristics

Accounting information is useful only when it is:

- **Reliable** — free from material error and bias, based on evidence such as invoices.
- **Relevant** — capable of changing a decision, and available in time to change it.
- **Understandable** — presented in a form the intended reader can follow.
- **Comparable** — consistent across years and across businesses so trends mean something.

## Worked mini-example

Meera's week, recorded simply:

```text
Cash received from sales              22,000
Cash paid to supplier                (6,000)
Cash left in the drawer               16,000
Tea leaves still in stock              ? (value of unsold stock)
Amount still owed to the supplier      ? (8,000 - 6,000 = 2,000)
```

Two numbers are still missing because the example has not yet introduced stock valuation. By the end of this course you will compute all four from a list of transactions.

## Common mistakes

- Thinking profit equals cash in hand. A business can hold cash and still make a loss.
- Recording only cash transactions. Credit purchases and credit sales are transactions too.
- Mixing the owner's personal spending with the business's. That is the separate-entity idea, covered next module.

## Check yourself

- Can you name the seven activities in the definition of accounting?
- Who is an internal user, and who is an external user?
- Why is comparability a quality, not a decoration?

## Summary

Accounting identifies, records, classifies, summarises, analyses, interprets and communicates financial information. Its objectives are systematic records, profit measurement, financial position, information for users, and help with decisions. Book-keeping is the recording stage; accounting adds interpretation and communication.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "CBSE Academic — Senior Secondary Curriculum",
                    "url": "https://cbseacademic.nic.in/",
                    "resource_type": "syllabus",
                },
            ],
            "exercises": [],
        },
        {
            "slug": "basic-accounting-terms",
            "title": "The Vocabulary: Basic Accounting Terms",
            "description": (
                "Capital, drawings, assets, liabilities, revenue, expense, goods, "
                "debtors, creditors and the two kinds of discount — used in full "
                "sentences, not just memorised."
            ),
            "difficulty": "beginner",
            "minutes": 50,
            "tags": ["accounting-terms", "capital", "assets", "liabilities"],
            "objectives": [
                "Define capital, drawings, assets and liabilities",
                "Distinguish fixed from current assets and long-term from current liabilities",
                "Explain purchases, sales, stock and goods in accounting usage",
                "Distinguish trade discount from cash discount",
            ],
            "content": r'''# The Vocabulary: Basic Accounting Terms

Accounting has a small technical vocabulary. Learn each term with an example and you will read any balance sheet in this course.

## Capital and drawings

**Capital** is the amount the owner invests in the business, plus profits kept in the business, minus losses and withdrawals. It is the owner's claim on the business.

**Drawings** are withdrawals by the owner for personal use — cash, goods, or even a business car used privately. Drawings reduce capital.

```text
Capital (1 April)        5,00,000
Add: Profit for the year   80,000
Less: Drawings            (30,000)
Capital (31 March)       5,50,000
```

## Assets

An **asset** is a resource the business owns or controls that is expected to give future benefit.

- **Non-current (fixed) assets** are held for use, not resale: machinery, furniture, buildings, vehicles.
- **Current assets** are expected to be converted into cash within a year: cash, bank balance, stock, debtors, bills receivable.
- **Tangible assets** have physical form (furniture). **Intangible assets** do not (goodwill, patents, trademarks).

## Liabilities

A **liability** is an obligation to pay or give something in future.

- **Long-term (non-current) liabilities**: bank loan repayable after more than a year, debentures.
- **Current liabilities**: creditors, bills payable, outstanding expenses, bank overdraft.

The relationship that ties capital, assets and liabilities together is the **accounting equation**:

```text
Assets = Liabilities + Capital
```

You will use it constantly in Module 3.

## Revenue, expense, expenditure and income

- **Revenue** is the inflow from normal business activity — sales of goods or services. It is recognised when earned, not only when cash arrives.
- **Expense** is the cost consumed in earning revenue — rent, wages, depreciation, electricity.
- **Expenditure** is any amount spent or payable. Not every expenditure is an expense: buying machinery is expenditure that becomes an asset.
- **Income** is revenue plus other gains, such as interest received or profit on sale of an asset.

## Purchases, sales, stock and goods

In accounting, **goods** means merchandise bought for resale.

- **Purchases** = goods bought for resale, not assets used in the business.
- **Sales** = goods sold in the normal course of business.
- **Stock (inventory)** = goods still held on a date: opening stock at the start of the period, closing stock at the end.

Buying furniture is *not* a purchase in this technical sense; it is acquisition of an asset. This distinction decides whether an amount enters the trading account or the balance sheet.

## Debtors and creditors

- A **debtor** owes money to the business because goods or services were sold on credit.
- A **creditor** is owed money by the business because goods or services were bought on credit.

The same business can be both, to different parties. Always name the party, not just "debtor".

## Discounts

- **Trade discount** is a reduction on the list price given at the time of sale, usually for quantity or trade status. It is deducted on the invoice and is *never* recorded separately.
- **Cash discount** is a reduction offered for early payment. It *is* recorded, as a discount allowed (an expense) or discount received (an income).

## Other terms you will meet

- **Voucher** — documentary evidence of a transaction (cash memo, invoice, receipt).
- **Bad debts** — amounts owed that have become irrecoverable; a loss.
- **Solvent** — able to pay debts as they fall due; the opposite is insolvent.
- **Gain** — an increase in equity from something outside normal operations, such as selling an old machine above book value.
- **Turnover** — total sales revenue for the period.

## Worked check

A trader has: cash ₹60,000; bank ₹1,40,000; stock ₹80,000; debtors ₹70,000; furniture ₹1,50,000; creditors ₹90,000; bank loan ₹1,00,000.

```text
Assets      = 60,000 + 1,40,000 + 80,000 + 70,000 + 1,50,000 = 5,00,000
Liabilities = 90,000 + 1,00,000                              = 1,90,000
Capital     = 5,00,000 - 1,90,000                            = 3,10,000
```

## Common mistakes

- Calling a cash discount "trade discount" (they are recorded differently).
- Treating drawings as an expense. Drawings are a reduction of capital.
- Calling a loan repayment an expense. Only the interest is an expense; the repayment reduces the liability.

## Summary

Capital is the owner's claim; drawings reduce it. Assets are resources; liabilities are obligations; Assets = Liabilities + Capital. Purchases and sales refer to goods for resale. Trade discounts are hidden in the invoice value; cash discounts are recorded.
''',
            "resources": [
                {
                    "title": "NCERT — Financial Accounting, Class XI, Part I",
                    "url": "https://ncert.nic.in/textbook.php",
                    "resource_type": "textbook",
                },
                {
                    "title": "ICAI — Accounting Standards and guidance",
                    "url": "https://www.icai.org/",
                    "resource_type": "reference",
                },
            ],
            "exercises": [
                {
                    "title": "Find capital from assets and liabilities",
                    "description": "Apply the accounting equation to a real balance sheet extract.",
                    "instructions": (
                        "A trader owns assets of ₹8,50,000 and owes liabilities of "
                        "₹3,20,000. Using Assets = Liabilities + Capital, find the "
                        "capital. Type the amount (for example 530000) and submit."
                    ),
                    "type": "numeric_answer",
                    "difficulty": "easy",
                    "language": "accounting",
                    "starter": "Assets = 8,50,000\nLiabilities = 3,20,000\nCapital = ?\n",
                    "solution": "Capital = Assets - Liabilities = 8,50,000 - 3,20,000 = ₹5,30,000",
                    "tests": "",
                    "answer_spec": {
                        "value": 530000,
                        "tolerance": 0,
                        "unit": "₹",
                        "label": "Capital",
                        "decimals": 0,
                    },
                    "hints": [
                        "The accounting equation can be rearranged: Capital = Assets - Liabilities.",
                        "Subtract ₹3,20,000 from ₹8,50,000.",
                    ],
                    "points": 10,
                    "minutes": 8,
                    "tags": ["accounting-equation", "capital"],
                }
            ],
            "quiz": None,
        },
    ],
    "quiz": {
        "title": "Module 1 Assessment — Introduction to Accounting",
        "description": "Six questions on purpose, users, vocabulary and the accounting equation.",
        "passing_score": 70,
        "questions": [
            {
                "content": "Which sequence correctly describes the accounting process?",
                "options": [
                    ("Identify, record, classify, summarise, communicate", True),
                    ("Record, identify, communicate, summarise, classify", False),
                    ("Classify, communicate, identify, record, summarise", False),
                    ("Summarise, record, identify, classify, communicate", False),
                ],
                "explanation": "Accounting begins with identifying a transaction and ends with communicating information to users.",
            },
            {
                "content": "A bank deciding whether to sanction a loan is:",
                "options": [
                    ("An external user of accounting information", True),
                    ("An internal user of accounting information", False),
                    ("A book-keeper of the business", False),
                    ("Not a user because it is not an owner", False),
                ],
                "explanation": "Lenders are external users: they rely on published accounts to assess repayment capacity.",
            },
            {
                "content": "Drawings by the owner:",
                "options": [
                    ("Reduce capital", True),
                    ("Are an expense in the profit and loss account", False),
                    ("Increase capital", False),
                    ("Are recorded as sales revenue", False),
                ],
                "explanation": "Drawings are withdrawals by the owner and reduce the owner's capital; they are not business expenses.",
            },
            {
                "content": "Which item is a current liability?",
                "options": [
                    ("Creditors for goods purchased on credit", True),
                    ("Machinery used in the factory", False),
                    ("Closing stock of goods", False),
                    ("Cash in hand", False),
                ],
                "explanation": "Creditors are payable within the operating cycle; machinery is a non-current asset and stock and cash are current assets.",
            },
            {
                "content": "A trade discount is:",
                "options": [
                    ("Deducted on the invoice and not recorded separately", True),
                    ("Always recorded as discount allowed", False),
                    ("An expense shown in the profit and loss account", False),
                    ("Given only for early payment", False),
                ],
                "explanation": "Trade discount reduces the invoice value. Only cash discount, given for early payment, is recorded separately.",
            },
            {
                "content": "Assets are ₹6,00,000 and capital is ₹2,50,000. Liabilities are:",
                "options": [
                    ("₹3,50,000", True),
                    ("₹8,50,000", False),
                    ("₹2,50,000", False),
                    ("₹6,00,000", False),
                ],
                "explanation": "Liabilities = Assets - Capital = ₹6,00,000 - ₹2,50,000 = ₹3,50,000.",
            },
        ],
    },
    "projects": [],
}
