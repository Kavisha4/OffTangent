import { daysUntil, range, short } from "../lib/dates";
import { rank } from "../lib/match";
import type { Cfp } from "../types";
import { CopyBtn } from "./Apply";
import { Panel } from "./Overview";
import { Btn, Countdown, CoverPill, cx } from "./ui";

const FIRST_TIMER = { name: "", linkedin: "", headline: "", interests: ["ai", "cloud", "backend", "frontend", "data", "security", "open", "community", "wit"], level: "first" as const, where: "anywhere" as const };

/** Open CFPs closing in the next three weeks that suit a first talk: community events, online, smaller stages. */
export function firstTimerPicks(catalog: Cfp[], exclude: Set<string>, n = 8): Cfp[] {
  return rank(catalog.filter((c) => (daysUntil(c.cfpClose) ?? -1) >= 4 && (daysUntil(c.cfpClose) ?? 99) <= 28 && !exclude.has(c.key || c.id)), FIRST_TIMER, 40)
    .filter((m) => m.why.includes("good first stage"))
    .slice(0, n)
    .map((m) => m.cfp);
}

function where(c: Cfp) {
  return c.format === "Online" ? "Online" : [c.city, c.country].filter(Boolean).join(", ");
}

export function digest(picks: Cfp[], soon: Cfp[]): string {
  const day = new Date().toLocaleDateString([], { day: "numeric", month: "short" });
  const left = (d: number | null) => (d === 0 ? "closes today" : d === 1 ? "1 day left" : `${d} days left`);
  const line = (c: Cfp) => `${c.name} (${where(c)}). Closes ${short(c.cfpClose)}, ${left(daysUntil(c.cfpClose))}.`;
  const out = [`Off Tangent CFP picks, week of ${day}`, ""];
  if (picks.length) {
    out.push("Picked for you:");
    picks.forEach((c, i) => out.push(`${i + 1}. ${line(c)}${c.pick?.note ? ` ${c.pick.note.replace(/\.?$/, ".")}` : ""}`, `   ${c.cfpUrl}`));
    out.push("");
  }
  if (soon.length) {
    out.push("Good first stages closing soon:");
    soon.forEach((c) => out.push(`- ${line(c)}`, `  ${c.cfpUrl}`));
    out.push("");
  }
  out.push("Stuck on the abstract? Post your draft in the group and we'll review it before the deadline.");
  return out.join("\n");
}

export function PicksPage({ picks, soon, have, onShortlist, updated }: {
  picks: Cfp[]; soon: Cfp[]; have: Set<string>; onShortlist: (c: Cfp) => void; updated: string;
}) {
  const text = digest(picks, soon);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Panel title={`Kavisha's picks · ${picks.length}`}>
          {picks.length ? <Rows cfps={picks} have={have} onShortlist={onShortlist} showNote /> : (
            <p className="text-[13px] text-slate">No picks yet. On My Desk, open Apply and use "Share with Off Tangent" on any CFP.</p>
          )}
        </Panel>
        <Panel title="Good first stages, closing in the next 4 weeks">
          {soon.length ? <Rows cfps={soon} have={have} onShortlist={onShortlist} /> : <p className="text-[13px] text-slate">Nothing suitable closes in the next four weeks.</p>}
          <p className="mt-2 text-[11.5px] text-slate">Community days, DevFests, KCDs, online events and bootcamps, from the live list. {updated}</p>
        </Panel>
      </div>
      <div className="flex flex-col gap-4">
        <Panel title="Weekly digest" right={<CopyBtn text={text} />}>
          <p className="mb-2 text-[12px] text-slate">Ready to paste into the Off Tangent group or a LinkedIn post. It updates with the list.</p>
          <pre className="num max-h-[460px] overflow-auto scroll-thin whitespace-pre-wrap rounded-sm border border-line bg-sunken p-3 text-[11.5px] leading-[1.6]">{text}</pre>
        </Panel>
        <Panel title="How to apply, for a first talk">
          <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-[13px]">
            <li>Pick one problem you solved at work or in a project. That is your talk.</li>
            <li>Title: promise one clear thing, 25 to 70 characters.</li>
            <li>Short abstract: the moment or mistake, what you show, what people leave with.</li>
            <li>Three takeaways: an action, a decision rule, a check.</li>
            <li>Read the CFP page for length, format and travel support.</li>
            <li>Submit a few days early and note the date. Then shortlist the next one.</li>
          </ol>
        </Panel>
      </div>
    </div>
  );
}

function Rows({ cfps, have, onShortlist, showNote }: { cfps: Cfp[]; have: Set<string>; onShortlist: (c: Cfp) => void; showNote?: boolean }) {
  return (
    <ul>
      {cfps.map((c) => {
        const added = have.has(c.key || c.id);
        return (
          <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-line/70 py-2.5 last:border-0">
            <div className="min-w-0">
              <a href={c.cfpUrl} target="_blank" rel="noreferrer" className="block truncate text-[13.5px] font-medium hover:underline underline-offset-2">{c.name}</a>
              <p className="truncate text-[12px] text-slate">{where(c)} · event <span className="num">{range(c.eventStart, c.eventEnd)}</span></p>
              {showNote && c.pick?.note && <p className={cx("mt-0.5 text-[12.5px]")}>{c.pick.note}</p>}
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline"><CoverPill label="Travel" value={c.travel} options={[c.travel]} /></span>
              <Countdown date={c.cfpClose} compact />
              <Btn size="sm" tone={added ? "ghost" : "default"} disabled={added} onClick={() => onShortlist(c)}>{added ? "On board" : "Shortlist"}</Btn>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
