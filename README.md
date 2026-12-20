# Frontend assignment: "What do I do first?"

This repo is a working copy of one screen from a production studio's work tracker: **All work**, a list of 50 jobs across 5 clients. Every item has the same visual weight, so the late and blocked work hides among the rest.

![The starting screen](docs/starting-screen.png)

All names, clients and brands in this repo are made up.

## Your task

**1. Decide what matters (in your notes).** Write down the 3 questions a person opening this screen at 10 am most wants answered.

**2. Redesign the screen so each of those questions can be answered in under 5 seconds.** You may remove, group, hide behind a click, or reorder anything. You may not drop information the person needs.

**3. Build it here.** Change this page in place: HTML/CSS/JS, or move it to React or any framework you like. It must:

- work on a laptop screen and a phone screen, in light and dark themes
- read the real data from `data/` (filters must work on the data, not on a hard-coded mockup)
- show three states: normal, empty (no data), and overloaded (5x the normal data)

**Time:** about 5 hours in total. Take up to 5 days.

**AI tools are allowed.** Add a short note on how you used them.

## Run it

No install needed. From this folder:

```bash
python3 -m http.server 8000
# or: npx serve .
```

Then open http://localhost:8000. (Opening `index.html` directly won't load the data, because browsers block `fetch` from `file://`.)

## The data

- `data/work-items.json`: `today` (treat this as the current date) and the 50 `items`. Each has `id`, `title`, `client`, `brand`, `type`, `status` (`todo`, `in_progress`, `client_review`, `blocked`, `done`), `priority` (`low`, `normal`, `high`, `urgent`), `owners` (initials) and `due` (YYYY-MM-DD).
- `data/people-and-clients.json`: who the initials belong to, and each client's brands.

You may add fields if your design needs them; say which and why.

## How to submit

1. Click **Use this template** (or fork) to make your own copy, and work there. Please don't open pull requests against this repo.
2. Commit as you go: we read your commit history to see how the design changed.
3. Deploy it (Vercel, Netlify or GitHub Pages) and send us:
   - the link to your repo
   - the live link
   - a short note (max 1 page): your 3 questions, and what you removed, grouped and moved, and why.

## What we look at

- **Clarity and hierarchy:** the 3 questions are answerable at a glance; late work is obvious without reading.
- **What you cut or grouped, and why:** clear reasons tied to what the person needs.
- **Built page quality:** the live link works on phone and laptop, with real data and both themes.
- **States and real data:** empty and overloaded states handled well.
- **Consistency:** the same spacing, type sizes and colours throughout.

---

## My Solution (Part 1 Write-up)

- **Live site:** https://anubhav1450.github.io/wyrd-frontend-assignment/
- **Repository:** https://github.com/anubhav1450/wyrd-frontend-assignment

### The Problem in Plain English
Imagine opening a 50-row spreadsheet at 10:00 AM with your morning coffee. Every row looks the same: finished jobs sit mixed inside active work, `blocked` jobs share the exact same orange diamond as normal work, and `people-and-clients.json` isn't even loaded—so you only see initials like `RM` or `SD`. You cannot tell what is on fire without reading all 50 lines.

### Product Ideology: A Morning Screen Is a Triage Desk, Not a Database
Databases treat every row equally—`Done` looks like `Blocked`, and Row 1 gets the same space as Row 50. Humans at 10:00 AM don't think like databases. When you sit down to start work, your brain wants **exceptions first, commitments second, and details only when you ask for them.**

