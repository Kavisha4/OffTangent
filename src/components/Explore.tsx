import { useState } from "react";
import { range, short } from "../lib/dates";
import { byDeadline } from "../lib/filter";
import { INTERESTS, rank, profileWords } from "../lib/match";
import { EXAMPLES, parseQuery } from "../lib/search";
import type { Cfp, MemberProfile } from "../types";
import { Panel } from "./Overview";
import { Btn, Countdown, catLabel, cx } from "./ui";

/** Every open CFP from the agent's sources, newest deadline first. */
export function ExploreList({ cfps, have, onAdd, addLabel, onOpenLink }: {
  cfps: Cfp[]; have: Set<string>; onAdd: (c: Cfp) => void; addLabel: string; onOpenLink?: boolean;
}) {
  const [limit, setLimit] = useState(60);
  const rows = [...cfps].sort(byDeadline);
  if (!rows.length) return <p className="rounded-md border border-dashed border-line-strong px-6 py-10 text-center text-[13px] text-slate">No open CFPs match these filters.</p>;
  return (
    <div className="overflow-hidden rounded-md border border-line bg-white">
      <ul>
        {rows.slice(0, limit).map((c) => {
          const added = have.has(c.key || c.id);
          return (
            <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-line/70 px-4 py-2.5 last:border-0 hover:bg-sunken lg:grid-cols-[minmax(0,1fr)_115px_95px_auto]">
              <div className="min-w-0">
                <a href={c.cfpUrl} target="_blank" rel="noreferrer" className="block truncate text-[13.5px] font-medium hover:underline underline-offset-2">{c.name}</a>
                <p className="truncate text-[12px] text-slate">
                  {c.city}{c.country && c.city !== c.country ? `, ${c.country}` : ""} · <span className="num">{catLabel(c.category).toLowerCase()}</span>
                  {onOpenLink && c.agentScore !== undefined && <span className="num"> · fit {Math.round(c.agentScore)}</span>}
                </p>
                <p className="mt-1 text-[12px] text-slate">Travel: {c.travel} · Accommodation: {c.stay} · {c.format}</p>
                <p className="text-[12px] text-slate lg:hidden">Closes {short(c.cfpClose)} · Event {range(c.eventStart,c.eventEnd)}</p>
              </div>
              <div className="hidden flex-wrap items-center gap-1 lg:flex">
                <span className="num text-[12px]">{short(c.cfpClose)}</span>
                <Countdown date={c.cfpClose} compact />
              </div>
              <span className="num hidden text-[12px] text-slate lg:block">{range(c.eventStart, c.eventEnd)}</span>

              <Btn size="sm" tone={added ? "ghost" : "default"} disabled={added} onClick={() => onAdd(c)}>{added ? "Added" : addLabel}</Btn>
            </li>
          );
        })}
      </ul>
      {rows.length > limit && (
        <div className="border-t border-line px-4 py-2.5 text-center">
          <Btn size="sm" tone="ghost" onClick={() => setLimit((l) => l + 100)}>Show more ({rows.length - limit} left)</Btn>
        </div>
      )}
    </div>
  );
}

