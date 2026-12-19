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

## Design Notes (Part 1: What Matters at 10:00 AM)

### Baseline Audit (`data/work-items.json` on `today = 2026-11-20`)
Across the 50 items, 5 clients, and 7 team members:
- **13 items need immediate attention** (10 overdue, 4 blocked, with `WRD-128` both 4 days overdue and blocked).
- **5 active items are due today** (`WRD-119`, `WRD-126`, `WRD-139`, `WRD-142`, `WRD-143`).
- **8 active items are in `client_review`** (waiting on client feedback/approval).
- **9 items are already `done`**, sitting mixed inside the active list.
- **Team load is uneven:** active assignments range from **12** (Sana Dutt) and **11** (Mihir Kapoor) down to **4** (Riya Menon and Arjun Kale).
- **Client health is uneven:** **Bloom Skincare** has 3 overdue + 2 blocked items (`WRD-128` is 4d late & blocked) and **Sunrise Foods** has 4 overdue items (including urgent `WRD-104`), while **Kestrel Motors** has 0 overdue but 2 blocked items.
- **Duplicate titles exist** (e.g. multiple `"YouTube thumbnails x3 for Halo Bridal"` and `"Colour grade pass for Bloom Glow hero film"`), so task `id` cannot be permanently discarded—it stays visible as a compact mono tag and inside the detail drawer.

### The 3 Questions a Studio Producer Opening This Screen at 10:00 AM Needs Answered in < 5 Seconds

*Persona: **Studio Producer / Production Lead** triaging the day across 5 client accounts.*

1. **"What is broken or overdue right now?"** *(Immediate rescues & blockers)*
   - **Why:** Overdue (`10`) and `blocked` (`4`) jobs stall downstream shoots and deliveries. In the starting screen, `blocked` used the exact same amber diamond style as `in_progress` and `client_review`, hiding blockers in a 50-row flat table.
   - **Answered at a glance via:** The crimson **Needs action now (`13`)** KPI card + the expanded top group sorted worst-first (`WRD-128` at #1).
2. **"What must ship today (or is marked urgent)?"** *(Today's deadline commitment)*
   - **Why:** Once fires are surfaced, a producer must separate today's `5` deadlines and `urgent` work from next week's backlog before assigning morning priorities.
   - **Answered at a glance via:** The **Due today (`5`)** KPI card + the **Due today & urgent** group directly underneath urgent fires.
3. **"Where are we waiting on a client, and which account is slipping?"** *(External bottlenecks & client health)*
   - **Why:** Not all delays are internal—`8` jobs sit in `client_review` awaiting sign-off, and overdue/blocked work clusters heavily around specific accounts (*Sunrise Foods*, *Bloom Skincare*).
   - **Answered at a glance via:** The **Client review (`8`)** KPI card (clicking it filters to all `8` `client_review` items: `3` in **Waiting on client** plus `5` escalated into **Needs action now** / **Due today & urgent** because they are overdue, due today, or urgent) + the **Client health** strip ordered worst-first across all 5 clients.

*(Supporting bandwidth check: **"Who is overloaded vs. available?"** is answered in one glance via live active counts next to each team member in the sidebar and the **Group by: Owner** switch.)*

### Redesign Plan: What We Remove, Group, Move & Hide Behind a Click (and Why)

| Change | What | Why (Under-5-Second Goal) |
| :--- | :--- | :--- |
| **Add / Move to Top** | **Attention Summary Strip + Client Health Bar** | Surfaces live counts (`Needs action now`, `Due today`, `Client review`, `Active queue`) and worst-first per-client risk badges at the top; clicking any card or pill filters immediately. |
| **Group & Reorder** | **Triage Buckets** (`Needs action now` → `Due today & urgent` → `Waiting on client` → `In progress` → `Upcoming` → `Done` collapsed) | Replaces flat JSON ordering with deterministic urgency sorting so late/blocked work always sits first and `done` items stop adding morning noise. |
| **Hide Behind a Click** | `Brand`, `Type`, full `Owner` names & roles, exact `YYYY-MM-DD` due date | Moves secondary metadata into a keyboard-accessible **Detail Drawer** (bottom sheet on mobile) so rows stay scannable without dropping any required data (while keeping `WRD-xxx` ID visible for identically titled jobs). |
| **Wire Up & Extend** | Filters, Grouping Switch (`Urgency / Client / Owner`), State Switcher (`Normal / Empty / 5x`), Light & Dark Themes | Replaces dead `href="#"` and `Admin`/`Hiring` links with mutually exclusive **Production / Clients / Team** scopes, supports 0-item and 250-item (`5x`) states cleanly, and ensures contrast in both light and dark modes. |
| **Adapt for Mobile** | Responsive card layout + collapsible `Filters` toggle & nav drawer | Replaces the fixed sidebar and `white-space: nowrap` 9-column table so `Needs action now` and the first urgent job appear above the fold on a phone screen. |

### What Was Built & Verified
- **Live deployment:** https://anubhav1450.github.io/wyrd-frontend-assignment/
- **5-second attention layer:** Top 4 clickable KPI cards (**Needs action now**, **Due today**, **Client review**, **Active queue**) + worst-first **Client health** strip.
- **Deterministic triage engine ([`triage.js`](triage.js)):** Scores and buckets active work (`action_now` → `today_urgent` → `client_review` → `in_progress` → `upcoming` → `done` collapsed), with switchable **Urgency / Client / Owner** grouping.
- **Working filters, accessibility & detail drawer ([`app.js`](app.js)):** Live search across title/ID/client/brand/owner, status/priority/owner dropdowns, mutually exclusive sidebar navigation with `⚠` risk badges and 44px touch targets, and a detail drawer with focus management, `Tab` trapping, scroll lock, and `Escape` focus restoration.
- **3 explicit states:** Top segmented toggle (or `?state=empty` / `?state=overloaded`) switches cleanly between **Normal (50)**, **Empty (0)** (hiding client health/toolbar so the empty state sits cleanly at the top), and **Overloaded (5× · 250)** with automatic collapse/pagination on large groups.
- **Themes & responsiveness:** Warm-paper Light and warm-charcoal Dark themes (`localStorage` + `prefers-color-scheme`) verified on both desktop (`1280×800`) and mobile (`390×844`) with zero horizontal overflow and a phone `Filters` toggle keeping urgent jobs above the fold.

### AI Tools Note
- **Antigravity:** Used as a design and engineering partner to audit `data/work-items.json` and `data/people-and-clients.json`, frame the 3 morning questions and triage scoring rules, build the vanilla ES module (`triage.js`, `index.html`, `styles.css`, `app.js`), and verify desktop/mobile layouts, themes, filters, and all 3 data states in a live browser.
- **Claude Code:** Used for design/code review and follow-up refinements across mutually exclusive sidebar scopes, `⚠` badge semantics, detail drawer focus trapping, and the phone `Filters` toggle (`5ccb577`–`537bbe3`).