Three product principles guided every choice in this redesign:
1. **Calm by default, loud only for risk:** Instead of replacing the studio's warm-paper look with noisy SaaS widgets, I kept the calm editorial palette and reserved strong color strictly for danger (`red` = late, `amber` = blocked, `blue` = waiting on client). When everything is quiet except what's broken, your eyes find the fires in under a second.
2. **Answer with shape first, words second:** You shouldn't have to read 50 sentences to know how the studio is doing. Top counts, worst-first client pills, and collapsible urgency buckets answer the big picture visually; secondary fields (`Brand`, `Work type`, full `Owner` role, exact `YYYY-MM-DD` date) stay one click away in a Detail Drawer so nothing is dropped.
3. **Design for messy reality, not happy-path mockups:** Real data has duplicate job titles (so `WRD-xxx` IDs stay visible), overlapping states (`WRD-128` is both late and blocked, so we show `13` unique fires instead of `14`), empty days (`0` items shouldn't falsely say *"All on track"*), and overloaded days (`250` items need collapsed lower buckets and 25-row group limits).

---

### 3W1H: Product Thinking Behind the Redesign

* **Who & When:** A **Studio Producer** opening **All work** at **10:00 AM** to decide what the team needs to rescue, ship, or chase today across 5 clients.
* **What I found in the real data (`today = 2026-11-20`):**
  * **13 unique fires** (`10` overdue + `4` blocked—with `WRD-128` being *both* 4 days late and blocked, so naive addition would falsely say 14).
  * **5 active jobs due today** (`WRD-119`, `WRD-126`, `WRD-139`, `WRD-142`, `WRD-143`) and **8 jobs in `client_review`**.
  * **9 jobs already `done`** creating visual clutter inside the active list.
  * **Duplicate job titles** (for example, 4 separate `"YouTube thumbnails x3 for Halo Bridal"` tasks), meaning deleting the `ID` column completely would make identical jobs impossible to tell apart.
  * **Uneven client & team load:** *Bloom Skincare* and *Sunrise Foods* hold most of the late/blocked work, while active assignments range from **12** (Sana Dutt) and **11** (Mihir Kapoor) down to **4** (Riya Menon and Arjun Kale).
* **Why I made these product calls (instead of building a generic dashboard):**
  * **Urgency beats raw table order:** At 10:00 AM, a producer should never have to configure filters just to see what is late or blocked.
  * **Keep the studio's calm paper identity:** Instead of throwing away the warm-paper typography for generic SaaS cards, I kept the original aesthetic and reserved bright color strictly as an alarm signal (red = late, amber = blocked, blue = waiting on client).
  * **Hide noise, never lose facts:** Keep a compact `WRD-xxx` tag on each row so duplicate titles stay clear, and move secondary metadata (`Brand`, `Work type`, full `Owner` role, exact `YYYY-MM-DD` date) into a click-to-open Detail Drawer.
* **How it works (`triage.js` + `app.js`):**
  * Combines a deterministic **weighted priority-queue / triage score** (`overdue days` + `blocked` + `due today` + `priority`, sinking `done`) with three classic UX principles: **pre-attentive visual cues** (calm paper rows vs. sharp red/amber alarms), **Eisenhower-style urgency bucketing** (**Needs action now** → **Due today & urgent** → **Waiting on client** → **In progress** → **Upcoming** → **Done** collapsed), and **progressive disclosure** (heavy metadata in the Detail Drawer). One click switches to **Group by Client** or **Owner**.

---

### The 3 Questions Answered in Under 5 Seconds

1. **"What is broken or overdue right now?"** *(What needs rescuing first?)*
   * **Answered at a glance via:** The red **Needs action now (`13`)** KPI card and the top expanded group sorted worst-first (`WRD-128` sits at #1 because it is 4 days late and blocked).
2. **"What has to ship today (or is marked urgent)?"** *(What is today's deadline commitment?)*
   * **Answered at a glance via:** The **Due today (`5`)** KPI card and the **Due today & urgent** group directly underneath the fires.
3. **"Where are we waiting on a client, and which account is slipping?"** *(Who needs chasing, and which client is at risk?)*
   * **Answered at a glance via:** The **Client review (`8`)** KPI card (clicking it shows all 8 `client_review` items: `3` sitting calmly in **Waiting on client** plus `5` automatically escalated into the urgent sections above because they are late, due today, or urgent) alongside the **Client health** strip sorted worst-first across all 5 clients.

*(Supporting check: **"Who is overloaded vs. free?"** is answered in one glance by the live active counts next to each person in the sidebar **Team** list and the **Group by: Owner** switch.)*

---

### What I Removed, Grouped, Moved & Hid (and Why)

| Change | What Changed | Why (Tied to the 5-Second Rule) |
| :--- | :--- | :--- |
| **Moved to top** | **4 KPI cards + Client health strip** | Answers Q1, Q2, and Q3 in the first second without reading 50 rows; every card and client pill filters on click. |
| **Grouped & reordered** | **6 collapsible urgency buckets** (`Done` collapsed by default) | Surfaces late/blocked work immediately, removes completed work noise, and keeps 250 items (`5×` state) manageable with 25-row group pagination. |
| **Hidden behind a click** | `Brand`, `Work type`, full `Owner` names/roles, exact `YYYY-MM-DD` date | Lives inside a keyboard-accessible **Detail Drawer** (bottom sheet on phones, `Tab`-trapped, `Escape` restores focus) so rows stay clean without losing any data. |
| **Removed / replaced** | Dead `href="#"` and `Admin` / `Hiring` links | Replaced with real, mutually exclusive **Production / Clients / Team** scopes using `data/people-and-clients.json`, complete with `⚠` risk badges. |
| **Built for all states** | **Normal (50) · Empty (0) · Overloaded (5× · 250)** + Light/Dark themes | In `Empty (0)`, the client health bar and toolbar hide cleanly (instead of falsely saying "All on track") so the empty state sits right at the top. |
| **Phone-first polish** | Responsive cards, `44px` tap targets, collapsible `Filters` button | Hiding dropdowns behind a phone `Filters` button brings **Needs action now** and the first urgent job (`WRD-128`) above the fold on a `390px` screen with zero horizontal overflow. |

---

### How I Used AI Tools
I did not just paste a prompt and ship whatever came out. Before writing any code, I sat down with the **3W1H framework** (*Who/When, What, Why, How*) and used **Antigravity** and **Claude** to research how real work trackers handle triage, priority queues, and multi-client visibility.

After reading through those resources, auditing the actual JSON files (`work-items.json` and `people-and-clients.json`), and spotting the gaps in the starter table (invisible `blocked` status, duplicate job titles, unused people data, mixed `done` rows), I wrote out a clear **PRD / redesign plan**—locking down the 3 morning questions, the scoring rules, and what stays visible vs. what moves behind a click.

From there, I executed step by step with both tools:
* **Antigravity** helped turn that plan into working code (`triage.js`, `index.html`, `styles.css`, `app.js`), fix the empty-state and mobile above-the-fold layout, and test every state and theme in a live browser.
* **Claude Code** acted as a second pair of eyes for UX and accessibility reviews—helping tighten mutually exclusive sidebar scopes, `⚠` risk badges, `44px` tap targets, Detail Drawer focus trapping, and the phone `Filters` toggle (`5ccb577`–`537bbe3`).

Every product decision, tradeoff, and final check on laptop and phone was reviewed and signed off by me.
