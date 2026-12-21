import { useEffect, useState } from "react";
import { daysUntil, range, short } from "../lib/dates";
import { byDeadline, isOpen } from "../lib/filter";
import { Markdown, starterOutline } from "../lib/markdown";
import type { Cfp, Stage } from "../types";
import { Badge, Btn, Countdown, CoverPill, catLabel, cx } from "./ui";

const COLUMNS: { id: string; label: string; hint: string; stages: Stage[]; drop: Stage }[] = [
  { id: "found", label: "Open CFPs found", hint: "The agent found these. Pick what excites you.", stages: ["Discovered"], drop: "Discovered" },
  { id: "short", label: "Shortlisted", hint: "Worth a proposal. Check the topic fits you.", stages: ["Shortlisted"], drop: "Shortlisted" },
  { id: "draft", label: "Drafting abstract", hint: "Use the starter outline. Ship it before the deadline.", stages: ["Drafting"], drop: "Drafting" },
  { id: "sent", label: "Submitted", hint: "Done. Now wait, and prep the next one.", stages: ["Submitted", "Accepted", "Rejected"], drop: "Submitted" },
];

export function AgentBanner({ sources, foundThisWeek, beginner, syncing, current, waiting, onSync, onFeed }: {
  sources: number; foundThisWeek: number; beginner: number; syncing: boolean; current: string;
  waiting: number; onSync: () => void; onFeed: () => void;
}) {
  return (
    <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 overflow-hidden rounded-sm border border-navy bg-navy px-4 py-2.5 text-white">
      <span className="flex items-center gap-2 text-[12px] font-semibold">
        <span className={cx("size-[7px] rounded-full", syncing ? "bg-ver animate-pulse" : "bg-ok")} />
        Agent in action
      </span>
      <p className="num text-[12.5px] text-white/85">
        {syncing ? (
          <>{current}<span className="caret">▍</span></>
        ) : (
          <>Parsing <b className="text-white">{sources}</b> sources · <b className="text-white">{foundThisWeek}</b> CFPs open right now · <b className="text-ver">{beginner}</b> in India or APAC</>
        )}
      </p>
      <span className="ml-auto flex items-center gap-3">
        {waiting > 0 && !syncing && (
          <button onClick={onFeed} className="text-[12.5px] text-white underline decoration-ver underline-offset-4 cursor-pointer">{waiting} new finds to review →</button>
        )}
        <Btn tone="accent" size="sm" onClick={onSync} disabled={syncing}>{syncing ? "Syncing…" : "Run Live Sync"}</Btn>
      </span>
      {syncing && <div className="scanbar absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-white/10" />}
    </div>
  );
}

export function StatStrip({ cfps }: { cfps: Cfp[] }) {
  const open = cfps.filter(isOpen);
  const week = open.filter((c) => (daysUntil(c.cfpClose) ?? 99) <= 7);
  const travel = open.filter((c) => c.travel === "Yes" || c.travel === "Partial");
  const stats = [
    { n: open.length, label: "Open CFPs indexed", sub: `${cfps.length} tracked in total` },
    { n: week.length, label: "Closing this week", sub: week.length ? `next: ${[...week].sort(byDeadline)[0].name}` : "nothing urgent", hot: week.length > 0 },
    { n: travel.length, label: "With travel support", sub: `${open.filter((c) => c.stay === "Yes").length} also cover the hotel` },
  ];
  return (
    <div className="grid grid-cols-1 border border-line bg-white sm:grid-cols-3 rounded-sm">
      {stats.map((s, i) => (
        <div key={s.label} className={cx("px-4 py-3", i > 0 && "border-t sm:border-t-0 sm:border-l border-line")}>
          <div className="flex items-baseline gap-2.5">
            <span className={cx("num text-[30px] font-semibold leading-none tracking-tight", s.hot ? "text-ver" : "text-navy")}>{s.n}</span>
            <span className="text-[13px] font-medium">{s.label}</span>
          </div>
          <p className="mt-1 truncate text-[12px] text-slate">{s.sub}</p>
        </div>
      ))}
    </div>
  );
}

