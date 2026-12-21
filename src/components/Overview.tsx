import { addDays, daysUntil, short, today } from "../lib/dates";
import { byDeadline, isOpen } from "../lib/filter";
import type { Cfp, Stage } from "../types";
import { STAGES } from "../types";
import { Countdown, CoverPill, StageDot, cx } from "./ui";

const ACTIVE: Stage[] = ["Discovered", "Shortlisted", "Drafting"];

export function Panel({ title, right, children, className }: { title: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx("flex flex-col rounded-md border border-line bg-white", className)}>
      <header className="flex items-center gap-2 px-4 pt-3.5 pb-2">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        <div className="ml-auto">{right}</div>
      </header>
      <div className="flex-1 px-4 pb-4">{children}</div>
    </section>
  );
}

export function StatCard({ label, badge, value, sub, hot }: { label: string; badge: string; value: number; sub: string; hot?: boolean }) {
  return (
    <div className="rounded-md border border-line bg-white px-4 py-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-slate">{label}</span>
        <span className={cx("rounded-xs px-1.5 text-[10px] font-semibold leading-[18px]", hot ? "bg-ver text-white" : "bg-calm text-slate")}>{badge}</span>
      </div>
      <p className={cx("num mt-2 text-[28px] font-semibold leading-none tracking-tight", hot ? "text-ver" : "text-navy")}>{value}</p>
      <p className="mt-2 truncate text-[12px] text-slate">{sub}</p>
    </div>
  );
}

export function StatRow({ cfps }: { cfps: Cfp[] }) {
  const open = cfps.filter((c) => ACTIVE.includes(c.stage) && isOpen(c));
  const week = open.filter((c) => (daysUntil(c.cfpClose) ?? 99) <= 7);
  const next = [...open].sort(byDeadline)[0];
  const submitted = cfps.filter((c) => c.stage === "Submitted");
  const accepted = cfps.filter((c) => c.stage === "Accepted");
  const tbd = [...submitted, ...accepted].filter((c) => c.travel === "TBD").length;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Open CFPs" badge="NOW" value={open.length} sub={`${open.filter((c) => c.travel === "Yes" || c.travel === "Partial").length} with travel support`} />
      <StatCard label="Closing this week" badge="7 DAYS" value={week.length} hot={week.length > 0} sub={next ? `next: ${next.name}, ${short(next.cfpClose)}` : "nothing open"} />
      <StatCard label="Submitted" badge="IN FLIGHT" value={submitted.length} sub={tbd ? `${tbd} still waiting on travel` : "travel sorted for all"} />
      <StatCard label="Accepted" badge="TALKS" value={accepted.length} sub={accepted[0] ? `next: ${accepted[0].name}` : "none yet"} />
    </div>
  );
}

