import { useMemo, useState } from "react";
import { addDays, daysUntil, fromYmd, isBetween, monthLabel, short, toYmd, today } from "../lib/dates";
import type { Cfp } from "../types";
import { calendarFile } from "../lib/planner";
import { Btn, CoverPill, cx } from "./ui";

type Mark = { cfp: Cfp; kind: "cfp" | "event" };

export function CalendarView({ cfps, onOpen }: { cfps: Cfp[]; onOpen: (id: string) => void }) {
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [layers, setLayers] = useState({ cfp: true, event: true });
  const live = cfps.filter((c) => c.stage !== "Rejected");

  const days = useMemo(() => {
    const first = new Date(cursor.y, cursor.m, 1);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const start = toYmd(new Date(cursor.y, cursor.m, 1 - offset));
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [cursor]);

  const marksFor = (d: string): Mark[] => {
    const out: Mark[] = [];
    for (const c of live) {
      if (layers.cfp && c.cfpClose === d) out.push({ cfp: c, kind: "cfp" });
      if (layers.event && isBetween(d, c.eventStart, c.eventEnd)) out.push({ cfp: c, kind: "event" });
    }
    return out;
  };

  // Two events you're committed to (or pursuing) on the same day = a travel conflict.
  const committed = live.filter((c) => c.stage !== "Discovered");
  const clash = (d: string) => committed.filter((c) => isBetween(d, c.eventStart, c.eventEnd)).length > 1;

  const t = today();
  const move = (n: number) => setCursor(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const exportCalendar = () => {
    const rows = cfps.map((c) => ({ url: c.cfpUrl, title: c.name, deadline: c.cfpClose || null, status: c.stage, notes: "" }));
    const url = URL.createObjectURL(new Blob([calendarFile(rows)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "off-tangent-deadlines.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const agenda = live
    .flatMap((c) => [
      c.cfpClose && { d: c.cfpClose, cfp: c, kind: "cfp" as const },
      c.eventStart && { d: c.eventStart, cfp: c, kind: "event" as const },
    ])
    .filter((x): x is { d: string; cfp: Cfp; kind: "cfp" | "event" } => !!x && (daysUntil(x.d) ?? -1) >= 0 && (daysUntil(x.d) ?? 999) <= 120)
    .filter((x) => layers[x.kind])
    .sort((a, b) => a.d.localeCompare(b.d));

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="rounded-sm border border-line bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-3 py-2">
          <h2 className="text-[15px] font-semibold tracking-tight w-[150px]">{monthLabel(cursor.y, cursor.m)}</h2>
          <div className="flex gap-1">
            <Btn size="sm" onClick={() => move(-1)} aria-label="Previous month">←</Btn>
            <Btn size="sm" onClick={() => setCursor({ y: now.getFullYear(), m: now.getMonth() })}>Today</Btn>
            <Btn size="sm" onClick={() => move(1)} aria-label="Next month">→</Btn>
          </div>
          <Btn size="sm" onClick={exportCalendar}>Export calendar</Btn>
          <div className="ml-auto flex items-center gap-3 text-[12px]">
            <Layer on={layers.cfp} onClick={() => setLayers((l) => ({ ...l, cfp: !l.cfp }))} color="bg-ver">CFP closes</Layer>
            <Layer on={layers.event} onClick={() => setLayers((l) => ({ ...l, event: !l.event }))} color="bg-navy">Event days</Layer>
          </div>
        </div>
        <div className="grid grid-cols-7 border-b border-line text-[11px] text-slate">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="px-2 py-1.5">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const inMonth = fromYmd(d).getMonth() === cursor.m;
            const marks = marksFor(d);
            const isClash = layers.event && clash(d);
            return (
              <div
                key={d}
                className={cx(
                  "min-h-[104px] border-line p-1.5",
                  i % 7 !== 6 && "border-r",
                  i < 35 && "border-b",
                  !inMonth && "bg-sunken",
                  isClash && "bg-[repeating-linear-gradient(135deg,transparent,transparent_5px,var(--color-ver-soft)_5px,var(--color-ver-soft)_6px)]",
                )}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className={cx(
                    "num text-[11px]",
                    d === t ? "rounded-xs bg-ver px-1 text-white font-semibold" : inMonth ? "text-navy" : "text-mute",
                  )}>
                    {fromYmd(d).getDate()}
                  </span>
                  {isClash && <span className="num text-[10px] text-ver-ink" title="Two events you are pursuing overlap">clash</span>}
                </div>
                <div className="flex flex-col gap-[3px]">
                  {marks.slice(0, 4).map((mk) => (
                    <button
                      key={mk.kind + mk.cfp.id}
                      onClick={() => onOpen(mk.cfp.id)}
                      title={`${mk.kind === "cfp" ? "CFP closes" : "Event"}: ${mk.cfp.name}`}
                      className={cx(
                        "truncate rounded-xs px-1.5 py-[1px] text-left text-[11px] leading-[16px] cursor-pointer",
                        mk.kind === "cfp" ? "bg-ver text-white hover:brightness-95" : "bg-navy text-white hover:bg-navy-soft",
                        mk.kind === "event" && mk.cfp.stage === "Discovered" && "bg-white !text-navy border border-navy/60",
                      )}
                    >
                      {mk.cfp.name}
                    </button>
                  ))}
                  {marks.length > 4 && <span className="num text-[10.5px] text-slate pl-1">+{marks.length - 4} more</span>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="border-t border-line px-3 py-2 text-[11.5px] text-slate">
          Solid navy = events you are pursuing. Outlined = discovered only. Hatched days = two pursued events overlap.
        </p>
      </div>

      <aside className="rounded-sm border border-line bg-white">
        <div className="border-b border-line px-3 py-2.5">
          <h2 className="text-[13px] font-semibold">Next 120 days</h2>
        </div>
        <ol className="max-h-[680px] overflow-auto scroll-thin">
          {agenda.length === 0 && <li className="px-3 py-6 text-[12.5px] text-slate">Nothing dated yet.</li>}
          {agenda.map((a) => (
            <li key={a.kind + a.cfp.id}>
              <button onClick={() => onOpen(a.cfp.id)} className="flex w-full items-start gap-2.5 border-b border-line/70 px-3 py-2 text-left hover:bg-paper cursor-pointer">
                <span className={cx("mt-[5px] size-[7px] shrink-0 rounded-[1px]", a.kind === "cfp" ? "bg-ver" : "bg-navy")} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium">{a.cfp.name}</span>
                  <span className="block text-[11.5px] text-slate">{a.kind === "cfp" ? "CFP closes" : `Event · ${a.cfp.city}`}</span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <span className="num text-[11.5px]">{short(a.d)}</span>
                  {a.kind === "event" && <CoverPill label="Travel" value={a.cfp.travel} options={[a.cfp.travel]} />}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}

function Layer({ on, onClick, color, children }: { on: boolean; onClick: () => void; color: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={cx("flex items-center gap-1.5 cursor-pointer", on ? "text-navy" : "text-mute line-through")}>
      <span className={cx("size-[9px] rounded-[1px]", on ? color : "bg-line")} />
      {children}
    </button>
  );
}
