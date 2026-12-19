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
Across the 50 items and 5 clients:
- **13 items need immediate attention** (10 overdue, 4 blocked, with `WRD-128` both 4 days overdue and blocked).
- **5 active items are due today** (`WRD-119`, `WRD-126`, `WRD-139`, `WRD-142`, `WRD-143`).
- **9 items are already `done`**, sitting mixed inside the active list.
- **Client health is uneven:** e.g. **Bloom Skincare** has 3 overdue + 2 blocked items (`WRD-128` is 4d late & blocked) and **Sunrise Foods** has 4 overdue items (including urgent `WRD-104`), while **Kestrel Motors** has 0 overdue but 2 blocked items.
- **Duplicate titles exist** (e.g. multiple `"YouTube thumbnails x3 for Halo Bridal"` and `"Colour grade pass for Bloom Glow hero film"`), so task `id` cannot be permanently discarded—it should stay accessible behind a click (or subtle badge).

### The 3 Questions a Person Opening This Screen at 10:00 AM Needs Answered in < 5 Seconds

1. **"What is broken or slipping right now?"** *(Late & Blocked work)*
   - Overdue (`due < today`) and `blocked` jobs stall production first. In the starting screen, `blocked` uses the exact same amber diamond style as `in_progress` and `client_review`, hiding blockers in a 50-row flat table.
2. **"What has to ship today (or is urgent), and who owns it?"**
   - After resolving fires, the person needs today's deadlines, `urgent` tasks, items waiting in `client_review`, and clear owner names/roles (from `data/people-and-clients.json`) rather than raw initials.
3. **"Which client is falling behind?"**
   - With 50 jobs split across 5 clients, client-level bottlenecks are invisible in an ungrouped table. A glanceable client health summary makes slipping accounts obvious immediately.

### Redesign Plan: What We Remove, Group, Move & Hide Behind a Click (and Why)

| Change | What | Why (Under-5-Second Goal) |
| :--- | :--- | :--- |
| **Add / Move to Top** | **Attention Summary Strip + Client Health Bar** | Surfaces live counts (`Late`, `Blocked`, `Due Today`, `Client Review`) and per-client risk badges at the top so Q1 and Q3 are answered in 1–2 seconds; clicking any badge filters immediately. |
| **Group & Reorder** | **Triage Buckets** (`Needs Action Now` → `Due Today & Urgent` → `In Progress & Client Review` → `Upcoming` → `Done` collapsed) | Replaces flat JSON ordering with deterministic urgency sorting so late/blocked work always sits first and `done` items stop adding morning noise. |
| **Hide Behind a Click** | `ID`, `Brand`, `Type`, full `Owner` role, exact `YYYY-MM-DD` due date | Moves secondary metadata into a click-to-open **Detail Drawer** (bottom sheet on mobile) so rows stay scannable without dropping any required data (especially `id` for identically titled jobs). |
| **Wire Up & Extend** | Filters, Grouping Switch (`Urgency / Client / Owner`), State Switcher (`Normal / Empty / 5x`), Light & Dark Themes | Replaces dead `href="#"` links with real data filters, supports 0-item and 250-item (`5x`) states cleanly, and ensures full contrast in both light and dark modes. |
| **Adapt for Mobile** | Responsive card layout + collapsible nav/filters | Replaces the fixed sidebar and `white-space: nowrap` 9-column table that break on phone viewports. |
