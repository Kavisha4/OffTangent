import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgentPanel } from "./components/AgentPanel";
import { CalendarView } from "./components/CalendarView";
import { AgentBanner, Board, DetailModal, StatStrip } from "./components/Community";
import { ApplyPage, applyQueue } from "./components/Apply";
import { Drawer } from "./components/Drawer";
import { PicksPage, firstTimerPicks } from "./components/Picks";
import { AskBar, ExploreList, ForYou } from "./components/Explore";
import { PipelineTable } from "./components/PipelineTable";
import { TasksView } from "./components/TasksView";
import { PageHead, Sidebar, Topbar, type NavItem } from "./components/Shell";
import { DeadlineChart, NextDeadlines, OpenTasks, Panel, StageDonut, StatRow } from "./components/Overview";
import { AddCfpDialog, BackupDialog } from "./components/Dialogs";
import { Btn, Chip, catLabel } from "./components/ui";
import { cfpKey, isSnapshot, snapshotToFeed } from "./data/agent";
import { FEED_URL, cachedFeed, feedToCfp, loadFeed, refreshFromFeed, type Feed } from "./data/feed";
import { defaultTasks, seedCfps, uid } from "./data/sample";
import { isOpen, matches } from "./lib/filter";
import { EMPTY_PROFILE } from "./lib/match";
import { resetCommunity, useAppState } from "./lib/store";
import type { Cfp, FeedItem, Filters, Stage } from "./types";
import { NO_FILTERS } from "./types";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function App() {
  const { state, setUi, update, undo, canUndo, patchCfp } = useAppState();
  const { mode, view } = state;
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", state.theme === "dark");
  }, [state.theme]);
  const ws = mode === "desk" ? state.desk : state.community;

  const [filtersBy, setFiltersBy] = useState<Record<string, Filters>>({ desk: NO_FILTERS, community: NO_FILTERS });
  const filters = filtersBy[mode];
  const setFilters = (f: Filters) => setFiltersBy((x) => ({ ...x, [mode]: f }));

  const [openId, setOpenId] = useState<string | null>(null);
  const [applyId, setApplyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [backup, setBackup] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [current, setCurrent] = useState("");
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const visible = useMemo(() => ws.cfps.filter((c) => matches(c, filters)), [ws.cfps, filters]);
  const openCfp = ws.cfps.find((c) => c.id === openId) || null;

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) {
        e.preventDefault();
        undo();
      }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [undo]);

  const flashRow = (id: string) => {
    setFlash((s) => new Set(s).add(id));
    setTimeout(() => setFlash((s) => { const n = new Set(s); n.delete(id); return n; }), 1700);
  };

  const pushFeed = (items: FeedItem[]) => update((w) => ({ ...w, feed: [...items, ...w.feed].slice(0, 200) }), false);

  const addFromFeed = (f: FeedItem) => {
    if (!f.draft) return;
    const cfp = { ...f.draft, id: f.draft.id || uid("cfp") };
    update((w) => ({
      ...w,
      cfps: w.cfps.some((c) => cfpKey(c.cfpUrl) === cfpKey(cfp.cfpUrl)) ? w.cfps : [cfp, ...w.cfps],
      feed: w.feed.map((x) => (x.id === f.id ? { ...x, handled: "added" } : x)),
    }));
    flashRow(cfp.id);
  };
  const dismiss = (f: FeedItem) => update((w) => ({ ...w, feed: w.feed.map((x) => (x.id === f.id ? { ...x, handled: "dismissed" } : x)) }));

  // All open CFPs from the agent's data file (refreshed daily by the discovery job).
  const [catalog, setCatalog] = useState<Cfp[]>(() => (cachedFeed()?.opportunities || []).map(feedToCfp));
  const [feedMeta, setFeedMeta] = useState<{ at: string; source: string; min: number } | null>(() => {
    const f = cachedFeed();
    return f ? { at: f.generated_at, source: f.source, min: f.min_score } : null;
  });

  /** Put the agent's picks on My Desk: new ones are added, known ones get fresh dates; your edits stay. */
  const syncDesk = useCallback((feed: Feed, log: boolean) => {
    const picks = feed.opportunities.filter((o) => (o.score ?? 0) >= feed.min_score).map(feedToCfp);
    update((w) => {
      const byKey = new Map(w.cfps.map((c) => [c.key || cfpKey(c.cfpUrl), c]));
      const added: Cfp[] = [];
      const cfps = w.cfps.map((c) => {
        const fresh = picks.find((p) => p.key === (c.key || cfpKey(c.cfpUrl)));
        return fresh ? refreshFromFeed({ ...c, key: fresh.key }, fresh) : c;
      });
      for (const p of picks) if (!byKey.has(p.key!) && !(w.dismissed || []).includes(p.key!)) added.push(p);
      const lines: FeedItem[] = log ? added.map((c, i) => ({
        id: uid("f"), ts: Date.now() + i, source: c.source, url: c.cfpUrl, title: c.name, status: "PARSED",
        confidence: (c.agentScore ?? 0) / 100, detail: `Fit ${Math.round(c.agentScore ?? 0)}. ${(c.agentNote || "").split("\n").pop()?.replace(/^Why it fits: /, "")}`,
        handled: "added",
      })) : [];
      return { ...w, cfps: [...added, ...cfps], feed: [...lines, ...w.feed].slice(0, 200), lastSync: Date.now() };
    }, false, "desk");
  }, [update]);

  const applyFeed = useCallback((feed: Feed, log: boolean) => {
    setCatalog(feed.opportunities.map(feedToCfp));
    setFeedMeta({ at: feed.generated_at, source: feed.source, min: feed.min_score });
    syncDesk(feed, log);
  }, [syncDesk]);

  useEffect(() => {
    loadFeed().then((f) => applyFeed(f, true)).catch(() => { /* offline: cached list stays */ });
  }, [applyFeed]);

  const runSync = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    const startedIn = modeRef.current;
    try {
      for (const src of ["developers.events", "confs.tech", "open-cfps (India first)"]) {
        setCurrent(`reading ${src}`);
        await wait(450);
      }
      setCurrent(`GET ${FEED_URL}`);
      const before = new Set(catalog.map((c) => c.key));
      const feed = await loadFeed();
      const fresh = feed.opportunities.filter((o) => !before.has(o.key || cfpKey(o.cfp_url)));
      applyFeed(feed, true);
      update((w) => ({
        ...w,
        lastSync: Date.now(),
        feed: [{
          id: uid("f"), ts: Date.now(), source: feed.source, url: FEED_URL, title: `${feed.opportunities.length} open CFPs indexed`,
          status: "SKIPPED" as const,
          detail: `List built ${new Date(feed.generated_at).toLocaleString([], { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}. ${fresh.length ? `${fresh.length} new since your last sync.` : "Nothing new since your last sync."}`,
        }, ...w.feed].slice(0, 200),
      }), false, startedIn);
    } catch (err) {
      pushFeed([{ id: uid("f"), ts: Date.now(), source: "agent", url: FEED_URL, title: "Couldn't load the CFP list", status: "ERROR", detail: (err as Error).message }]);
    } finally {
      setSyncing(false);
      setCurrent("");
    }
  }, [syncing, catalog, applyFeed, update]);

  const onPaste = (text: string): string | null => {
    try {
      const data = JSON.parse(text);
      if (!isSnapshot(data)) return "That JSON has no opportunities list. Paste the whole export.";
      const items = snapshotToFeed(data, state.desk.cfps);
      pushFeed(items.length ? items : [{ id: uid("f"), ts: Date.now(), source: data.source, url: "notion: Opportunities", title: "Snapshot read, no opportunities yet", status: "SKIPPED" }]);
      update((w) => ({ ...w, lastSync: Date.now() }), false);
      return null;
    } catch {
      return "That isn't valid JSON.";
    }
  };

  const move = (id: string, stage: Stage) => {
    const c = ws.cfps.find((x) => x.id === id);
    if (!c || c.stage === stage) return;
    patchCfp(id, { stage, ...((stage === "Submitted" || stage === "Accepted") && !c.tasks.length ? { tasks: defaultTasks(stage) } : {}) });
    flashRow(id);
  };

  const addCfp = (cfp: Cfp) => {
    update((w) => ({ ...w, cfps: [cfp, ...w.cfps] }));
    flashRow(cfp.id);
    setAdding(false);
  };

  const updated = feedMeta ? `List updated ${new Date(feedMeta.at).toLocaleString([], { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}.` : "List not loaded yet.";
  const sourceNote = `The agent reads developers.events, confs.tech and open-cfps (India first). Only real deadlines; rows with guessed dates are skipped. ${updated}`;

  const openCatalog = useMemo(() => catalog.filter(isOpen), [catalog]);
  const catalogVisible = useMemo(() => openCatalog.filter((c) => matches(c, filters)), [openCatalog, filters]);
  const have = useMemo(() => new Set(ws.cfps.map((c) => c.key || cfpKey(c.cfpUrl))), [ws.cfps]);
  const profile = state.community.profile || EMPTY_PROFILE;
  const picks = useMemo(() => state.desk.cfps.filter((c) => c.pick && isOpen(c)).sort((a, b) => a.cfpClose.localeCompare(b.cfpClose)), [state.desk.cfps]);
  const soon = useMemo(() => firstTimerPicks(openCatalog, new Set(picks.map((c) => c.key || c.id))), [openCatalog, picks]);
  const toApply = applyQueue(state.desk.cfps).filter((c) => c.stage !== "Discovered").length;
  const addToDesk = (c: Cfp) => {
    update((w) => ({ ...w, cfps: w.cfps.some((x) => x.key === c.key) ? w.cfps : [c, ...w.cfps], dismissed: (w.dismissed || []).filter((k) => k !== c.key) }), true, "desk");
    flashRow(c.id);
  };
  const shortlist = (c: Cfp) => {
    update((w) => ({ ...w, cfps: w.cfps.some((x) => x.key === c.key) ? w.cfps : [{ ...c, stage: "Shortlisted" as Stage }, ...w.cfps] }), true, "community");
    flashRow(c.id);
  };
  const waiting = ws.feed.filter((f) => f.status === "PARSED" && !f.handled).length;
  const openTasks = ws.cfps.reduce((n, c) => n + c.tasks.filter((t) => !t.done).length, 0);
  const catCounts: Record<string, number> = { all: ws.cfps.length };
  for (const c of ws.cfps) catCounts[c.category] = (catCounts[c.category] || 0) + 1;

  const navItems: NavItem[] = mode === "desk"
    ? [
        { id: "overview", label: "Overview" },
        { id: "apply", label: "Apply", count: toApply, hot: toApply > 0 },
        { id: "table", label: "Pipeline", count: ws.cfps.length },
        { id: "calendar", label: "Calendar" },
        { id: "tasks", label: "Submitted & tasks", count: openTasks },
        { id: "explore", label: "All open CFPs", count: openCatalog.length },
        { id: "agent", label: "Agent feed", count: waiting, hot: waiting > 0 },
      ]
    : [
        { id: "picks", label: "This week's picks", count: picks.length },
        { id: "foryou", label: "For you" },
        { id: "explore", label: "Open CFPs", count: openCatalog.length },
        { id: "board", label: "My board", count: ws.cfps.length },
        { id: "agent", label: "Agent feed", count: waiting, hot: waiting > 0 },
      ];

  const syncAndShow = () => { if (!["board", "overview", "explore", "foryou"].includes(view)) setUi({ view: "agent" }); runSync(); };
  const toggleTask = (cfpId: string, taskId: string) => {
    const c = ws.cfps.find((x) => x.id === cfpId);
    if (c) patchCfp(cfpId, { tasks: c.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) });
  };

  const toggles: [keyof Filters, string][] = mode === "desk"
    ? [["travel", "Travel covered"], ["stay", "Accommodation covered"], ["remote", "Remote"], ["soon", "Closing < 7 days"]]
    : [["firstTime", "First-Time Friendly"], ["travel", "Travel Funded"], ["remote", "Remote"], ["apac", "India / APAC"]];
  const quickFilters = (
    <div className="mb-4 flex flex-wrap items-center gap-1.5">
      {filters.category !== "all" && (
        <Chip on onClick={() => setFilters({ ...filters, category: "all" })}>{catLabel(filters.category)} ✕</Chip>
      )}
      {toggles.map(([k, label]) => (
        <Chip key={k} on={!!filters[k]} onClick={() => setFilters({ ...filters, [k]: !filters[k] })}>{label}</Chip>
      ))}
      {visible.length !== ws.cfps.length && <span className="num ml-1 text-[11.5px] text-slate">{visible.length} of {ws.cfps.length}</span>}
    </div>
  );

  const titles: Record<string, [string, string]> = {
    overview: ["Speaking overview", "Welcome back, Kavisha. Here is what needs you this week."],
    table: [filters.category === "all" ? "Pipeline" : catLabel(filters.category), "Every CFP you are tracking. Click a cell to edit it."],
    calendar: ["Calendar", "CFP deadlines in orange, event days in navy."],
    tasks: ["Submitted & tasks", "What is left to do for talks already in flight."],
    agent: ["Agent feed", sourceNote],
    board: ["My board", "CFPs you shortlisted. Pick a topic, write the abstract, submit. Drag cards as you go."],
    apply: ["Apply", "Pick one of your talks, paste the proposal, tick the checks, submit on the CFP site."],
    picks: ["This week's picks", "CFPs Kavisha recommends, good first stages closing soon, and a digest to share."],
    explore: [mode === "desk" ? "All open CFPs" : "Open CFPs", `Every CFP still open across the agent's sources, soonest deadline first. ${updated}`],
    foryou: ["Find your CFP", `Tell us what you talk about and we'll rank the open CFPs for you. ${updated}`],
  };
  const [title, sub] = titles[view];

  const empty = (
    <DeskEmpty
      hasAny={ws.cfps.length > 0}
      onAdd={() => setAdding(true)}
      onSync={() => { setUi({ view: "agent" }); runSync(); }}
      onSample={() => update((w) => ({ ...w, cfps: [...seedCfps({ sample: true }), ...w.cfps] }))}
      onClear={() => setFilters(NO_FILTERS)}
    />
  );

  return (
    <div className="flex h-full">
      <Sidebar
        mode={mode}
        onMode={(m) => { setUi({ mode: m }); setOpenId(null); }}
        items={navItems}
        view={view}
        onView={(v) => { setUi({ view: v }); if (v === "overview") setFilters(NO_FILTERS); }}
        category={filters.category}
        onCategory={(c) => { setFilters({ ...filters, category: c }); if (mode === "desk" && !["table", "calendar", "tasks"].includes(view)) setUi({ view: "table" }); if (mode === "community" && view !== "board") setUi({ view: "explore" }); }}
        catCounts={catCounts}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        footer={
          <div className="flex items-center gap-1.5 text-[12.5px]">
            <button
              onClick={() => setUi({ theme: state.theme === "dark" ? "light" : "dark" })}
              className="h-7 rounded-xs bg-black/10 px-2.5 font-medium cursor-pointer hover:bg-black/15"
            >
              {state.theme === "dark" ? "Light mode" : "Dark mode"}
            </button>
            {mode === "desk" && <button onClick={() => setBackup(true)} className="h-7 rounded-xs px-2 cursor-pointer hover:bg-black/10">Backup</button>}
            <button onClick={undo} disabled={!canUndo} className="ml-auto h-7 rounded-xs px-2 cursor-pointer hover:bg-black/10 disabled:opacity-40 disabled:cursor-default" title="Undo (Ctrl+Z)">Undo</button>
          </div>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          query={filters.query}
          onQuery={(q) => { setFilters({ ...filters, query: q }); if (q && view === "overview") setUi({ view: "table" }); }}
          onMenu={() => setMenuOpen(true)}
          onSync={syncAndShow}
          syncing={syncing}
          onAdd={() => setAdding(true)}
        />
        <main className="flex-1 overflow-auto scroll-thin px-4 py-5 lg:px-8">
          <div className="mx-auto max-w-[1280px]">
            <PageHead
              title={title}
              sub={sub}
              right={view === "agent" ? (
                <Btn tone="accent" onClick={runSync} disabled={syncing}>{syncing ? "Running…" : mode === "community" ? "Run Live Sync" : "Run sync now"}</Btn>
              ) : mode === "community" && view === "board" && ws.cfps.length > 0 ? (
                <button className="text-[12px] text-slate underline underline-offset-2 cursor-pointer hover:text-navy" onClick={() => { update((w) => ({ ...resetCommunity(), profile: w.profile })); setFilters(NO_FILTERS); }}>
                  Clear board
                </button>
              ) : null}
            />

            {view === "overview" && (
              ws.cfps.length === 0 ? empty : (
                <div className="flex flex-col gap-4">
                  <StatRow cfps={ws.cfps} />
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                    <Panel title="CFP deadlines, next 8 weeks" right={<button className="text-[12px] text-slate hover:text-navy cursor-pointer" onClick={() => setUi({ view: "calendar" })}>Calendar →</button>}>
                      <DeadlineChart cfps={ws.cfps} />
                    </Panel>
                    <Panel title="Pipeline by stage">
                      <StageDonut cfps={ws.cfps} onStage={() => setUi({ view: "table" })} />
                    </Panel>
                  </div>
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                    <Panel title="Next deadlines" right={<button className="text-[12px] text-slate hover:text-navy cursor-pointer" onClick={() => setUi({ view: "table" })}>Pipeline →</button>}>
                      <NextDeadlines cfps={ws.cfps} onOpen={setOpenId} />
                    </Panel>
                    <Panel title="Open tasks">
                      <OpenTasks cfps={ws.cfps} onToggle={toggleTask} onAll={() => setUi({ view: "tasks" })} />
                    </Panel>
                  </div>
                  {ws.cfps.some((c) => c.sample) && <SampleNote onRemove={() => update((w) => ({ ...w, cfps: w.cfps.filter((c) => !c.sample) }))} />}
                </div>
              )
            )}

            {view === "table" && (
              <>
                {ws.cfps.length > 0 && quickFilters}
                <PipelineTable cfps={visible} onPatch={patchCfp} onOpen={setOpenId} flashIds={flash} emptyState={empty} />
                {ws.cfps.some((c) => c.sample) && <SampleNote onRemove={() => update((w) => ({ ...w, cfps: w.cfps.filter((c) => !c.sample) }))} />}
              </>
            )}
            {view === "calendar" && <>{quickFilters}<CalendarView cfps={visible} onOpen={setOpenId} /></>}
            {view === "tasks" && <TasksView cfps={visible} onPatch={patchCfp} onOpen={setOpenId} />}

            {view === "agent" && (
              <div className="mx-auto max-w-[760px] overflow-hidden rounded-md border border-line">
                <AgentPanel
                  mode={mode}
                  feed={ws.feed}
                  syncing={syncing}
                  current={current}
                  lastSync={ws.lastSync}
                  onAdd={addFromFeed}
                  onDismiss={dismiss}
                  onPaste={onPaste}
                  onClear={() => update((w) => ({ ...w, feed: [] }))}
                />
              </div>
            )}

            {view === "explore" && (
              <>
                <AskBar query={filters.query} onQuery={(query) => setFilters({ ...filters, query })} count={catalogVisible.length} total={openCatalog.length} />
                {quickFilters}
                <ExploreList cfps={catalogVisible} have={have} onAdd={mode === "desk" ? addToDesk : shortlist} addLabel={mode === "desk" ? "+ Add to desk" : "Shortlist"} onOpenLink={mode === "desk"} />
              </>
            )}

            {view === "apply" && (
              <ApplyPage cfps={ws.cfps} selected={applyId} onSelect={setApplyId} onPatch={patchCfp} />
            )}

            {view === "picks" && (
              <PicksPage picks={picks} soon={soon} have={have} onShortlist={shortlist} updated={updated} />
            )}

            {view === "foryou" && (
              <ForYou
                cfps={openCatalog}
                profile={profile}
                onProfile={(p) => update((w) => ({ ...w, profile: p }), false, "community")}
                have={have}
                onAdd={shortlist}
              />
            )}

            {view === "board" && (
              <div className="flex flex-col gap-4">
                <AgentBanner
                  sources={3}
                  foundThisWeek={openCatalog.length}
                  beginner={openCatalog.filter((c) => c.region === "India" || c.region === "APAC").length}
                  syncing={syncing}
                  current={current}
                  waiting={waiting}
                  onSync={runSync}
                  onFeed={() => setUi({ view: "agent" })}
                />
                <StatStrip cfps={openCatalog} />
                {ws.cfps.length === 0 ? (
                  <div className="rounded-md border border-dashed border-line-strong px-6 py-10 text-center text-[13px] text-slate">
                    Your board is empty. <button className="text-navy underline underline-offset-2 cursor-pointer" onClick={() => setUi({ view: "foryou" })}>Find CFPs for you</button> or <button className="text-navy underline underline-offset-2 cursor-pointer" onClick={() => setUi({ view: "explore" })}>browse all open ones</button>, then shortlist.
                  </div>
                ) : (
                  <>
                    {quickFilters}
                    <Board cfps={visible} onMove={move} onOpen={setOpenId} flashIds={flash} />
                  </>
                )}
                <p className="text-[12px] text-slate">Every event here comes from public CFP lists. Check the CFP page before you submit.</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {openCfp && mode === "desk" && (
        <Drawer
          cfp={openCfp}
          onClose={() => setOpenId(null)}
          onPatch={(p) => patchCfp(openCfp.id, p)}
          onNotes={(notes) => patchCfp(openCfp.id, { notes }, false)}
          onApply={() => { setApplyId(openCfp.id); setUi({ view: "apply" }); setOpenId(null); }}
          onDelete={() => { update((w) => ({ ...w, cfps: w.cfps.filter((c) => c.id !== openCfp.id), dismissed: openCfp.key ? [...new Set([...(w.dismissed || []), openCfp.key])] : w.dismissed })); setOpenId(null); }}
        />
      )}
      {openCfp && mode === "community" && (
        <DetailModal
          cfp={openCfp}
          onClose={() => setOpenId(null)}
          onMove={(s) => move(openCfp.id, s)}
          onStarter={(abstract) => !openCfp.notes.abstract && patchCfp(openCfp.id, { notes: { ...openCfp.notes, abstract } }, false)}
        />
      )}
      {adding && <AddCfpDialog onClose={() => setAdding(false)} onAdd={addCfp} />}
      {backup && (
        <BackupDialog
          data={state.desk}
          onClose={() => setBackup(false)}
          onRestore={(w) => { update(() => w); setBackup(false); }}
        />
      )}
    </div>
  );
}

function SampleNote({ onRemove }: { onRemove: () => void }) {
  return (
    <p className="mt-3 text-[12px] text-slate">
      Rows marked sample are made-up events for trying the desk.{" "}
      <button className="underline underline-offset-2 cursor-pointer hover:text-navy" onClick={onRemove}>Remove sample rows</button>
    </p>
  );
}

function DeskEmpty({ hasAny, onAdd, onSync, onSample, onClear }: {
  hasAny: boolean; onAdd: () => void; onSync: () => void; onSample: () => void; onClear: () => void;
}) {
  if (hasAny)
    return (
      <div className="rounded-sm border border-dashed border-line-strong bg-white/70 px-6 py-10 text-center text-[13px] text-slate">
        No CFPs match these filters. <button className="text-navy underline underline-offset-2 cursor-pointer" onClick={onClear}>Clear filters</button>
      </div>
    );
  return (
    <div className="grid gap-px overflow-hidden rounded-sm border border-line bg-line md:grid-cols-3">
      {[
        { t: "Pull from your agent", d: "Loads today's open CFPs from the agent and adds the ones that fit your talks. Your edits are kept.", b: <Btn tone="primary" onClick={onSync}>Run sync now</Btn> },
        { t: "Add one by hand", d: "Paste a CFP link, deadline, event date, and whether travel and the hotel are covered.", b: <Btn onClick={onAdd}>+ Add CFP</Btn> },
        { t: "Try it with sample rows", d: "Eleven made-up events, marked sample, so you can feel the table, calendar and tasks. Remove them in one click.", b: <Btn onClick={onSample}>Load sample rows</Btn> },
      ].map((x) => (
        <div key={x.t} className="flex flex-col bg-white p-5">
          <h3 className="text-[14px] font-semibold">{x.t}</h3>
          <p className="mt-1 mb-4 flex-1 text-[13px] text-slate">{x.d}</p>
          <div>{x.b}</div>
        </div>
      ))}
    </div>
  );
}

