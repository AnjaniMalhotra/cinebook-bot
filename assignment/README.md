# Assignment: ClaimDesk, an expense-claim assistant

**Part 10 hands-on · AG-UI and A2UI.** You've seen how CineBook got a booking assistant. Now build one
for a different job: **expense claims**. This is a problem statement only. You design and build the solution.

## The problem

**Brightline Logistics** (a made-up company) handles expense claims with a Google Form and long email threads.
Managers can't see what's waiting for them, rules are checked by hand, and people wait weeks to get paid.

Build **ClaimDesk**: a web page with an AI assistant where

- an **employee** can say *"Submit a ₹640 cab to Hosur from yesterday"* or *"Where is my claim?"*;
- a **manager** can say *"What's waiting for me?"* and approve a claim in one click.

The assistant answers with **real UI (cards and buttons), not just text**. Use **Google ADK**, **AG-UI** and **A2UI**,
the same way CineBook does.

## The rules (write them as plain Python, not in the prompt)

"Today" is **17 Dec 2026**.

1. **Limit per claim:** cab ₹1,500 · meals ₹800 · internet ₹1,000 · supplies ₹3,000.
   Over the limit, only the limit is approved (₹1,150 of meals → **₹800 approved**).
2. **Receipt:** needed for any claim over ₹500. Without one the claim is **sent back**.
3. **On time:** a claim submitted more than **30 days** after the expense is **rejected**.
4. **Approver:** the employee's **manager**, and nobody else.

## What to build

| # | Feature | What it practises |
|---|---|---|
| 1 | A chat that streams its answer and shows which tool is running | AG-UI events |
| 2 | A **claim card**: amount, category, result (OK, partly approved, sent back, rejected) and the reason | A2UI built by a tool |
| 3 | An **approval queue**: one card per waiting claim, with an **Approve** button | A2UI actions |
| 4 | **Confirm before approving**: the run pauses and asks "Approve ₹800 for Imran?"; then code checks the approver | Human in the loop |

Add a simple **"I am…"** dropdown to switch between the six people in [data/employees.json](data/employees.json). No login is needed.

## Data

| File | What it has |
|---|---|
| [data/employees.json](data/employees.json) | 6 people and who their manager is |
| [data/expense_claims.json](data/expense_claims.json) | 7 waiting claims, with a few problems on purpose |

## Check your app against these

| # | Do this (as) | You should see |
|---|---|---|
| 1 | "Submit a ₹640 cab to Hosur from yesterday" (Divya) | A new claim card: OK, waiting for Kavya |
| 2 | Open C-102 | Partly approved: **₹800 of ₹1,150** (meals limit) |
| 3 | Open C-104 | **Sent back:** no receipt for ₹1,200 |
| 4 | Open C-105 | **Rejected:** submitted 47 days after the expense |
| 5 | "What's waiting for me?" (Kavya) | C-101, C-102 and C-103. Not her own C-107: that one waits for Arjun |
| 6 | Approve C-101 as Suresh | **Refused by code:** Suresh isn't Divya's manager |

## Where to look in CineBook

| You need | Look at |
|---|---|
| An agent with tools and a guard | `app/agent.py`, `app/guards.py` |
| Tools that build A2UI cards | `app/ui.py`, `app/checkout.py` |
| Rules as plain functions | `app/extras.py` (`bill()`) |
| A confirm step that pauses the run | `confirm_payment` in `web/assistant.js` |
| The smallest complete example | `notebooks/weather_app/` |

## Hand in

1. Your code in a Git repository, with a short README on how to run it.
2. A 2-minute video showing checks 1, 2, 5 and 6.

**Stretch:** a live side panel from shared state (who you are, how many claims are waiting), or deploy to Cloud Run.
