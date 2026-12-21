# Off Tangent CFP desk

Moved here from `Kavisha4/CareerOS` (`dashboard/`, PR #4) on 21 Dec 2026, unchanged. The CFP list
(`public/data/open-cfps.json`) is still produced by the speaking agent in CareerOS (`speak discover`).

A dashboard for the speaking pipeline. Admin-style layout: Off Tangent orange sidebar
(logo, mode switch, pages, categories), a top bar with search, Sync and Add CFP, and one
page at a time. Dark by default; Light mode is in the sidebar footer. Two modes:

- **My Desk**: your real pipeline. Overview (four stat cards, deadlines per week, pipeline
  by stage, next deadlines, open tasks), then separate pages for the pipeline table with inline editing, a two-layer calendar
  (vermilion = CFP closes, navy = event days, hatched = two pursued events overlap), a
  Submitted & tasks list, and a notepad drawer per CFP (title, audience, markdown abstract,
  notes). The agent's picks (fit score at or above `min_score`) are added automatically;
  "All open CFPs" lists the rest. Removing a pick keeps it off your desk on later syncs.
  **Apply** walks one CFP at a time: it ranks your top talks for the event, fills title,
  abstract, takeaways and audience from the talk library, gives the bio (50/100/200 words)
  and the note to organisers with copy buttons, and a pre-submit checklist. You submit on
  the CFP site yourself; "I submitted it" moves the row to Submitted with follow-up tasks.
  "Share with Off Tangent" adds the CFP to the community picks with a line on why.
- **Community**: for Off Tangent members. **This week's picks** shows your shared picks,
  good first stages closing in the next four weeks, and a weekly digest to copy into the
  group. **For you** ranks the open CFPs from a member's
  interests, pasted LinkedIn headline, speaking level and where they can go (LinkedIn
  can't be read by apps, so the headline is pasted). **Open CFPs** lists every open CFP with
  filters. **My board** holds the shortlisted ones (Shortlisted, Drafting abstract,
  Submitted) with a starter outline per CFP.

Everything (status, pills, tasks, notes) saves to `localStorage` in your browser. Use
**Backup / restore** on My Desk to copy it out or move it to another machine. Ctrl+Z undoes.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173  (#desk or #community)
npm run build:single # one self-contained dist-single/index.html (used for the hosted link)
```

## Host it

Vercel or Netlify: import this repo, framework Vite, build command `npm run build`, output
folder `dist`. No environment variables are needed. Note: there is no login yet, so anyone
with the link can open both modes.

## Where the CFPs come from

`speak discover` reads three public, maintained CFP lists and writes
`dashboard/public/data/open-cfps.json`, which the page loads on open and on Sync:

- developers.events (scraly/developers-conferences-agenda `all-cfps.json`)
- confs.tech (tech-conferences/conference-data, topics in `speaking.yaml`)
- open-cfps, India first (rahulshendre/open-cfps README). Rows whose close date is only
  "Inferred" are skipped, so every deadline shown was read from the event or CFP platform.

Only CFPs still open for events that haven't started are kept. Each gets a fit score from
the topic families in `agents/speaking/config/speaking.yaml` (`discovery:`). Facts checked by
hand on a CFP page (travel, hotel, theme) go in `agents/speaking/config/verified.yaml` and
win over the lists. A daily scheduled run refreshes the file and the hosted link.

```bash
.venv/bin/speak discover --show   # rebuild the list and print the best fits
```

## Talk library

`src/data/talks.json` is generated from the portfolio files (TALK_LIBRARY.md,
SPEAKER_PROFILE.md, PROPOSAL_TEMPLATES.md). It copies text only, never writes new claims:

```bash
python dashboard/scripts/build_talks.py TALK_LIBRARY.md SPEAKER_PROFILE.md PROPOSAL_TEMPLATES.md
```

## Connect the speaking agent

The agent keeps its records in Notion. Export them for the dashboard:

```bash
.venv/bin/speak export-dashboard            # writes dashboard/public/agent-snapshot.json
.venv/bin/speak export-dashboard --out -    # or print it
```

Then press **Run sync now** in the Agent feed (with `npm run dev`). Each opportunity
arrives as `PARSED` (new) or `DUPLICATE` (same CFP URL as a row you already have), with
the fields it is still missing. Nothing lands in your pipeline until you press
**+ Add to pipeline**. On the hosted link, use **Paste snapshot** with the `--out -` output.

Mapping lives in `src/data/agent.ts`: agent statuses fold into the six pipeline stages,
`Unknown` coverage shows as `TBD`, and categories come from the event name, theme and
tracks. To use a live endpoint later, change `AGENT_ENDPOINT` there; the views don't change.

## Layout

```
src/types.ts                 shapes shared by every view
src/data/agent.ts            speaking agent snapshot -> dashboard rows
src/data/sample.ts           fictional demo events and the scripted live sync
src/lib/store.ts             state, localStorage, undo
src/components/              TopNav, FilterBar, PipelineTable, CalendarView, TasksView,
                             Drawer (notepad), AgentPanel, Community (board, banner, modal)
```
