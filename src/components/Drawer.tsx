import { useEffect, useState } from "react";
import { range, short } from "../lib/dates";
import { Markdown, starterOutline } from "../lib/markdown";
import type { Cfp, Notes } from "../types";
import { STAY, TRAVEL } from "../types";
import { Btn, Countdown, CoverPill, StageSelect, catLabel, cx } from "./ui";
import { defaultTasks } from "../data/sample";

export function Drawer({ cfp, onClose, onPatch, onNotes, onDelete, onApply }: {
  cfp: Cfp; onClose: () => void; onPatch: (p: Partial<Cfp>) => void;
  onNotes: (n: Notes) => void; onDelete: () => void; onApply: () => void;
}) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [confirmDel, setConfirmDel] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const n = cfp.notes;

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);

  const set = (patch: Partial<Notes>) => { onNotes({ ...n, ...patch }); setSaved(Date.now()); };
  const words = n.abstract.trim() ? n.abstract.trim().split(/\s+/).length : 0;

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`Notes for ${cfp.name}`}>
      <button className="absolute inset-0 bg-navy/20 cursor-default" onClick={onClose} aria-label="Close notes" />
      <aside className="relative flex h-full w-full max-w-[620px] flex-col border-l border-line bg-white shadow-[-12px_0_32px_-16px_rgba(14,27,45,0.25)]">
        <header className="border-b border-line px-5 pt-4 pb-3">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="num text-[11px] text-slate">{catLabel(cfp.category)} · {cfp.source}</p>
              <h2 className="mt-0.5 text-[20px] font-semibold leading-tight tracking-tight">{cfp.name}</h2>
              <p className="text-[12.5px] text-slate">{cfp.city}{cfp.country && `, ${cfp.country}`} · {cfp.format}</p>
            </div>
            <Btn tone="ghost" size="sm" onClick={onClose} aria-label="Close">Esc ✕</Btn>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[12px] sm:grid-cols-4">
            <Fact label="CFP closes"><span className="num">{short(cfp.cfpClose)}</span> <Countdown date={cfp.cfpClose} compact /></Fact>
            <Fact label="Event"><span className="num">{range(cfp.eventStart, cfp.eventEnd)}</span></Fact>
            <Fact label="Travel / stay">
              <CoverPill label="Travel" value={cfp.travel} options={TRAVEL} onChange={(travel) => onPatch({ travel })} />
              <CoverPill label="Accommodation" value={cfp.stay} options={STAY} onChange={(stay) => onPatch({ stay })} />
            </Fact>
            <Fact label="Status">
              <StageSelect value={cfp.stage} onChange={(stage) => onPatch({ stage, ...((stage === "Submitted" || stage === "Accepted") && !cfp.tasks.length ? { tasks: defaultTasks(stage) } : {}) })} />
            </Fact>
          </dl>
          {cfp.cfpUrl && (
            <a href={cfp.cfpUrl} target="_blank" rel="noreferrer" className="num mt-2 inline-block max-w-full truncate text-[11.5px] text-slate underline decoration-line-strong underline-offset-2 hover:text-navy">
              {cfp.cfpUrl.replace(/^https?:\/\//, "")} ↗
            </a>
          )}
        </header>

        <div className="flex-1 overflow-auto scroll-thin px-5 py-4">
          {(cfp.theme || cfp.requirements) && (
            <div className="mb-4 rounded-sm border border-line bg-paper/60 px-3 py-2 text-[12.5px]">
              {cfp.theme && <p><span className="text-slate">Theme </span>{cfp.theme}</p>}
              {cfp.requirements && <p className="mt-0.5"><span className="text-slate">They ask for </span>{cfp.requirements}</p>}
            </div>
          )}
          <Field label="Working title">
            <input value={n.title} onChange={(e) => set({ title: e.target.value })} placeholder="A title that promises one clear thing"
              className="w-full border-0 border-b border-line bg-transparent py-1.5 text-[16px] font-medium outline-none placeholder:text-mute focus:border-navy" />
          </Field>
          <Field label="Target audience">
            <input value={n.audience} onChange={(e) => set({ audience: e.target.value })} placeholder="Who is in the room, and what do they already know?"
              className="w-full border-0 border-b border-line bg-transparent py-1.5 text-[13.5px] outline-none placeholder:text-mute focus:border-navy" />
          </Field>
          <Field
            label="Abstract draft"
            right={
              <div className="flex items-center gap-2">
                <span className="num text-[11px] text-mute">{words} words</span>
                <div className="flex rounded-xs border border-line p-px text-[11.5px]">
                  {(["write", "preview"] as const).map((t) => (
                    <button key={t} onClick={() => setTab(t)} className={cx("rounded-[1px] px-2 capitalize cursor-pointer", tab === t ? "bg-navy text-white" : "text-slate")}>{t}</button>
                  ))}
                </div>
                {!n.abstract.trim() && (
                  <button onClick={() => set({ abstract: starterOutline(cfp) })} className="text-[11.5px] text-ver underline underline-offset-2 cursor-pointer">Use starter outline</button>
                )}
              </div>
            }
          >
            {tab === "write" ? (
              <textarea
                value={n.abstract}
                onChange={(e) => set({ abstract: e.target.value })}
                placeholder={"Markdown works: # heading, - list, **bold**"}
                rows={12}
                className="num w-full resize-y rounded-sm border border-line bg-sunken p-3 text-[12.5px] leading-[1.65] outline-none placeholder:text-mute focus:border-navy/50"
              />
            ) : (
              <div className="min-h-[200px] rounded-sm border border-line px-3 py-2">{n.abstract ? <Markdown source={n.abstract} /> : <p className="text-mute text-[13px]">Nothing to preview yet.</p>}</div>
            )}
          </Field>
          <Field label="Freeform notes">
            <textarea
              value={n.freeform}
              onChange={(e) => set({ freeform: e.target.value })}
              placeholder="Organiser contacts, reviewer feedback, travel thoughts…"
              rows={5}
              className="w-full resize-y rounded-sm border border-line p-3 text-[13px] leading-[1.6] outline-none placeholder:text-mute focus:border-navy/50"
            />
          </Field>
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-2.5 text-[12px] text-slate">
          <span className="num">{saved ? `edited · ${new Date(saved).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "autosaves as you type"}</span>
          <div className="ml-auto flex flex-wrap gap-2">
            {confirmDel ? (
              <>
                <span className="self-center">Remove this CFP?</span>
                <Btn size="sm" onClick={() => setConfirmDel(false)}>Keep</Btn>
                <Btn size="sm" tone="accent" onClick={onDelete}>Remove</Btn>
              </>
            ) : (
              <Btn size="sm" tone="ghost" onClick={() => setConfirmDel(true)}>Remove CFP</Btn>
            )}
            <Btn size="sm" onClick={onApply}>Prepare proposal</Btn>
            {/^https?:\/\//i.test(cfp.cfpUrl) ? (
              <a href={cfp.cfpUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center rounded-xs bg-ver px-3 py-1.5 font-medium text-white"
                aria-label={`Apply with a talk at ${cfp.name} (opens in a new tab)`}>Apply with a talk ↗</a>
            ) : <span className="self-center">Application link unavailable</span>}
            <Btn size="sm" tone="primary" onClick={onClose}>Done</Btn>
          </div>
        </footer>
      </aside>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] text-slate">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5">{children}</dd>
    </div>
  );
}

function Field({ label, right, children }: { label: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <div className="mb-1 flex items-center justify-between gap-2">
        <label className="text-[12px] font-semibold text-navy">{label}</label>
        {right}
      </div>
      {children}
    </div>
  );
}
