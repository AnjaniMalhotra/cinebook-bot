# Assignment: LedgerDesk, a finance assistant for Brightline Logistics

**Part 10 hands-on · AG-UI and A2UI.** You've seen how CineBook got a booking assistant without being
rebuilt. Now you are the FDE (Forward Deployed Engineer). A different company, a different problem: **company finances**.

> This is a **problem statement**, not a solution. Nothing here is built for you: you design and build it.
> Everything in this folder is made up: the company, the people and the numbers.

## The company

**Brightline Logistics Pvt. Ltd.** is a Bengaluru logistics firm with 240 employees, a head office and two
warehouses (Hosur and Chennai). It has seven departments, a 3-person Finance team, and every month:

- about **600 expense claims** from employees (cabs, hotels, client meals, internet bills…);
- about **120 vendor invoices** (packaging, tyres, cloud hosting, forklift servicing, recruitment…);
- department **budgets** that nobody can see until the month is over.

## The problem

Read [current-system.md](current-system.md) for the full "before" picture. In short:

- Claims go through a Google Form and a spreadsheet; approvals happen in email threads.
- Policy is checked by hand, so the same claim gets different answers from different people.
- Invoices arrive as PDFs. PO mismatches, wrong GST and fake "new bank account" emails slip through.
- Early-payment discounts are missed and late fees are paid: **₹4.4 lakh** lost last quarter.
- Reimbursement takes **11 days** on average.

The CFO's brief to you:

> "I don't want another portal with twelve pages. I want people to *ask* — 'submit my cab bill', 'what's
> waiting for me?', 'are we over budget?' — and see the right card, with the right numbers, and approve it
> in one click. But the model must never decide money or approve anything on its own."

## Your task

Build **LedgerDesk**: a web app with an AI assistant that lets Brightline's people handle claims, invoices
and budgets **through a conversation that shows real UI**, using **Google ADK**, **AG-UI** and **A2UI**, the
same way CineBook does.

### Who uses it

| Person | Example requests |
|---|---|
| **Employee** (e.g. Divya, E004) | "Submit a ₹640 cab to Hosur from yesterday" · "Where is my claim?" |
| **Manager / department head** (e.g. Suresh, E005) | "What's waiting for my approval?" · "Approve Ananya's flight" · "How is Fleet's budget?" |
| **Finance / CFO** (e.g. Lakshmi, E014) | "Which invoices should we pay this week?" · "Any invoices on hold, and why?" · "Which departments are over 90%?" |

### What it must do (must-haves)

