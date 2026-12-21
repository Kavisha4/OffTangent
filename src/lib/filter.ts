import type { Cfp, Filters } from "../types";
import { daysUntil } from "./dates";
import { parseQuery, type Parsed } from "./search";

let cached: { q: string; p: Parsed } | null = null;
const parsed = (q: string) => (cached?.q === q ? cached.p : (cached = { q, p: parseQuery(q) }).p);

const ACTIVE = new Set(["Discovered", "Shortlisted", "Drafting"]);

export function matches(c: Cfp, f: Filters, opts: { ignoreCategory?: boolean } = {}): boolean {
  if (!opts.ignoreCategory && f.category !== "all" && c.category !== f.category) return false;
  if (f.travel && !(c.travel === "Yes" || c.travel === "Partial")) return false;
  if (f.stay && c.stay !== "Yes") return false;
  if (f.remote && c.format === "In person") return false;
  if (f.soon) {
    const d = daysUntil(c.cfpClose);
    if (d === null || d < 0 || d > 7 || !ACTIVE.has(c.stage)) return false;
  }
  if (f.firstTime && !c.tags.includes("First-Time Friendly")) return false;
  if (f.apac && !(c.region === "India" || c.region === "APAC")) return false;
  if (f.query && !parsed(f.query).test(c)) return false;
  return true;
}

export const isOpen = (c: Cfp) => (daysUntil(c.cfpClose) ?? 1) >= 0;

export function byDeadline(a: Cfp, b: Cfp): number {
  // Open CFPs by nearest deadline, then closed ones, then rows with no deadline.
  const da = daysUntil(a.cfpClose), db = daysUntil(b.cfpClose);
  const rank = (d: number | null) => (d === null ? 2 : d < 0 ? 1 : 0);
  return rank(da) - rank(db) || (rank(da) === 1 ? (db ?? 0) - (da ?? 0) : (da ?? 0) - (db ?? 0));
}
