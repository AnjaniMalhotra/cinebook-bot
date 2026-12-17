# How Brightline's finances work today (the "before" picture)

This is what an FDE finds on day one. Like CineBook's tech-stack slide, start by mapping it.

## The tools in use

| Job | Tool today | What goes wrong |
|---|---|---|
| Submitting an expense claim | A Google Form → one big Google Sheet; receipt photos sent by email | Receipts get lost; one in seven claims is sent back for a missing detail |
| Checking a claim against policy | The Finance team reads each row by hand against a PDF of the policy | Slow, and limits are applied differently by different people |
| Approving a claim | An email thread; the approver replies "Approved" | Approvals are lost in inboxes; nobody knows who is holding a claim |
| Vendor invoices | PDFs arrive in the `accounts@` mailbox and are typed into the accounting software | Typing errors; PO mismatches found after payment |
| Approving an invoice | A printed copy signed by the department head, then scanned | Early-payment discounts are missed; late fees are paid |
| Budgets | An Excel report emailed once a month, after month-end | Department heads find out they are over budget weeks too late |

## The numbers (last quarter)

- **11 days** on average from claim to reimbursement.
- **14%** of claims sent back at least once.
- **₹1.8 lakh** paid in late fees; **₹2.6 lakh** of early-payment discounts missed.
- The 3-person Finance team spends about **60%** of its time chasing approvals and missing details.
- One near-miss: a vendor's "new bank account" email was almost paid before someone phoned to check.

## The architecture today

```
 Employees ──► Google Form ──► Google Sheet ◄── Finance team (manual checks)
                                   │
 Approvers ◄──── email threads ────┘
 Vendors ──► accounts@ mailbox ──► accounting software ──► monthly Excel budget report
```

There is no API and no single source of truth: the "rules" live in people's heads and a PDF.

## What you may assume

- You can **replace the form and sheet** with your own small backend that reads the JSON files in `data/`
  (as the company's export of last month). Keeping it in memory, as CineBook does, is fine.
- The accounting software stays: you don't need to integrate with it. A "Mark as paid" action is enough.
- There is no login system yet. Let the user pick who they are (for example a "Viewing as" menu with the
  16 employees) and enforce the visibility rules in code.
