import type { ButtonHTMLAttributes, ReactNode } from "react";
import { countdown } from "../lib/dates";
import type { Category, Stage, Stay, Travel } from "../types";
import { CATEGORIES, STAGES } from "../types";

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "default" | "primary" | "ghost" | "accent"; size?: "sm" | "md" };
export function Btn({ tone = "default", size = "md", className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-sm border font-medium whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer",
        size === "sm" ? "h-7 px-2 text-[12px]" : "h-8 px-3 text-[13px]",
        tone === "default" && "border-line bg-white hover:border-line-strong hover:bg-paper",
        tone === "primary" && "border-navy bg-navy text-white hover:bg-navy-soft",
        tone === "accent" && "border-ver bg-ver text-white hover:brightness-95",
        tone === "ghost" && "border-transparent hover:bg-black/[0.04] text-slate hover:text-navy",
        className,
      )}
    />
  );
}

export function Countdown({ date, compact }: { date: string; compact?: boolean }) {
  const c = countdown(date);
  return (
    <span
      className={cx(
        "num inline-flex h-[20px] items-center rounded-xs px-1.5 text-[11px] font-medium whitespace-nowrap",
        c.tone === "urgent" && "bg-ver text-white",
        c.tone === "soon" && "bg-ver-soft text-ver-ink",
        c.tone === "calm" && "bg-calm text-slate",
        c.tone === "past" && "text-mute line-through decoration-mute/50",
        c.tone === "none" && "text-mute border border-dashed border-line-strong",
      )}
      title={date || "No deadline found yet"}
    >
      {compact ? c.label.replace(" left", "").replace("closing today", "today") : c.label}
    </span>
  );
}

const COVER_STYLE: Record<string, string> = {
  Yes: "bg-ok-soft text-ok border-ok-line",
  Partial: "bg-warn-soft text-warn border-warn-line",
  No: "bg-white text-mute border-line",
  TBD: "bg-white text-slate border-dashed border-line-strong",
};

export function CoverPill<T extends Travel | Stay>({ value, options, onChange, label }: {
  value: T; options: T[]; onChange?: (v: T) => void; label: string;
}) {
  const next = () => onChange!(options[(options.indexOf(value) + 1) % options.length]);
  const base = "num inline-flex h-[20px] min-w-[52px] items-center justify-center rounded-xs border px-1.5 text-[11px] font-medium";
  if (!onChange)
    return <span title={`${label}: ${value}`} className={cx(base, COVER_STYLE[value])}>{value}</span>;
  return (
    <button
      type="button"
      onClick={next}
      title={`${label}: ${value}. Click to change`}
      aria-label={`${label}: ${value}`}
      className={cx(base, COVER_STYLE[value], "cursor-pointer hover:border-navy/40")}
    >
      {value}
    </button>
  );
}

const STAGE_DOT: Record<Stage, string> = {
  Discovered: "bg-transparent border border-slate",
  Shortlisted: "bg-slate",
  Drafting: "bg-warn",
  Submitted: "bg-navy",
  Accepted: "bg-ok",
  Rejected: "bg-transparent border border-mute",
};

export function StageDot({ stage }: { stage: Stage }) {
  return <span className={cx("inline-block size-[7px] shrink-0 rounded-full", STAGE_DOT[stage])} />;
}

export function StageSelect({ value, onChange }: { value: Stage; onChange: (s: Stage) => void }) {
  return (
    <label className="relative inline-flex h-[22px] items-center gap-1.5 rounded-xs border border-transparent pl-1.5 pr-1 hover:border-line">
      <StageDot stage={value} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Stage)}
        className={cx("appearance-none bg-transparent pr-3 text-[12px] cursor-pointer outline-none", value === "Rejected" && "text-mute")}
        aria-label="Status"
      >
        {STAGES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <span className="pointer-events-none absolute right-1 text-[9px] text-mute">▾</span>
    </label>
  );
}

export const catLabel = (c: Category) => CATEGORIES.find((x) => x.id === c)?.label ?? c;

export function CatTag({ cat }: { cat: Category }) {
  return <span className="num text-[11px] text-slate whitespace-nowrap">{catLabel(cat).toLowerCase().replace(/ & /g, "/")}</span>;
}

export function Chip({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "inline-flex h-7 items-center gap-1.5 rounded-sm border px-2.5 text-[12px] cursor-pointer transition-colors",
        on ? "border-navy bg-navy text-white" : "border-line bg-white text-slate hover:text-navy hover:border-line-strong",
      )}
    >
      <span className={cx("size-[9px] rounded-[1px] border", on ? "bg-ver border-ver" : "border-line-strong")} />
      {children}
      {count !== undefined && <span className={cx("num text-[11px]", on ? "text-white/60" : "text-mute")}>{count}</span>}
    </button>
  );
}

export function Badge({ children, tone = "line" }: { children: ReactNode; tone?: "line" | "ver" | "ok" | "navy" }) {
  return (
    <span
      className={cx(
        "inline-flex h-[20px] items-center rounded-xs px-1.5 text-[11px] font-medium whitespace-nowrap border",
        tone === "line" && "border-line text-slate bg-white",
        tone === "ver" && "border-ver-line text-ver-ink bg-ver-soft",
        tone === "ok" && "border-ok-line text-ok bg-ok-soft",
        tone === "navy" && "border-navy text-navy bg-white",
      )}
    >
      {children}
    </span>
  );
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-line pb-1.5 mb-2">
      <h3 className="text-[12px] font-semibold text-navy">{children}</h3>
      {right}
    </div>
  );
}
