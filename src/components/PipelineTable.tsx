import { useState } from "react";
import { range, short } from "../lib/dates";
import { byDeadline } from "../lib/filter";
import type { Category, Cfp, Stage } from "../types";
import { CATEGORIES, STAY, TRAVEL } from "../types";
import { defaultTasks } from "../data/sample";
import { Countdown, CoverPill, StageSelect, cx } from "./ui";

type SortKey = "close" | "event" | "name" | "status";

export function PipelineTable({ cfps, onPatch, onOpen, flashIds, emptyState }: {
  cfps: Cfp[]; onPatch: (id: string, p: Partial<Cfp>) => void; onOpen: (id: string) => void;
  flashIds: Set<string>; emptyState: React.ReactNode;
}) {
  const [sort, setSort] = useState<SortKey>("close");
  const rows = [...cfps].sort((a, b) => {
    if (sort === "event") return (a.eventStart || "9").localeCompare(b.eventStart || "9");
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "status") return STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || byDeadline(a, b);
    return byDeadline(a, b);
  });

  const setStage = (c: Cfp, stage: Stage) => {
    const patch: Partial<Cfp> = { stage };
    if ((stage === "Submitted" || stage === "Accepted") && c.tasks.length === 0) patch.tasks = defaultTasks(stage);
    onPatch(c.id, patch);
  };

  if (!cfps.length) return <>{emptyState}</>;

  const Th = ({ k, children, className }: { k?: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={cx("h-8 px-1.5 text-left text-[11.5px] font-medium text-slate whitespace-nowrap border-b border-line bg-sunken", className)}>
      {k ? (
        <button onClick={() => setSort(k)} className={cx("cursor-pointer hover:text-navy", sort === k && "text-navy font-semibold")}>
          {children}{sort === k && <span className="text-ver"> ↓</span>}
        </button>
      ) : children}
    </th>
  );

  return (
    <div className="overflow-auto scroll-thin rounded-sm border border-line bg-white">
      <table className="w-full min-w-[900px] border-collapse text-[13px]">
        <thead className="sticky top-0 z-10">
          <tr>
            <Th k="name" className="pl-3">Event & location</Th>
            <Th>Category</Th>
            <Th k="close">CFP closes</Th>
            <Th k="event">Event</Th>
            <Th>Travel</Th>
            <Th>Stay</Th>
            <Th>Honorarium</Th>
            <Th k="status">Status</Th>
            <Th className="pr-3 text-right"><span className="sr-only">Notes</span></Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => {
            const dim = c.stage === "Rejected";
            const hasNotes = !!(c.notes.abstract || c.notes.freeform || c.notes.title);
            return (
              <tr key={c.id} className={cx("group border-b border-line/70 last:border-0 hover:bg-sunken", flashIds.has(c.id) && "flash", dim && "text-mute")}>
                <td className="py-1.5 pl-3 pr-2 align-middle">
                  <div className="flex items-center gap-2">
                    <InlineText value={c.name} onCommit={(name) => onPatch(c.id, { name })} className="font-medium" />
                    {c.sample && <span className="num text-[10px] text-mute border border-line rounded-xs px-1">sample</span>}
                    {c.agentPageId && <span className="num text-[10px] text-slate" title="From the speaking agent (Notion)">◆</span>}
                  </div>
                  <div className="text-[12px] text-slate flex items-center gap-1">
                    <InlineText value={c.city} placeholder="City" onCommit={(city) => onPatch(c.id, { city })} />
                    {c.country && <span>· {c.country}</span>}
                    {c.format !== "In person" && <span className="num text-[10.5px] text-mute">· {c.format.toLowerCase()}</span>}
                  </div>
                </td>
                <td className="px-1.5">
                  <select
                    value={c.category}
                    onChange={(e) => onPatch(c.id, { category: e.target.value as Category })}
                    className="appearance-none bg-transparent text-[12px] text-slate cursor-pointer outline-none rounded-xs px-1 py-0.5 hover:bg-paper"
                    aria-label="Category"
                  >
                    {CATEGORIES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                  </select>
                </td>
                <td className="px-1.5">
                  <div className="flex items-center gap-2">
                    <DateField value={c.cfpClose} onChange={(cfpClose) => onPatch(c.id, { cfpClose })} label="CFP closing date" />
                    {!dim && c.stage !== "Accepted" && c.stage !== "Submitted" && <Countdown date={c.cfpClose} />}
                  </div>
                </td>
                <td className="px-1.5">
                  <DateField
                    value={c.eventStart}
                    display={range(c.eventStart, c.eventEnd)}
                    onChange={(eventStart) => onPatch(c.id, { eventStart, eventEnd: c.eventEnd && c.eventEnd >= eventStart ? c.eventEnd : eventStart })}
                    label="Event start date"
                  />
                </td>
                <td className="px-1.5"><CoverPill label="Travel" value={c.travel} options={TRAVEL} onChange={(travel) => onPatch(c.id, { travel })} /></td>
                <td className="px-1.5"><CoverPill label="Accommodation" value={c.stay} options={STAY} onChange={(stay) => onPatch(c.id, { stay })} /></td>
                <td className="px-1.5 text-[12px] text-slate">
                  <InlineText value={c.honorarium} placeholder="—" onCommit={(honorarium) => onPatch(c.id, { honorarium })} />
                </td>
                <td className="px-1.5"><StageSelect value={c.stage} onChange={(s) => setStage(c, s)} /></td>
                <td className="pr-3 pl-2 text-right">
                  <button
                    onClick={() => onOpen(c.id)}
                    className={cx(
                      "num h-6 rounded-xs border px-2 text-[11px] cursor-pointer whitespace-nowrap",
                      hasNotes ? "border-navy/30 text-navy bg-paper" : "border-line text-slate hover:text-navy hover:border-line-strong",
                    )}
                  >
                    {hasNotes ? "notes ●" : "notes"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const STAGE_ORDER: Record<Stage, number> = { Drafting: 0, Shortlisted: 1, Discovered: 2, Submitted: 3, Accepted: 4, Rejected: 5 };

export function InlineText({ value, onCommit, className, placeholder }: {
  value: string; onCommit: (v: string) => void; className?: string; placeholder?: string;
}) {
  const [editing, setEditing] = useState(false);
  if (editing)
    return (
      <input
        autoFocus
        defaultValue={value}
        onBlur={(e) => { setEditing(false); if (e.target.value.trim() !== value) onCommit(e.target.value.trim()); }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className={cx("w-full min-w-[80px] rounded-xs border border-navy/40 bg-white px-1 -mx-1 outline-none", className)}
      />
    );
  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      title="Click to edit"
      className={cx("truncate text-left cursor-text rounded-xs px-1 -mx-1 hover:bg-paper", !value && "text-mute", className)}
    >
      {value || placeholder}
    </button>
  );
}

function DateField({ value, onChange, label, display }: { value: string; onChange: (v: string) => void; label: string; display?: string }) {
  return (
    <label className="relative inline-flex items-center cursor-pointer rounded-xs px-1 -mx-1 hover:bg-paper" title={`${label}: click to change`}>
      <span className={cx("num text-[12px] whitespace-nowrap", !value && "text-mute")}>{display ?? short(value)}</span>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="absolute inset-0 opacity-0 cursor-pointer"
        onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
      />
    </label>
  );
}
