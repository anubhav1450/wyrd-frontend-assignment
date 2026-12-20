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

---

## How I used AI tools

I didn't paste a prompt and ship the result. I started by thinking. I used the 3W1H framework: who will use this, when, what is wrong today, why it matters, and how I'd fix it.

**Antigravity** helped me with the research. Together we looked at how other work trackers handle triage, priority queues and multi-client views. After that I opened both JSON files myself and looked for what was wrong with the starter table: `blocked` looked like normal work, one job was counted twice (WRD-128), several jobs shared the same title, and finished jobs were mixed into the active list. From this I wrote a short plan: the 3 morning questions, the sorting rules, and what stays on the screen versus what moves behind a click. That plan is in commit `53b9021`.

Then I built it step by step:
- **Antigravity** turned the plan into code (`triage.js`, the page, the styles), built the three states and dark mode, and tested them in a browser.
- **Claude Code** reviewed the live app and fixed what it found: sidebar views that clashed, unlabeled warning badges, small tap targets, keyboard focus in the side drawer, and the phone Filters button (commits `5ccb577` to `537bbe3`).

Every product decision, and the final check on laptop and phone, was mine.

--- | :--- |
| **Me** | Read the real data and found its problems (blocked looked normal, a job counted twice, duplicate titles). Chose the producer, the 3 questions and the idea that trouble comes first. Checked every screen on laptop and phone. |
| **Antigravity** | Wrote the first version of the build: the sorting logic (`triage.js`), the page and styles, the three states and dark mode. |
| **Claude Code** | Reviewed the live app and fixed what it found: sidebar views that clashed with each other, unlabeled warning badges, small tap targets, keyboard focus in the side drawer, and the phone filters (commits `5ccb577` to `537bbe3`). Also helped with this README. |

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