/** CFP deadlines per week for the next 8 weeks. */
export function DeadlineChart({ cfps }: { cfps: Cfp[] }) {
  const t = today();
  const live = cfps.filter((c) => ACTIVE.includes(c.stage) && c.cfpClose);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const from = addDays(t, i * 7), to = addDays(t, i * 7 + 6);
    const items = live.filter((c) => c.cfpClose >= from && c.cfpClose <= to);
    return { from, items, travel: items.filter((c) => c.travel === "Yes" || c.travel === "Partial").length };
  });
  const max = Math.max(3, ...weeks.map((w) => w.items.length));
  return (
    <div>
      <div className="flex h-[250px] items-end gap-2 border-b border-line">
        {weeks.map((w, i) => (
          <div key={w.from} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={w.items.map((c) => c.name).join(", ") || "No deadlines"}>
            <span className={cx("num text-[11px]", w.items.length ? "text-navy" : "text-mute")}>{w.items.length || ""}</span>
            <div className="flex w-full max-w-[44px] flex-col justify-end overflow-hidden rounded-t-xs" style={{ height: `${(w.items.length / max) * 82}%` }}>
              <div className={cx("w-full", i === 0 ? "bg-ver" : "bg-navy")} style={{ height: `${w.items.length ? ((w.items.length - w.travel) / w.items.length) * 100 : 0}%` }} />
              <div className={cx("w-full", i === 0 ? "bg-ver/60" : "bg-navy/55")} style={{ height: `${w.items.length ? (w.travel / w.items.length) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2">
        {weeks.map((w, i) => (
          <span key={w.from} className="num flex-1 text-center text-[10.5px] text-slate">{i === 0 ? "this wk" : short(w.from)}</span>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-4 text-[11.5px] text-slate">
        <span className="flex items-center gap-1.5"><span className="size-[8px] rounded-[1px] bg-navy" />Deadlines</span>
        <span className="flex items-center gap-1.5"><span className="size-[8px] rounded-[1px] bg-navy/55" />of which travel is covered</span>
        <span className="flex items-center gap-1.5"><span className="size-[8px] rounded-[1px] bg-ver" />This week</span>
      </p>
    </div>
  );
}

const STAGE_COLOR: Record<Stage, string> = {
  Discovered: "var(--color-mute)",
  Shortlisted: "var(--color-slate)",
  Drafting: "var(--color-warn)",
  Submitted: "var(--color-navy)",
  Accepted: "var(--color-ok)",
  Rejected: "var(--color-line-strong)",
};

export function StageDonut({ cfps, onStage }: { cfps: Cfp[]; onStage: (s: Stage) => void }) {
  const total = cfps.length;
  const r = 52, len = 2 * Math.PI * r;
  let offset = 0;
  const rows = STAGES.map((s) => ({ s, n: cfps.filter((c) => c.stage === s).length, travel: cfps.filter((c) => c.stage === s && c.travel === "Yes").length }));
  return (
    <div>
      <div className="relative mx-auto size-[150px]">
        <svg viewBox="0 0 130 130" className="size-full -rotate-90">
          <circle cx="65" cy="65" r={r} fill="none" stroke="var(--color-calm)" strokeWidth="14" />
          {total > 0 && rows.map(({ s, n }) => {
            const dash = (n / total) * len;
            const el = n ? <circle key={s} cx="65" cy="65" r={r} fill="none" stroke={STAGE_COLOR[s]} strokeWidth="14" strokeDasharray={`${Math.max(dash - 1.5, 0)} ${len}`} strokeDashoffset={-offset} /> : null;
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-slate">Total</span>
          <span className="num text-[24px] font-semibold leading-none">{total}</span>
        </div>
      </div>
      <table className="mt-3 w-full text-[12.5px]">
        <thead>
          <tr className="text-left text-[11px] text-slate">
            <th className="py-1 font-medium">Stage</th>
            <th className="py-1 text-right font-medium">CFPs</th>
            <th className="py-1 text-right font-medium">Travel paid</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ s, n, travel }) => (
            <tr key={s} className="border-t border-line/70">
              <td className="py-[5px]">
                <button onClick={() => onStage(s)} className="flex items-center gap-2 cursor-pointer hover:underline underline-offset-2">
                  <span className="size-[8px] rounded-[1px]" style={{ background: STAGE_COLOR[s] }} />{s}
                </button>
              </td>
              <td className="num py-[5px] text-right">{n}</td>
              <td className="num py-[5px] text-right text-slate">{travel}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function NextDeadlines({ cfps, onOpen }: { cfps: Cfp[]; onOpen: (id: string) => void }) {
  const rows = cfps.filter((c) => ACTIVE.includes(c.stage) && isOpen(c) && c.cfpClose).sort(byDeadline).slice(0, 6);
  if (!rows.length) return <p className="py-6 text-[13px] text-slate">No open deadlines.</p>;
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr className="text-left text-[11px] text-slate">
          <th className="py-1 font-medium">Event</th>
          <th className="py-1 font-medium">Closes</th>
          <th className="hidden py-1 font-medium sm:table-cell">Travel</th>
          <th className="hidden py-1 font-medium sm:table-cell">Stay</th>
          <th className="py-1 font-medium">Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((c) => (
          <tr key={c.id} onClick={() => onOpen(c.id)} className="cursor-pointer border-t border-line/70 hover:bg-sunken">
            <td className="py-2 pr-2">
              <span className="block truncate font-medium">{c.name}</span>
              <span className="block text-[11.5px] text-slate">{c.city}</span>
            </td>
            <td className="py-2 pr-2"><span className="flex items-center gap-2"><span className="num text-[12px]">{short(c.cfpClose)}</span><Countdown date={c.cfpClose} compact /></span></td>
            <td className="hidden py-2 pr-2 sm:table-cell"><CoverPill label="Travel" value={c.travel} options={[c.travel]} /></td>
            <td className="hidden py-2 pr-2 sm:table-cell"><CoverPill label="Accommodation" value={c.stay} options={[c.stay]} /></td>
            <td className="py-2"><span className="flex items-center gap-1.5 text-[12px]"><StageDot stage={c.stage} />{c.stage}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function OpenTasks({ cfps, onToggle, onAll }: { cfps: Cfp[]; onToggle: (cfpId: string, taskId: string) => void; onAll: () => void }) {
  const items = cfps
    .filter((c) => c.stage === "Submitted" || c.stage === "Accepted")
    .sort((a, b) => (a.eventStart || "9").localeCompare(b.eventStart || "9"))
    .flatMap((c) => c.tasks.filter((t) => !t.done).map((t) => ({ c, t })));
  if (!items.length) return <p className="py-6 text-[13px] text-slate">No open tasks. Submitted CFPs get a checklist here.</p>;
  return (
    <div>
      <ul>
        {items.slice(0, 6).map(({ c, t }) => (
          <li key={t.id} className="flex items-center gap-2.5 border-t border-line/70 py-2 first:border-0">
            <input type="checkbox" checked={false} onChange={() => onToggle(c.id, t.id)} className="size-[14px] accent-ver cursor-pointer" aria-label={t.text} />
            <span className="flex-1 truncate text-[13px]">{t.text}</span>
            <span className="truncate text-[11.5px] text-slate max-w-[45%]">{c.name}</span>
          </li>
        ))}
      </ul>
      {items.length > 6 && <button onClick={onAll} className="mt-2 text-[12px] text-ver-ink underline underline-offset-2 cursor-pointer">All {items.length} tasks</button>}
    </div>
  );
}
