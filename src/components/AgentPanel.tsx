import { useState } from "react";
import { clock, short } from "../lib/dates";
import type { FeedItem, FeedStatus, Mode } from "../types";
import { Btn, catLabel, cx } from "./ui";

const STATUS_STYLE: Record<FeedStatus, string> = {
  FETCHING: "text-slate border-line",
  PARSED: "text-ok border-ok-line bg-ok-soft",
  DUPLICATE: "text-slate border-line bg-paper",
  ERROR: "text-ver-ink border-ver-line bg-ver-soft",
  SKIPPED: "text-mute border-line",
};

export function AgentPanel({ mode, feed, syncing, current, lastSync, onAdd, onDismiss, onPaste, onClear }: {
  mode: Mode; feed: FeedItem[]; syncing: boolean; current: string; lastSync?: number;
  onAdd: (f: FeedItem) => void; onDismiss: (f: FeedItem) => void;
  onPaste: (text: string) => string | null; onClear: () => void;
}) {
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const parsed = feed.filter((f) => f.status === "PARSED");
  const waiting = parsed.filter((f) => !f.handled).length;

  return (
    <section className="flex flex-col bg-white" aria-label="Agent extraction feed">
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center gap-3">
          <span className={cx("num inline-flex items-center gap-1.5 text-[11.5px]", syncing ? "text-ver-ink" : "text-ok")}>
            <span className={cx("size-[7px] rounded-full", syncing ? "bg-ver animate-pulse" : "bg-ok")} />
            {syncing ? "syncing" : "idle"}
          </span>
          <p className="num text-[11.5px] text-slate">
            {lastSync ? `last run ${clock(lastSync)}` : "not run yet"} · {parsed.length} parsed · {waiting} waiting for you
          </p>
        </div>
        {syncing && (
          <div className="mt-2.5">
            <div className="scanbar relative h-[2px] overflow-hidden bg-line" />
            <p className="num mt-1.5 truncate text-[11.5px] text-navy">
              {current}<span className="caret">▍</span>
            </p>
          </div>
        )}
      </div>

      <ol>
        {feed.length === 0 && !syncing && (
          <li className="px-4 py-8 text-[12.5px] text-slate">
            Nothing extracted yet. Press <b className="font-medium text-navy">{mode === "community" ? "Run Live Sync" : "Run sync now"}</b> to watch the agent read its sources. Every find waits here until you add it or dismiss it.
          </li>
        )}
        {feed.map((f) => (
          <li key={f.id} className={cx("border-b border-line/70 px-4 py-2.5", f.handled === "dismissed" && "opacity-45")}>
            <div className="flex items-center gap-2">
              <span className="num text-[10.5px] text-mute">{clock(f.ts)}</span>
              <span className={cx("num rounded-xs border px-1 text-[10px] font-semibold leading-[15px]", STATUS_STYLE[f.status])}>{f.status}</span>
              <span className="num truncate text-[10.5px] text-slate">{f.source}</span>
              {f.confidence !== undefined && (
                <span className="num ml-auto text-[10.5px] text-slate" title="Extraction confidence">{Math.round(f.confidence * 100)}%</span>
              )}
            </div>
            <p className="mt-1 text-[13px] font-medium leading-snug">{f.title}</p>
            <p className="num truncate text-[10.5px] text-mute">{f.url.replace(/^https?:\/\//, "")}</p>
            {f.draft && (
              <p className="num mt-1 text-[11px] text-slate">
                {catLabel(f.draft.category).toLowerCase()} · {f.draft.city} · closes {short(f.draft.cfpClose)} · travel {f.draft.travel.toLowerCase()}
              </p>
            )}
            {f.detail && <p className="mt-0.5 text-[11.5px] text-slate">{f.detail}</p>}
            {f.status === "PARSED" && !f.handled && (
              <div className="mt-2 flex gap-1.5">
                <Btn size="sm" tone="primary" onClick={() => onAdd(f)}>+ Add to pipeline</Btn>
                <Btn size="sm" onClick={() => onDismiss(f)}>Dismiss</Btn>
              </div>
            )}
            {f.handled === "added" && <p className="num mt-1 text-[11px] text-ok">added to pipeline</p>}
          </li>
        ))}
      </ol>

      <div className="border-t border-line px-4 py-2.5">
        {mode === "desk" && pasting ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const problem = onPaste(text);
              setErr(problem);
              if (!problem) { setText(""); setPasting(false); }
            }}
          >
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              placeholder='Paste the output of "speak export-dashboard"'
              className="num w-full rounded-sm border border-line p-2 text-[11px] outline-none focus:border-navy/50"
            />
            {err && <p className="mt-1 text-[11.5px] text-ver-ink">{err}</p>}
            <div className="mt-1.5 flex gap-1.5">
              <Btn size="sm" tone="primary" type="submit">Load into feed</Btn>
              <Btn size="sm" type="button" onClick={() => setPasting(false)}>Cancel</Btn>
            </div>
          </form>
        ) : (
          <div className="flex items-center gap-1.5">
            {mode === "desk" && <Btn size="sm" onClick={() => setPasting(true)}>Paste snapshot</Btn>}
            {feed.length > 0 && <Btn size="sm" tone="ghost" onClick={onClear}>Clear feed</Btn>}
          </div>
        )}
      </div>
    </section>
  );
}
