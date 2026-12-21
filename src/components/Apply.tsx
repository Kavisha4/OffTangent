import { useState } from "react";
import { daysUntil, range, short, today } from "../lib/dates";
import { BIOS, ORGANISER_MESSAGE, caveat, mustCheck, suggestTalks } from "../lib/talks";
import { defaultTasks } from "../data/sample";
import type { BioLength, Cfp } from "../types";
import { STAY, TRAVEL } from "../types";
import { Panel } from "./Overview";
import { Btn, Countdown, CoverPill, StageDot, StageSelect, cx } from "./ui";

/** Open CFPs worth working on now: drafts first, then shortlisted, then the agent's best picks. */
export function applyQueue(cfps: Cfp[]): Cfp[] {
  const order: Record<string, number> = { Drafting: 0, Shortlisted: 1, Discovered: 2 };
  return cfps
    .filter((c) => c.stage in order && (daysUntil(c.cfpClose) ?? -1) >= 0)
    .sort((a, b) => order[a.stage] - order[b.stage] || (daysUntil(a.cfpClose) ?? 99) - (daysUntil(b.cfpClose) ?? 99));
}

export function ApplyPage({ cfps, selected, onSelect, onPatch }: {
  cfps: Cfp[]; selected: string | null; onSelect: (id: string) => void; onPatch: (id: string, p: Partial<Cfp>) => void;
}) {
  const queue = applyQueue(cfps);
  const submitted = cfps.filter((c) => c.stage === "Submitted").length;
  const current = cfps.find((c) => c.id === selected) || queue[0];
  if (!current)
    return (
      <p className="rounded-md border border-dashed border-line-strong px-6 py-10 text-center text-[13px] text-slate">
        Nothing to apply to yet. Shortlist a CFP from the pipeline or All open CFPs and it shows up here.
      </p>
    );

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="flex flex-col gap-3 lg:sticky lg:top-0 lg:self-start">
        <div className="overflow-hidden rounded-md border border-line bg-white">
          <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
            <h3 className="text-[13px] font-semibold">Apply queue</h3>
            <span className="num text-[11px] text-slate">{queue.length} open · {submitted} submitted</span>
          </div>
          <ul className="max-h-[260px] overflow-auto scroll-thin lg:max-h-[70vh]">
            {queue.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => onSelect(c.id)}
                  className={cx("grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-line/70 px-4 py-2 text-left cursor-pointer hover:bg-sunken",
                    c.id === current.id && "bg-sunken shadow-[inset_3px_0_0_var(--color-ver)]")}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium">{c.name}</span>
                    <span className="flex items-center gap-1.5 text-[11.5px] text-slate"><StageDot stage={c.stage} />{c.stage}{c.apply?.talk ? ` · ${c.apply.talk}` : ""}</span>
                  </span>
                  <Countdown date={c.cfpClose} compact />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className="px-1 text-[11.5px] leading-relaxed text-slate">
          Drafts first, then shortlisted, then the agent's picks by deadline. Nothing is ever submitted for you: you paste and press submit on the CFP site.
        </p>
      </div>
      <Workspace key={current.id} cfp={current} onPatch={(p) => onPatch(current.id, p)} />
    </div>
  );
}

const CHECKS = [
  ["read", "Read the CFP page: format, length, and every required field"],
  ["cover", "Travel and hotel recorded (set the pills above)"],
  ["tailor", "First line of the abstract speaks to this event's audience or theme"],
  ["length", "Talk length matches what they ask for"],
  ["rules", "Wording rules from the talk's status respected"],
  ["sent", "Submitted on the CFP site myself"],
] as const;