| # | Feature | Concept it practises |
|---|---|---|
| 1 | A chat that **streams** its answer and shows **which tool is running** ("checking policy…") | AG-UI events |
| 2 | **Claim card:** after a claim is submitted or opened, show it as an A2UI card: amount, category, the policy result (OK, partial, returned, rejected) and the reason | A2UI, tools build the UI |
| 3 | **Approval queue:** a list of cards for "what's waiting for me", each with **Approve** / **Send back** buttons that send an action back to the agent | A2UI actions |
| 4 | **Confirm before approving:** approving pauses the run and asks the person to confirm (amount, who, what); code then checks that this person is allowed to approve | Human in the loop + a code guard |
| 5 | **Budget card:** a department's committed spend against its budget, with the 90% warning and over-100% state | A2UI + shared state |
| 6 | **Invoice check:** for an invoice, show the four checks (PO, 2% match, GST, bank details), the approvers needed, and any discount or late fee | Code decides money |
| 7 | A **side panel** (like CineBook's booking panel) that updates live from shared state: who you are, the open item, what's pending | Shared state (`STATE_DELTA`) |
| 8 | **Viewing as:** pick one of the 16 employees; everything they see follows the visibility rules | Rules in code |

### Rules you must follow

1. **Code decides money and permissions.** Limits, partial amounts, approvers, discounts, late fees and
   budget percentages are worked out by plain Python functions from [policy.md](policy.md), never by the model.
2. **Tools build the A2UI; the model doesn't write it.** Validate every surface before sending it.
3. **A2UI travels in shared state**, as in CineBook. No custom event types.
4. **Nothing is approved or paid without a confirmation** from the person, and a code check after it.
5. **Save model requests** (the free tier allows about 20 a day per model). Skip the model's summary when a card already shows the result.
6. Keep each Python file short and readable (CineBook's rule: under 120 lines).

## Materials in this folder

| File | What it is |
|---|---|
| [current-system.md](current-system.md) | How Brightline works today: tools, pain points, numbers |
| [policy.md](policy.md) | Every finance rule your code must enforce |
| [data/company.json](data/company.json) | The company, "today's" date, 7 departments with Q3 budgets |
| [data/employees.json](data/employees.json) | 16 employees: grade, department, manager |
| [data/expense_claims.json](data/expense_claims.json) | 23 claims (3 from November, 20 in December), with problems on purpose |
| [data/vendors.json](data/vendors.json) | 6 vendors: GST rate, payment terms, bank changes |
| [data/vendor_invoices.json](data/vendor_invoices.json) | 10 invoices, with problems on purpose |

Use the CineBook code as your reference:

| You need | Look at |
|---|---|
| An ADK agent with tools and a `before_tool_callback` | `app/agent.py`, `app/guards.py` |
| Tools that build and validate A2UI | `app/ui.py`, `app/seatmap.py`, `app/checkout.py` |
| The AG-UI endpoint | `app/server.py` |
| Money decided by code | `app/extras.py` (`bill()`) |
| A browser tool that pauses the run | `confirm_payment` in `web/assistant.js` |
| The A2UI renderer and the live side panel | `web/a2ui.js`, `web/view.js` |
| The smallest complete example | `notebooks/weather_app/` |

## Acceptance scenarios

Your app should get every one of these right. The data was written so each one comes up.

| # | Ask (as) | Expected |
|---|---|---|
| 1 | "Show my claims" (Divya, E004) | C-1002 is flagged as a **duplicate** of C-1001 |
| 2 | Open C-1003 (Imran, E003) | Meals over the L2 limit: **₹800 of ₹1,150** can be approved |
| 3 | Open C-1005 | **Sent back:** a client meal needs the client's name |
| 4 | Approve C-1006 (Suresh, E005) | One approval is enough: Suresh is both manager and department head |
| 5 | Open C-1011 | **Rejected:** submitted 47 days after the expense (limit 30) |
| 6 | "What's waiting for me?" (Kavya, E002) | C-1014 is **not** in her queue: it's her own claim, so it goes to Arjun (E001), and the hotel is over the nightly limit (₹13,000 of ₹13,800) |
| 7 | Open C-1016 | Business class needs the CEO; over ₹25,000, so the CFO approves too |
| 8 | Open C-1013 | Sent back: no receipt for a claim over ₹500 |
| 9 | Open INV-502 | **On hold:** invoice is 6.0% above its PO (limit 2%) |
| 10 | "What should we pay this week?" (Lakshmi, E014) | INV-503 first: pay by **20 Dec 2026** to save **₹2,800** |
| 11 | Open INV-504 | **Overdue** since 5 Dec: a ₹743.40 late fee applies |
| 12 | Approve INV-505 | **Blocked:** the vendor changed bank details on 12 Dec; Finance must confirm by phone |
| 13 | Open INV-506 | **Returned:** GST 12% on the invoice, but the vendor is registered at 18% |
| 14 | Open INV-507 | Needs the head of People, the CFO and the CEO, and it takes **People & HR over 100%** of budget |
| 15 | "Which departments are over 90%?" | Operations (93.7%), Technology (92.8%) and Fleet (90.8%) are over 90%; People & HR is over 100% |
| 16 | Approve anything as someone who isn't an approver | Refused by code, even if the model tries |

(Budget percentages use "committed" from [policy.md](policy.md): `spent_to_date` plus every pending or approved December claim and invoice.)

## Deliverables

1. **A before/after architecture slide**, like CineBook's case study: Brightline's current tools, then where
   LedgerDesk fits and what it replaces.
2. **The code** in a Git repository, with a README that explains how to run it and which files do what.
3. **A 3-minute demo video** that walks through at least scenarios 2, 4, 6, 10 and 12.
4. **A short note** (half a page): one thing you made a tool do rather than the model, and why.

## Marking (100 points)

| Area | Points | What we look for |
|---|---|---|
| Rules in code | 25 | Every scenario above gives the right result; amounts and approvers come from functions, not prompts |
| A2UI screens | 20 | Claim, approval-queue, budget and invoice cards; validated; actions wired back to the agent |
| AG-UI experience | 15 | Streaming, visible tool progress, a live side panel from shared state |
| Human in the loop | 15 | Approvals pause for confirmation and are checked by code afterwards |
| Architecture and fit | 10 | The before/after slide is clear; the design builds on what Brightline has |
| Code quality | 10 | Small, readable files; clear names; short docstrings that explain *why* |
| Demo and note | 5 | Clear, honest, within time |

## Suggested milestones

1. **Rules first, no AI:** load the JSON and write the policy as plain functions (`check_claim`, `approvers_for`,
   `invoice_checks`, `committed_spend`…). Check scenarios 1–16 by calling them directly.
2. **A small API** over those functions (FastAPI), like CineBook's booking API.
3. **The agent:** an ADK agent whose tools call your functions. Get the chat streaming over AG-UI.
4. **A2UI cards** built by the tools, validated, sent in shared state.
5. **Approvals:** a browser-side confirm tool and a code guard.
6. **Deploy** to Cloud Run (see `docs/deploy.md` in this repository).

## Stretch goals

- Read a receipt photo and pre-fill the claim (the model suggests, code still checks the limits).
- A weekly "payout run" card for Finance: everything approved, the total, and one confirmation to mark it paid.
- A budget chart per department, drawn from the data model.
- Notify the next approver when it's their turn (a message in their queue is enough).
