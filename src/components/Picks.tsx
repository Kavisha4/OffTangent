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

const emptyDigest = "No calls are featured in this week’s digest.";
const digestFooter = "Stuck on the abstract? Post your draft in the group and we'll review it before the deadline.";

function WeeklyDigest({ picks, soon }: { picks: Cfp[]; soon: Cfp[] }) {
  const monday = new Date();
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const edition = "Week of " + monday.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  const sections = [
    { title: "Featured calls", calls: picks, showNotes: true },
    { title: "Good first stages closing soon", calls: soon, showNotes: false },
  ].filter(section => section.calls.length);
  function details(c: Cfp) {
    return [where(c), c.cfpClose ? "Closes " + short(c.cfpClose) : "Deadline unconfirmed"].filter(Boolean).join(" · ");
  }
  const text = [
    "Off Tangent · Weekly digest", edition, "",
    ...sections.flatMap(({title, calls, showNotes}) => [
      title, "",
      ...calls.flatMap((c, i) => [
        (i + 1) + ". " + c.name, details(c),
        ...(showNotes && c.pick?.note ? [c.pick.note] : []), c.cfpUrl, "",
      ]),
    ]),
    sections.length ? digestFooter : emptyDigest,
  ].join("\n");

  return <Panel title="Weekly digest" right={<CopyBtn text={text} />}>
    <article className="weekly-edition">
      <header><span>Off Tangent</span><p>{edition}</p></header>
      {sections.map(({title,calls,showNotes}) => <section key={title}>
        <h4>{title}</h4>
        <ol>{calls.map(c => <li key={c.id}>
          <a href={c.cfpUrl} target="_blank" rel="noreferrer">{c.name}</a>
          <p>{details(c)}</p>
          {showNotes && c.pick?.note && <p className="edition-note">{c.pick.note}</p>}
        </li>)}</ol>
      </section>)}
      <footer>{sections.length ? digestFooter : emptyDigest}</footer>
    </article>
  </Panel>;
}

export function PicksPage({ picks, soon, have, onShortlist, updated }: {
  picks: Cfp[]; soon: Cfp[]; have: Set<string>; onShortlist: (c: Cfp) => void; updated: string;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Panel title="This week’s picks">
          {picks.length ? <Rows cfps={picks} have={have} onShortlist={onShortlist} showNote /> : (
            <p className="text-[13px] text-slate">No featured CFPs this week. Browse Open CFPs to find a call to save.</p>
          )}
        </Panel>
        <Panel title="Good first stages, closing in the next 4 weeks">
          {soon.length ? <Rows cfps={soon} have={have} onShortlist={onShortlist} /> : <p className="text-[13px] text-slate">Nothing suitable closes in the next four weeks.</p>}
          <p className="mt-2 text-[11.5px] text-slate">Community days, DevFests, KCDs, online events and bootcamps, from the live list. {updated}</p>
        </Panel>
      </div>
      <div className="flex flex-col gap-4">
        <WeeklyDigest picks={picks} soon={soon} />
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