export function Board({ cfps, onMove, onOpen, flashIds }: {
  cfps: Cfp[]; onMove: (id: string, s: Stage) => void; onOpen: (id: string) => void; flashIds: Set<string>;
}) {
  const [over, setOver] = useState<string | null>(null);
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((col, ci) => {
        const items = cfps.filter((c) => col.stages.includes(c.stage)).sort(byDeadline);
        return (
          <section
            key={col.id}
            onDragOver={(e) => { e.preventDefault(); setOver(col.id); }}
            onDragLeave={() => setOver((o) => (o === col.id ? null : o))}
            onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); if (id) onMove(id, col.drop); }}
            className={cx("flex min-h-[320px] flex-col rounded-sm border bg-sunken/80", over === col.id ? "border-ver border-dashed" : "border-line")}
          >
            <header className="border-b border-line px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="num text-[11px] text-mute">{ci + 1}/4</span>
                <h3 className="text-[13px] font-semibold">{col.label}</h3>
                <span className="num ml-auto text-[11.5px] text-slate">{items.length}</span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-slate">{col.hint}</p>
            </header>
            <div className="flex flex-col gap-2 p-2">
              {items.map((c) => (
                <article
                  key={c.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                  onClick={() => onOpen(c.id)}
                  onKeyDown={(e) => e.key === "Enter" && onOpen(c.id)}
                  tabIndex={0}
                  className={cx(
                    "cursor-pointer rounded-sm border border-line bg-white p-3 hover:border-navy/40 active:cursor-grabbing",
                    flashIds.has(c.id) && "flash",
                    c.stage === "Rejected" && "opacity-55",
                  )}
                >
                  <div className="flex items-start gap-2">
                    <h4 className="flex-1 text-[13.5px] font-semibold leading-snug">{c.name}</h4>
                    {col.id !== "sent" ? <Countdown date={c.cfpClose} compact /> : c.stage !== "Submitted" && <Badge tone={c.stage === "Accepted" ? "ok" : "line"}>{c.stage}</Badge>}
                  </div>
                  <p className="mt-0.5 text-[12px] text-slate">{c.city}{c.country && `, ${c.country}`} · <span className="num">{short(c.eventStart)}</span></p>
                  <p className="num mt-1 text-[10.5px] text-mute">{catLabel(c.category).toLowerCase()}</p>
                  {c.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {c.tags.map((t) => <Badge key={t} tone={t === "First-Time Friendly" ? "ver" : t === "Travel Funded" ? "ok" : "navy"}>{t}</Badge>)}
                    </div>
                  )}
                </article>
              ))}
              {items.length === 0 && <p className="px-1 py-6 text-center text-[12px] text-mute">Drag a card here</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function DetailModal({ cfp, onClose, onMove, onStarter }: {
  cfp: Cfp; onClose: () => void; onMove: (s: Stage) => void; onStarter: (outline: string) => void;
}) {
  const [outline, setOutline] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);

  const open = () => { const o = starterOutline(cfp); setOutline(o); onStarter(o); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(outline || ""); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { setCopied(false); }
  };
  const nextStage: Partial<Record<Stage, Stage>> = { Discovered: "Shortlisted", Shortlisted: "Drafting", Drafting: "Submitted" };
  const next = nextStage[cfp.stage];

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-auto bg-navy/25 p-4 pt-[8vh]" role="dialog" aria-modal="true" aria-label={cfp.name}>
      <button className="fixed inset-0 cursor-default" onClick={onClose} aria-label="Close" />
      <div className="relative w-full max-w-[640px] rounded-sm border border-line bg-white shadow-[0_24px_48px_-24px_rgba(14,27,45,0.35)]">
        <header className="border-b border-line px-5 pt-4 pb-3">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="num text-[11px] text-slate">{catLabel(cfp.category)} · via {cfp.source}</p>
              <h2 className="mt-0.5 text-[22px] font-semibold leading-tight tracking-tight">{cfp.name}</h2>
              <p className="text-[13px] text-slate">{cfp.city}{cfp.country && `, ${cfp.country}`} · {cfp.format}</p>
            </div>
            <Btn tone="ghost" size="sm" onClick={onClose}>Esc ✕</Btn>
          </div>
          {cfp.tags.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{cfp.tags.map((t) => <Badge key={t} tone={t === "First-Time Friendly" ? "ver" : t === "Travel Funded" ? "ok" : "navy"}>{t}</Badge>)}</div>}
        </header>
        <div className="grid grid-cols-2 gap-px border-b border-line bg-line sm:grid-cols-4">
          {[
            ["CFP closes", <><span className="num">{short(cfp.cfpClose)}</span> <Countdown date={cfp.cfpClose} compact /></>],
            ["Event", <span className="num">{range(cfp.eventStart, cfp.eventEnd)}</span>],
            ["Travel", <CoverPill label="Travel" value={cfp.travel} options={[cfp.travel]} />],
            ["Hotel", <CoverPill label="Accommodation" value={cfp.stay} options={[cfp.stay]} />],
          ].map(([l, v], i) => (
            <div key={i} className="bg-white px-4 py-2.5">
              <p className="text-[11px] text-slate">{l}</p>
              <div className="mt-0.5 flex items-center gap-1.5 text-[13px]">{v}</div>
            </div>
          ))}
        </div>
        <div className="px-5 py-4 text-[13.5px]">
          <p><span className="text-slate">What they want to hear about: </span>{cfp.theme}</p>
          <p className="mt-1.5"><span className="text-slate">What to send: </span>{cfp.requirements}</p>
          {outline && (
            <div className="mt-4 rounded-sm border border-line bg-sunken px-4 py-2">
              <div className="flex items-center justify-between border-b border-line/70 pb-1.5">
                <span className="text-[12px] font-semibold">Starter outline</span>
                <Btn size="sm" onClick={copy}>{copied ? "Copied" : "Copy"}</Btn>
              </div>
              <Markdown source={outline} />
            </div>
          )}
        </div>
        <footer className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
          {!outline && <Btn tone="accent" onClick={open}>Open starter outline</Btn>}
          {next && <Btn onClick={() => onMove(next)}>Move to {next === "Drafting" ? "Drafting abstract" : next}</Btn>}
          <a href={cfp.cfpUrl} target="_blank" rel="noreferrer" className="ml-auto text-[12.5px] text-slate underline decoration-line-strong underline-offset-2 hover:text-navy">CFP page ↗</a>
        </footer>
      </div>
    </div>
  );
}
