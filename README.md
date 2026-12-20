# All Work — Morning Triage Redesign

**Live site:** https://anubhav1450.github.io/wyrd-frontend-assignment/ · **Repo:** https://github.com/anubhav1450/wyrd-frontend-assignment

Redesigned a production studio's **All work** screen (50 jobs across 5 clients) so a **Studio Producer opening it at 10:00 AM** can answer what needs action in under 5 seconds—on laptop or phone, in light or dark mode, across normal (`50`), empty (`0`), and overloaded (`5× · 250`) states.

---

## Before and after, in 10 seconds

| Before: every job looks the same | After: the screen has already sorted the day |
| :---: | :---: |
| <img src="docs/starting-screen.png" alt="Original screen" width="440"> | <img src="docs/after-desktop.png" alt="Redesigned screen" width="440"> |

On a phone, the same sorting is the first thing you see:

<img src="docs/after-phone.png" alt="Redesigned screen on a phone" width="260">

**How to read the new screen (top to bottom):**
1. **Four number cards.** Red = on fire, orange = due today, blue = waiting on a client, green = the rest.
2. **Client health strip.** Five clients, worst first. Click one to filter.
3. **The list.** Starts with "Needs action now", so the worst job is always the first row.

---

## How a job decides where it goes

Every job is checked top to bottom and lands in the **first** group that fits. No settings to configure.

```mermaid
flowchart TD
    A([A job]) --> B{Already done?}
    B -- yes --> Z[Done<br/>collapsed, out of the way]
    B -- no --> C{Blocked or past its due date?}
    C -- yes --> D[Needs action now<br/>red, rescue first]
    C -- no --> E{Due today or marked urgent?}
    E -- yes --> F[Due today and urgent<br/>orange]
    E -- no --> G{Waiting on the client?}
    G -- yes --> H[Waiting on client<br/>blue]
    G -- no --> I{In progress?}
    I -- yes --> J[In progress]
    I -- no --> K[Upcoming]
```

The order is the product thinking: **a late job outranks an urgent one, and an urgent one outranks a job that is merely waiting.**

---

## Product Thinking (3W1H & Core Idea)

**A morning screen is a triage desk, not a database.** Databases treat every row equally—`Done` sits beside `Blocked`, and Row 1 gets the same weight as Row 50. At 10:00 AM, a producer wants **exceptions first, today's commitments second, and details only on click.**

* **Who & When:** A Studio Producer triaging the day at 10:00 AM across 5 clients.
* **What was broken in the real data (`today = 2026-11-20`):** `blocked` shared the exact same amber styling as `in_progress` and `client_review`; `people-and-clients.json` wasn't loaded; `9` finished (`done`) jobs cluttered active work; `WRD-128` was both 4 days late and blocked (`13` unique fires, not `10 + 4 = 14`); and duplicate titles (4 identical `"YouTube thumbnails x3 for Halo Bridal"` tasks) meant deleting `ID` would make jobs indistinguishable.
* **Why & How (`triage.js` + `app.js`):** Kept Wyrd's calm warm-paper aesthetic and saved strong color strictly as an alarm (**pre-attentive cues**). Used a deterministic **weighted priority-queue score** (`overdue` + `blocked` + `due today` + `priority`, sinking `done`) and **Eisenhower-style urgency buckets** (**Needs action now** → **Due today & urgent** → **Waiting on client** → **In progress** → **Upcoming** → **Done** collapsed), with **progressive disclosure** in a Detail Drawer so nothing is dropped.

---

## The 3 Questions (and why these three)

Picture the producer at 10:00 AM. They don't want to "look at the data". They want to make three decisions before the first meeting: **what do I rescue, what do I ship, and who do I chase.** So each question below is really a decision, and each one has one place on the screen where the answer is already sitting.

**The producer's morning, as a picture:**

```mermaid
flowchart LR
    P([Producer opens the screen at 10 AM]) --> Q1[What is on fire?]
    P --> Q2[What must go out today?]
    P --> Q3[Who do I chase?]
    Q1 --> A1[Red card: 13<br/>and the first row of the list]
    Q2 --> A2[Orange card: 5<br/>and the group under the fires]
    Q3 --> A3[Blue card: 8<br/>and the client health strip]
```

**1. "What is on fire right now?"** *(decision: where do I step in first?)*
- The red **Needs action now: 13** card is the first thing you see, and the list under it starts with the worst job: **WRD-128**, which is both 4 days late *and* blocked.
- Product call: late and blocked work are counted as one group of **13 unique jobs**, not 10 + 4 = 14, because WRD-128 is in both. If I had added them, the screen would have told the producer a small lie in the first second.

**2. "What has to go out today?"** *(decision: what can't slip?)*
- The **Due today: 5** card, and a **Due today & urgent** group right under the fires.
- Product call: "today" is its own group instead of a date column you have to scan, because a producer doesn't think "2026-11-20", they think "today".

**3. "Who are we waiting on, and which client is slipping?"** *(decision: who do I chase?)*
- The **Client review: 8** card. 3 of those are calmly waiting on the client. The other 5 are *also* late or urgent, so they are pulled up into the fire groups instead of hiding in a "waiting" list. Waiting on a client doesn't mean it isn't our problem.
- Below the cards, a **Client health** strip sorts the 5 clients worst-first, so you see at once that Bloom Skincare and Sunrise Foods hold most of the trouble. Click a client and the list filters to it.

**Bonus: "Who is overloaded?"** The sidebar shows live job counts per person, from Sana Dutt with 12 down to Arjun Kale with 4. That answers "who can take this fire?" without opening anything.

**The idea underneath:** the original screen showed every job with the same weight, so the producer had to do the sorting in their head. This redesign does the sorting for them. Colour is saved only for danger, and everything else (brand, work type, exact date) sits one click away in a drawer, so nothing is deleted, only quieted.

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