export function ForYou({ cfps, profile, onProfile, have, onAdd }: {
  cfps: Cfp[]; profile: MemberProfile; onProfile: (p: MemberProfile) => void; have: Set<string>; onAdd: (c: Cfp) => void;
}) {
  const set = (p: Partial<MemberProfile>) => onProfile({ ...profile, ...p });
  const ready = profile.interests.length > 0 || profileWords(profile).length > 0;
  const matches = ready ? rank(cfps, profile, 12) : [];
  const input = "h-9 w-full rounded-sm border border-line bg-white px-3 text-[13.5px] outline-none placeholder:text-mute focus:border-ver";

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Panel title="About you">
        <form className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
          <label className="block">
            <span className="mb-1 block text-[12px] text-slate">Name</span>
            <input id="fy-name" className={input} value={profile.name} onChange={(e) => set({ name: e.target.value })} placeholder="First name is enough" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] text-slate">LinkedIn profile</span>
            <input id="fy-linkedin" className={input} value={profile.linkedin} onChange={(e) => set({ linkedin: e.target.value })} placeholder="linkedin.com/in/…" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] text-slate">Your LinkedIn headline or About, pasted</span>
            <textarea
              id="fy-headline"
              rows={3}
              className="w-full rounded-sm border border-line bg-white px-3 py-2 text-[13px] outline-none placeholder:text-mute focus:border-ver"
              value={profile.headline}
              onChange={(e) => set({ headline: e.target.value })}
              placeholder="e.g. Backend engineer, Kafka and Kubernetes, learning GenAI"
            />
            <span className="mt-1 block text-[11.5px] text-mute">LinkedIn doesn't let apps read profiles, so paste the line that describes your work.</span>
          </label>
          <div>
            <span className="mb-1.5 block text-[12px] text-slate">What do you want to talk about?</span>
            <div className="flex flex-wrap gap-1.5">
              {INTERESTS.map((i) => {
                const on = profile.interests.includes(i.id);
                return (
                  <button
                    type="button"
                    key={i.id}
                    aria-pressed={on}
                    onClick={() => set({ interests: on ? profile.interests.filter((x) => x !== i.id) : [...profile.interests, i.id] })}
                    className={cx("h-7 rounded-sm border px-2.5 text-[12px] cursor-pointer", on ? "border-ver bg-ver text-white" : "border-line text-slate hover:text-navy")}
                  >
                    {i.label}
                  </button>
                );
              })}
            </div>
          </div>
          <Seg label="Speaking so far" value={profile.level} onChange={(level) => set({ level })}
            options={[["first", "First talk"], ["some", "A few talks"], ["experienced", "Experienced"]]} />
          <Seg label="Where" value={profile.where} onChange={(where) => set({ where })}
            options={[["india", "India"], ["apac", "India / APAC"], ["online", "Online"], ["anywhere", "Anywhere"]]} />
        </form>
      </Panel>

      <Panel title={ready ? `${matches.length} open CFPs for ${profile.name || "you"}` : "Your shortlist"}>
        {!ready ? (
          <p className="py-10 text-center text-[13px] text-slate">Pick a few topics or paste your headline, and the best open CFPs show up here.</p>
        ) : matches.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-slate">Nothing open matches yet. Try another topic or "Anywhere".</p>
        ) : (
          <ol className="flex flex-col">
            {matches.map(({ cfp: c, why }, i) => {
              const added = have.has(c.key || c.id);
              return (
                <li key={c.id} className="flex items-start gap-3 border-t border-line/70 py-3 first:border-0">
                  <span className="num mt-0.5 w-5 shrink-0 text-[12px] text-mute">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <a href={c.cfpUrl} target="_blank" rel="noreferrer" className="text-[14px] font-medium hover:underline underline-offset-2">{c.name}</a>
                    <p className="text-[12px] text-slate">{c.city}{c.country && c.city !== c.country ? `, ${c.country}` : ""} · event <span className="num">{range(c.eventStart, c.eventEnd)}</span></p>
                    <p className="mt-1 text-[12px] text-ver-ink">{why.join(" · ")}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <Countdown date={c.cfpClose} />
                    <Btn size="sm" tone={added ? "ghost" : "accent"} disabled={added} onClick={() => onAdd(c)}>{added ? "On your board" : "Shortlist"}</Btn>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Panel>
    </div>
  );
}

function Seg<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div>
      <span className="mb-1.5 block text-[12px] text-slate">{label}</span>
      <div className="flex flex-wrap rounded-sm border border-line p-0.5">
        {options.map(([v, l]) => (
          <button
            type="button"
            key={v}
            onClick={() => onChange(v)}
            aria-pressed={value === v}
            className={cx("h-7 flex-1 rounded-xs px-2 text-[12px] cursor-pointer whitespace-nowrap", value === v ? "bg-navy text-white" : "text-slate hover:text-navy")}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Ask in plain words; shows what it understood so the result is never a mystery. */
export function AskBar({ query, onQuery, count, total }: { query: string; onQuery: (q: string) => void; count: number; total: number }) {
  const chips = query.trim() ? parseQuery(query).chips : [];
  return (
    <div className="mb-3 rounded-md border border-line bg-white p-3">
      <div className="flex gap-2">
        <input
          aria-label="Search open CFPs"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Ask: ML talks in India closing this month"
          className="h-10 min-w-0 flex-1 rounded-sm border border-line bg-white px-3 text-[14px] outline-none placeholder:text-mute focus:border-ver"
        />
        {query && <Btn onClick={() => onQuery("")}>Clear</Btn>}
      </div>
      {query.trim() ? (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] text-slate">
          <span>Looking for</span>
          {chips.map((c) => <span key={c} className="rounded-xs border border-ver/50 px-1.5 py-px text-navy">{c}</span>)}
          <span className="num ml-1">· {count} of {total} open CFPs</span>
        </p>
      ) : (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] text-slate">
          <span>Try</span>
          {EXAMPLES.map((e) => (
            <button key={e} onClick={() => onQuery(e)} className="rounded-xs border border-line px-1.5 py-px cursor-pointer hover:border-navy hover:text-navy">{e}</button>
          ))}
        </p>
      )}
    </div>
  );
}