function Workspace({ cfp, onPatch }: { cfp: Cfp; onPatch: (p: Partial<Cfp>) => void }) {
  const a = cfp.apply || {};
  const ranked = suggestTalks(cfp);
  const [showAll, setShowAll] = useState(false);
  const [pickNote, setPickNote] = useState(cfp.pick?.note || "");
  const chosen = ranked.find((r) => r.talk.code === a.talk)?.talk;
  const bio: BioLength = a.bio || "short";
  const setApply = (p: Partial<NonNullable<Cfp["apply"]>>) => onPatch({ apply: { ...a, ...p } });

  const useTalk = (code: string) => {
    const t = ranked.find((r) => r.talk.code === code)!.talk;
    onPatch({
      stage: cfp.stage === "Discovered" || cfp.stage === "Shortlisted" ? "Drafting" : cfp.stage,
      apply: { ...a, talk: code, short: t.short, takeaways: t.takeaways.map((x, i) => `${i + 1}. ${x}`).join("\n") },
      notes: { ...cfp.notes, title: t.title, audience: t.audience, abstract: t.abstract },
    });
  };

  const checks = new Set(a.checks || []);
  if (cfp.travel !== "TBD" && cfp.stay !== "TBD") checks.add("cover");
  const toggle = (k: string) => {
    const next = new Set(a.checks || []);
    next.has(k) ? next.delete(k) : next.add(k);
    setApply({ checks: [...next] });
  };
  const submit = () => onPatch({
    stage: "Submitted",
    tasks: cfp.tasks.length ? cfp.tasks : defaultTasks("Submitted"),
    apply: { ...a, checks: [...new Set([...(a.checks || []), "sent"])], submittedOn: today() },
  });

  const message = ORGANISER_MESSAGE
    .replace("[event]", cfp.name)
    .replace("[talk title]", cfp.notes.title || "[talk title]");
  const shown = showAll ? ranked : ranked.slice(0, 3);
  const done = cfp.stage === "Submitted" || cfp.stage === "Accepted" || cfp.stage === "Rejected";

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="rounded-md border border-line bg-white px-5 py-4">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[20px] font-semibold leading-tight tracking-tight">{cfp.name}</h2>
            <p className="text-[12.5px] text-slate">{[cfp.city, cfp.country].filter(Boolean).join(", ") || cfp.format} · event {range(cfp.eventStart, cfp.eventEnd)}</p>
          </div>
          {cfp.cfpUrl && <a href={cfp.cfpUrl} target="_blank" rel="noreferrer"><Btn tone="accent">Open CFP page ↗</Btn></a>}
        </div>
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[12px]">
          <Fact label="Closes"><span className="num">{short(cfp.cfpClose)}</span> <Countdown date={cfp.cfpClose} compact /></Fact>
          <Fact label="Travel / hotel">
            <CoverPill label="Travel" value={cfp.travel} options={TRAVEL} onChange={(travel) => onPatch({ travel })} />
            <CoverPill label="Accommodation" value={cfp.stay} options={STAY} onChange={(stay) => onPatch({ stay })} />
          </Fact>
          <Fact label="Status"><StageSelect value={cfp.stage} onChange={(stage) => onPatch({ stage })} /></Fact>
        </dl>
        {cfp.agentNote && <p className="mt-3 whitespace-pre-line border-t border-line pt-2 text-[12px] text-slate">{cfp.agentNote}</p>}
      </div>

      <Panel title="1. Pick a talk" right={<button className="text-[12px] text-slate hover:text-navy cursor-pointer" onClick={() => setShowAll(!showAll)}>{showAll ? "Best 3" : `All ${ranked.length} talks`}</button>}>
        <ul className="flex flex-col gap-2">
          {shown.map(({ talk, why }, i) => {
            const on = talk.code === a.talk;
            const warn = caveat(talk);
            return (
              <li key={talk.code} className={cx("rounded-sm border px-3 py-2.5", on ? "border-ver bg-sunken" : "border-line")}>
                <div className="flex items-start gap-3">
                  <span className="num mt-0.5 text-[11px] text-slate">{talk.code}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium">{talk.title}</p>
                    <p className="text-[11.5px] text-slate">{[talk.track, talk.level].filter(Boolean).join(" · ")}{why.length ? <span className="text-ver"> · matches {why.join(", ")}</span> : i === 0 && !why.length ? " · no strong match, pick by hand" : ""}</p>
                    {warn && (mustCheck(talk)
                      ? <p className="mt-1 text-[11.5px] text-navy"><span className="font-semibold text-ver">Check first: </span>{warn}</p>
                      : <p className="mt-1 text-[11.5px] text-slate">{warn}</p>)}
                    {talk.draft_note && <p className="mt-1 text-[11.5px] text-slate">{talk.draft_note}</p>}
                  </div>
                  <Btn size="sm" tone={on ? "ghost" : "default"} disabled={on} onClick={() => useTalk(talk.code)}>{on ? "Using" : a.talk ? "Switch" : "Use this talk"}</Btn>
                </div>
              </li>
            );
          })}
        </ul>
        {a.talk && <p className="mt-2 text-[11.5px] text-slate">Switching replaces the title, abstract and takeaways below. Ctrl+Z brings the old ones back.</p>}
      </Panel>

      <Panel title="2. Your proposal" right={<span className="text-[11.5px] text-slate">{chosen ? `from ${chosen.code}, edit freely` : "pick a talk to fill this in"}</span>}>
        <div className="flex flex-col gap-4">
          <CopyField label="Title" value={cfp.notes.title} onChange={(title) => onPatch({ notes: { ...cfp.notes, title } })} unit="chars" />
          <CopyField label="Short abstract" value={a.short || ""} onChange={(short) => setApply({ short })} rows={3} unit="chars" />
          <CopyField label="Abstract" value={cfp.notes.abstract} onChange={(abstract) => onPatch({ notes: { ...cfp.notes, abstract } })} rows={9} unit="words" />
          <CopyField label="Takeaways" value={a.takeaways || ""} onChange={(takeaways) => setApply({ takeaways })} rows={4} unit="words" />
          <CopyField label="Audience" value={cfp.notes.audience} onChange={(audience) => onPatch({ notes: { ...cfp.notes, audience } })} unit="chars" />
          <CopyField
            label="Speaker bio"
            value={BIOS[bio]}
            readOnly
            rows={bio === "long" ? 8 : 3}
            unit="words"
            right={
              <div className="flex rounded-xs border border-line p-px text-[11.5px]">
                {(["short", "medium", "long"] as const).map((b) => (
                  <button key={b} onClick={() => setApply({ bio: b })} className={cx("rounded-[1px] px-2 capitalize cursor-pointer", bio === b ? "bg-navy text-white" : "text-slate")}>{b}</button>
                ))}
              </div>
            }
          />
          <CopyField label="Note to organisers (fill the brackets)" value={message} readOnly rows={4} unit="words" />
        </div>
      </Panel>

      <Panel title="3. Before you submit">
        <ul className="flex flex-col gap-1.5">
          {CHECKS.filter(([k]) => k !== "rules" || (chosen && mustCheck(chosen))).map(([k, label]) => (
            <li key={k}>
              <label className="flex items-start gap-2.5 text-[13px] cursor-pointer">
                <input type="checkbox" className="mt-0.5 accent-[var(--color-ver)]" checked={checks.has(k)} disabled={k === "cover"} onChange={() => toggle(k)} />
                <span className={cx(checks.has(k) && "text-slate line-through decoration-line-strong")}>{label}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          {done ? (
            <p className="text-[13px]">
              <span className="font-semibold">{cfp.stage}</span>
              {a.submittedOn && <> · submitted <span className="num">{short(a.submittedOn)}</span></>}. Follow-ups are in Submitted &amp; tasks.
            </p>
          ) : (
            <>
              <Btn tone="primary" onClick={submit}>I submitted it</Btn>
              <span className="text-[12px] text-slate">Moves it to Submitted and adds the follow-up checklist.</span>
            </>
          )}
        </div>
      </Panel>

      <Panel title="Share with Off Tangent">
        <p className="mb-2 text-[12.5px] text-slate">Good stage for a first-time speaker? Add it to the community picks with one line on why.</p>
        <div className="flex flex-wrap gap-2">
          <input
            value={pickNote}
            onChange={(e) => setPickNote(e.target.value)}
            placeholder="e.g. friendly organisers, 20-min slots, online"
            className="h-9 min-w-0 flex-1 rounded-sm border border-line bg-white px-3 text-[13px] outline-none placeholder:text-mute focus:border-ver"
          />
          {cfp.pick ? (
            <>
              <Btn onClick={() => onPatch({ pick: { note: pickNote.trim(), at: cfp.pick!.at } })}>Update</Btn>
              <Btn tone="ghost" onClick={() => onPatch({ pick: undefined })}>Remove pick</Btn>
            </>
          ) : (
            <Btn tone="accent" onClick={() => onPatch({ pick: { note: pickNote.trim(), at: Date.now() } })}>Add to picks</Btn>
          )}
        </div>
      </Panel>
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

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

export function CopyBtn({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  return (
    <button
      disabled={!text}
      onClick={async () => { setState((await copyText(text)) ? "ok" : "fail"); setTimeout(() => setState("idle"), 1400); }}
      className="h-6 rounded-xs border border-line px-2 text-[11.5px] cursor-pointer hover:border-navy disabled:opacity-40 disabled:cursor-default"
    >
      {state === "ok" ? "Copied" : state === "fail" ? "Select and copy" : "Copy"}
    </button>
  );
}

function CopyField({ label, value, onChange, readOnly, rows = 1, unit, right }: {
  label: string; value: string; onChange?: (v: string) => void; readOnly?: boolean; rows?: number; unit: "chars" | "words"; right?: React.ReactNode;
}) {
  const n = unit === "chars" ? value.length : value.trim() ? value.trim().split(/\s+/).length : 0;
  const cls = "w-full rounded-sm border border-line bg-white px-3 py-2 text-[13px] leading-[1.6] outline-none placeholder:text-mute focus:border-ver";
  return (
    <div>
      <div className="mb-1 flex items-center gap-2">
        <label className="text-[12px] font-semibold">{label}</label>
        <span className="num text-[11px] text-mute">{n} {unit}</span>
        <span className="ml-auto flex items-center gap-2">{right}<CopyBtn text={value} /></span>
      </div>
      {rows === 1 ? (
        <input value={value} readOnly={readOnly} onChange={(e) => onChange?.(e.target.value)} className={cx(cls, "h-9")} />
      ) : (
        <textarea value={value} readOnly={readOnly} rows={rows} onChange={(e) => onChange?.(e.target.value)} className={cx(cls, "resize-y", readOnly && "bg-sunken text-slate")} />
      )}
    </div>
  );
}
