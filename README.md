# All Work — Morning Triage Redesign

**Live site:** https://anubhav1450.github.io/wyrd-frontend-assignment/ · **Repo:** https://github.com/anubhav1450/wyrd-frontend-assignment

Redesigned a production studio's **All work** screen (50 jobs across 5 clients) so a **Studio Producer opening it at 10:00 AM** can answer what needs action in under 5 seconds—on laptop or phone, in light or dark mode, across normal (`50`), empty (`0`), and overloaded (`5× · 250`) states.

---

## Before and after, in 10 seconds

| Before: every job looks the same | After: the screen has already sorted the day |
| :---: | :---: |
| <img src="docs/starting-screen.png" alt="Original screen" width="440"> | <img src="docs/after-desktop.png" alt="Redesigned screen" width="440"> |

**How to read the new screen (top to bottom):**
1. **Four number cards.** Red = on fire, orange = due today, blue = waiting on a client, green = the rest.
2. **Client health strip.** Five clients, worst first. Click one to filter.
3. **The list.** Starts with "Needs action now", so the worst job is always the first row.

---

## Product thinking

**The one idea: a morning screen is a triage desk, not a database.**
A database shows every row with the same weight. A producer at 10 AM doesn't want that. They want the *exceptions first*, today's *commitments second*, and the *details only when they ask*.

**Who is this for?** A studio producer, opening the screen at 10 AM to decide what the team does today across 5 clients.

**What I found when I read the real data**
- **Blocked work looked like normal work.** It had the same orange tag as everything else.
- **9 finished jobs were mixed into the active list**, adding noise.
- **One job was counted twice.** WRD-128 is both late and blocked, so the honest number of fires is **13**, not 14.
- **Four jobs had the exact same title** ("YouTube thumbnails x3 for Halo Bridal"), so the job ID has to stay visible or they can't be told apart.
- **Names were missing.** The people file wasn't used, so you only saw initials like RM or SD.

**What I did about it**
- **Sort, don't list.** Every job goes into one of five groups, worst first (see the picture below). Finished jobs are folded away.
- **Colour only means danger.** I kept the studio's calm paper look. Red is late, amber is blocked, blue is waiting on a client. When everything else is quiet, the fires are the only thing your eye finds.
- **Hide, never delete.** Brand, work type, full names and exact dates sit behind one click in a side drawer. Nothing is removed, it is just quieter.

### How a job picks its group

Each job is checked in this order and goes into the first group that fits:

```mermaid
flowchart LR
    A["1. Blocked<br/>or late"] --> B["2. Due today<br/>or urgent"] --> C["3. Waiting<br/>on client"] --> D["4. In<br/>progress"] --> E["5. Upcoming"]
```

Finished jobs skip the line and are folded into "Done". The order is the opinion: **a late job beats an urgent one, and an urgent one beats a job that is only waiting.**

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

## What I removed, grouped, moved and hid

| | What | Why |
| :--- | :--- | :--- |
| **Moved up** | 4 number cards + client strip | Answers the 3 questions before you read any row |
| **Grouped** | 50 jobs into 6 groups | Trouble first, finished work folded away |
| **Hid** | Brand, work type, full names, exact date (one click opens a drawer) | Rows stay short, nothing is lost |
| **Kept** | Job ID on every row | Some jobs share the same title |
| **Removed** | 2 dead sidebar links (Admin, Hiring) | They went nowhere |

--- | :--- | :--- |
| **Moved up** | Four number cards (on fire, due today, client review, active) and a client health strip now sit above the list. | The three morning questions get answered before you read a single row. Click a card or a client and the list filters. |
| **Grouped** | The flat list of 50 became 6 groups: Needs action now, Due today and urgent, Waiting on client, In progress, Upcoming, Done. | Trouble comes first, and finished work is folded away. Big lists stay usable too: with 5x the data (250 jobs) each group shows 25 rows at a time. |
| **Hid behind a click** | Brand, work type, full owner names and roles, exact date. | The row keeps only what you need to decide. Click a job and a side drawer shows the rest (on a phone it slides up from the bottom). Nothing is lost. |
| **Kept on purpose** | The job ID (WRD-xxx) on every row. | Several jobs share the same title, so the ID is the only way to tell them apart. |
| **Removed** | Two dead links in the sidebar ("Admin" and "Hiring") that went nowhere. | Links that do nothing waste attention. They are replaced by working Production, Clients and Team views, with a warning mark on clients and people who have trouble. |
| **Handled the empty and heavy days** | Normal (50), Empty (0) and Overloaded (250) all work. | With zero jobs, the screen no longer says "All on track", which would be false. It just says there is nothing here. |
| **Made phone-friendly** | Search stays visible, other filters sit behind a "Filters" button. | On a phone the first fire (WRD-128) shows up without scrolling. |

--- | :--- | :--- |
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
