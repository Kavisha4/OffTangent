// All dates are local calendar dates as YYYY-MM-DD. Never parse them with new Date(str),
// which reads them as UTC midnight and shifts a day west of Greenwich.

export function toYmd(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromYmd(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function today(): string {
  return toYmd(new Date());
}

export function addDays(ymd: string, n: number): string {
  const d = fromYmd(ymd);
  d.setDate(d.getDate() + n);
  return toYmd(d);
}

/** Whole days from today to the date; negative once it has passed. */
export function daysUntil(ymd: string): number | null {
  if (!ymd) return null;
  const ms = fromYmd(ymd).getTime() - fromYmd(today()).getTime();
  return Math.round(ms / 86_400_000);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function short(ymd: string): string {
  if (!ymd) return "not found";
  const d = fromYmd(ymd);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]}${sameYear ? "" : ` ${String(d.getFullYear()).slice(2)}`}`;
}

export function range(start: string, end: string): string {
  if (!start) return "not found";
  if (!end || end === start) return short(start);
  const a = fromYmd(start), b = fromYmd(end);
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear())
    return `${String(a.getDate()).padStart(2, "0")}–${short(end)}`;
  return `${short(start)} – ${short(end)}`;
}

export function countdown(ymd: string): { label: string; tone: "urgent" | "soon" | "calm" | "past" | "none" } {
  const n = daysUntil(ymd);
  if (n === null) return { label: "no date", tone: "none" };
  if (n < 0) return { label: "closed", tone: "past" };
  if (n === 0) return { label: "closing today", tone: "urgent" };
  if (n <= 7) return { label: `${n}d left`, tone: "urgent" };
  if (n <= 21) return { label: `${n}d left`, tone: "soon" };
  return { label: `${n}d left`, tone: "calm" };
}

export function clock(ts: number): string {
  const d = new Date(ts);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, "0")).join(":");
}

export function monthLabel(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export function isBetween(ymd: string, start: string, end: string): boolean {
  if (!ymd || !start) return false;
  return ymd >= start && ymd <= (end || start);
}
