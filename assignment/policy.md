# Brightline finance policy (the rules your code must enforce)

These are the company's rules. In your solution they live in **plain code**, like `bill()` in CineBook:
the model may explain a rule, but code decides every amount, limit and approval.

All amounts are in rupees (₹) and before GST, unless a rule says otherwise. "Today" is **17 Dec 2026**.

## 1. Expense claims

### Limits by category and grade

| Category | What it covers | L1–L2 | L3–L4 | L5 |
|---|---|---|---|---|
| `travel_local` | cab, auto, metro in the city | ₹1,500 a day | ₹3,000 a day | no limit |
| `travel_outstation` | flight or train to another city | economy only, needs a `trip_id` | same | same |
| `hotel` | per night (`amount ÷ nights`) | ₹4,000 a night | ₹6,500 a night | ₹9,000 a night |
| `meals` | your own meals on a work day | ₹800 a day | ₹1,200 a day | ₹1,500 a day |
| `client_meal` | a meal with a client: the `client` name is required | ₹5,000 a claim | ₹5,000 a claim | ₹8,000 a claim |
| `internet_phone` | home internet or phone | ₹1,000 a month | ₹1,000 a month | ₹1,500 a month |
| `office_supplies` | small items | ₹3,000 a claim | ₹3,000 a claim | ₹3,000 a claim |
| `other` | anything else | needs a description, always needs the department head | same | same |

- **Over the limit:** the claim can be approved **only up to the limit** (a partial approval), unless the
  department head overrides it and writes a reason.
- **Office supplies over ₹3,000** are not a claim: they must be bought through a vendor with a purchase order.
- **Business or first class** travel is not allowed without the CEO's written approval.
- **Alcohol is never reimbursed.** A bill that includes alcohol goes to a person for review.

### Checks on every claim

1. **Receipt:** required for any claim **over ₹500**.
2. **On time:** submitted within **30 days** of the expense date; later claims are rejected.
3. **No duplicates:** same employee, date, category and amount as another claim means a duplicate.
4. **Outstation trips** need a pre-approved `trip_id`.

### Who approves a claim

| Claim amount (after any partial cut) | Approvers, in order |
|---|---|
| up to ₹5,000 | the employee's manager |
| ₹5,001 to ₹25,000 | manager, then the department head |
| over ₹25,000 | manager, then the department head, then the CFO |

- `client_meal` and `other` always need the department head, whatever the amount.
- **Nobody approves their own claim.** If an approver would be the claimant, the claim goes to that
  person's manager instead.
- If the manager **is** the department head, one approval covers both steps.

Approved claims are paid in the **weekly payout every Friday** (next one: 18 Dec 2026).

## 2. Vendor invoices

### Checks before an invoice can be approved

1. **Purchase order:** every invoice needs a `po_number`. No PO means the invoice is put on hold.
2. **Match:** the invoice amount must be within **2%** of the PO amount; otherwise it is put on hold.
3. **GST:** the invoice's GST rate must equal the vendor's registered `gst_rate`; otherwise the invoice is returned to the vendor.
4. **Bank details:** if the vendor changed bank details in the last **30 days** (`bank_changed_on`), payment is
   **blocked** until Finance confirms the change by phone. (This is the most common invoice fraud.)

### Who approves an invoice (amount before GST)

| Invoice amount | Approvers, in order |
|---|---|
| up to ₹50,000 | the department head |
| ₹50,001 to ₹5,00,000 | department head, then the CFO |
| over ₹5,00,000 | department head, then the CFO, then the CEO |

### Payment terms

- `net 30` means the invoice is due 30 days after the invoice date (the `due_date` is already worked out for you).
- `2/10 net 30` means **2% off the amount before GST** if it's paid within **10 days** of the invoice date.
- **Late fee:** 1.5% of the total including GST for each month, or part of a month, after the due date.

## 3. Budgets

- Each department has a **Q3 budget** (Oct to Dec). `spent_to_date` covers 1 Oct to 30 Nov.
- **Committed** = `spent_to_date` + every approved or pending claim and invoice in December (before GST).
- At **90%** committed, the department head gets a warning.
- An item that takes a department **over 100%** also needs the **CFO's** approval, even if its amount alone wouldn't.

## 4. Who can see what

| Person | Can see |
|---|---|
| Employee | their own claims |
| Manager | their own claims and those of the people who report to them |
| Department head | everything in their department, including its budget and invoices |
| Finance (`fin` department) and the CEO | everything |
