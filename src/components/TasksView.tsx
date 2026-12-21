import { useState } from "react";
import { daysUntil, range, short } from "../lib/dates";
import { uid } from "../data/sample";
import type { Cfp, Task } from "../types";
import { CoverPill, StageDot, cx } from "./ui";

export function TasksView({ cfps, onPatch, onOpen }: {
  cfps: Cfp[]; onPatch: (id: string, p: Partial<Cfp>) => void; onOpen: (id: string) => void;
}) {
  const inFlight = cfps
    .filter((c) => c.stage === "Submitted" || c.stage === "Accepted" || c.tasks.length > 0)
    .sort((a, b) => (a.stage === "Accepted" ? -1 : 0) - (b.stage === "Accepted" ? -1 : 0) || (a.eventStart || "9").localeCompare(b.eventStart || "9"));
  const open = inFlight.reduce((n, c) => n + c.tasks.filter((t) => !t.done).length, 0);
  const [hideDone, setHideDone] = useState(false);

  if (!inFlight.length)
    return (
      <div className="rounded-sm border border-dashed border-line-strong bg-white/70 px-6 py-12 text-center">
        <p className="text-[14px] font-medium">Nothing submitted yet</p>
        <p className="mt-1 text-[13px] text-slate">Set a CFP's status to Submitted and its checklist (bio, headshot, travel, slides) appears here.</p>
      </div>
    );

  return (
    <div>
      <div className="mb-3 flex items-center gap-3 text-[12.5px] text-slate">
        <span><span className="num text-navy font-semibold">{inFlight.length}</span> in flight</span>
        <span><span className="num text-ver font-semibold">{open}</span> open tasks</span>
        <label className="ml-auto flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="accent-ver" />
          Hide finished tasks
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {inFlight.map((c) => <TaskCard key={c.id} cfp={c} hideDone={hideDone} onPatch={onPatch} onOpen={onOpen} />)}
      </div>
    </div>
  );
}

function TaskCard({ cfp: c, hideDone, onPatch, onOpen }: {
  cfp: Cfp; hideDone: boolean; onPatch: (id: string, p: Partial<Cfp>) => void; onOpen: (id: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const done = c.tasks.filter((t) => t.done).length;
  const pct = c.tasks.length ? Math.round((done / c.tasks.length) * 100) : 0;
  const setTasks = (tasks: Task[]) => onPatch(c.id, { tasks });
  const toEvent = daysUntil(c.eventStart);

  return (
    <section className="flex flex-col rounded-sm border border-line bg-white">
      <header className="border-b border-line px-3 pt-2.5 pb-2">
        <div className="flex items-start gap-2">
          <button onClick={() => onOpen(c.id)} className="min-w-0 flex-1 text-left cursor-pointer group">
            <h3 className="truncate text-[14px] font-semibold group-hover:underline decoration-line-strong underline-offset-2">{c.name}</h3>
            <p className="text-[12px] text-slate">{c.city}{c.country && `, ${c.country}`} · <span className="num">{range(c.eventStart, c.eventEnd)}</span>
              {toEvent !== null && toEvent >= 0 && <span className="num text-mute"> · in {toEvent}d</span>}
            </p>
          </button>
          <span className="flex items-center gap-1.5 text-[12px]"><StageDot stage={c.stage} />{c.stage}</span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-[11.5px] text-slate">
          Travel <CoverPill label="Travel" value={c.travel} options={[c.travel]} />
          Stay <CoverPill label="Accommodation" value={c.stay} options={[c.stay]} />
          <span className="num ml-auto">{done}/{c.tasks.length}</span>
        </div>
        <div className="mt-1.5 h-[3px] bg-line/70">
          <div className="h-full bg-navy transition-[width]" style={{ width: `${pct}%` }} />
        </div>
      </header>
      <ul className="flex-1 py-1">
        {c.tasks.filter((t) => !(hideDone && t.done)).map((t) => (
          <li key={t.id} className="group flex items-center gap-2.5 px-3 py-[5px] hover:bg-paper">
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => setTasks(c.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
              className="size-[14px] accent-ver cursor-pointer"
              aria-label={t.text}
            />
            <span className={cx("flex-1 text-[13px]", t.done && "text-mute line-through decoration-mute/60")}>{t.text}</span>
            <button
              onClick={() => setTasks(c.tasks.filter((x) => x.id !== t.id))}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[12px] text-mute hover:text-ver cursor-pointer"
              aria-label={`Remove ${t.text}`}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <form
        className="flex border-t border-line"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          setTasks([...c.tasks, { id: uid("t"), text: draft.trim(), done: false }]);
          setDraft("");
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task, press Enter"
          className="h-9 flex-1 bg-transparent px-3 text-[12.5px] outline-none placeholder:text-mute"
          aria-label={`Add task for ${c.name}`}
        />
        {c.cfpClose && <span className="num self-center pr-3 text-[11px] text-mute">CFP {short(c.cfpClose)}</span>}
      </form>
    </section>
  );
}
