# All Work — Morning Triage Redesign

**Live site:** https://anubhav1450.github.io/wyrd-frontend-assignment/ · **Repo:** https://github.com/anubhav1450/wyrd-frontend-assignment

Redesigned a production studio's **All work** screen (50 jobs across 5 clients) so a **Studio Producer opening it at 10:00 AM** can answer what needs action in under 5 seconds—on laptop or phone, in light or dark mode, across normal (`50`), empty (`0`), and overloaded (`5× · 250`) states.

---

## Product Thinking (3W1H & Core Idea)

**A morning screen is a triage desk, not a database.** Databases treat every row equally—`Done` sits beside `Blocked`, and Row 1 gets the same weight as Row 50. At 10:00 AM, a producer wants **exceptions first, today's commitments second, and details only on click.**

* **Who & When:** A Studio Producer triaging the day at 10:00 AM across 5 clients.
* **What was broken in the real data (`today = 2026-11-20`):** `blocked` shared the exact same amber styling as `in_progress` and `client_review`; `people-and-clients.json` wasn't loaded; `9` finished (`done`) jobs cluttered active work; `WRD-128` was both 4 days late and blocked (`13` unique fires, not `10 + 4 = 14`); and duplicate titles (4 identical `"YouTube thumbnails x3 for Halo Bridal"` tasks) meant deleting `ID` would make jobs indistinguishable.
* **Why & How (`triage.js` + `app.js`):** Kept Wyrd's calm warm-paper aesthetic and saved strong color strictly as an alarm (**pre-attentive cues**). Used a deterministic **weighted priority-queue score** (`overdue` + `blocked` + `due today` + `priority`, sinking `done`) and **Eisenhower-style urgency buckets** (**Needs action now** → **Due today & urgent** → **Waiting on client** → **In progress** → **Upcoming** → **Done** collapsed), with **progressive disclosure** in a Detail Drawer so nothing is dropped.

---

## The 3 Questions Answered in < 5 Seconds

1. **"What is broken or overdue right now?"** → Red **Needs action now (`13`)** KPI card + top expanded section sorted worst-first (`WRD-128` at #1).
2. **"What must ship today (or is marked urgent)?"** → **Due today (`5`)** KPI card + **Due today & urgent** section directly beneath urgent fires.
3. **"Where are we waiting on a client, and which account is slipping?"** → **Client review (`8`)** KPI card (shows all `8` items: `3` calm in **Waiting on client** + `5` escalated above because they're late or urgent) + worst-first **Client health** strip.

*(Supporting check: **Who is overloaded vs. free?** Live active counts next to each person in the sidebar **Team** list—from Sana Dutt's `12` down to Arjun Kale's `4`—plus **Group by: Owner**.)*

---

## What I Removed, Grouped, Moved & Hid

| Action | Element | Why |
| :--- | :--- | :--- |
| **Moved to top** | **4 KPI cards + Client health strip** | Answers Q1–Q3 in one glance; every card and client pill filters on click. |
| **Grouped & reordered** | **6 collapsible urgency buckets** (`Done` collapsed) | Surfaces late/blocked work first, clears finished clutter, and paginates `250` (`5×`) items at 25/group. |
| **Hidden behind a click** | `Brand`, `Work type`, full `Owner` names/roles, exact date | Lives in a `Tab`-trapped, `Escape`-accessible **Detail Drawer** (bottom sheet on phones); `WRD-xxx` stays visible on rows for duplicate titles. |
| **Removed / replaced** | Dead `href="#"` and `Admin` / `Hiring` links | Replaced with real, mutually exclusive **Production / Clients / Team** scopes and `⚠` risk badges. |
| **States & mobile** | **Normal (50) · Empty (0) · Overloaded (5×)** + phone `Filters` button | Hides client health & toolbar in `Empty (0)` instead of falsely saying *"All on track"*; keeps **Needs action now** and `WRD-128` above the fold on a `390px` phone. |

---

## How I Used AI Tools

I did not copy-paste a prompt and ship it. Before writing code, I used the **3W1H framework** with **Antigravity** and **Claude** to research triage patterns, workflow queues, and multi-client dashboards. After reading those resources, auditing the JSON files, and spotting the gaps in the starter table, I wrote a clear **PRD / plan** (the 3 questions, scoring rules, and layout hierarchy), then executed iteratively: **Antigravity** helped build `triage.js` and the redesigned UI, fix the empty-state and mobile-fold issues, and verify all 3 states/themes in a live browser; **Claude Code** reviewed the live app and refined sidebar scope isolation, `⚠` badge labels, `44px` tap targets, drawer focus trapping, and the phone `Filters` button (`5ccb577`–`537bbe3`). Every product choice and final check was mine.

---

## Run Locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

<details>
<summary>Original starter data schema & baseline screenshot</summary>

* `data/work-items.json`: `today` (`2026-11-20`) and 50 `items` (`id`, `title`, `client`, `brand`, `type`, `status`, `priority`, `owners`, `due`).
* `data/people-and-clients.json`: full names/roles for owner initials and each client's brands.

![The starting screen](docs/starting-screen.png)

</details>
