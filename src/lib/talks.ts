// Kavisha's top talks, copied from her portfolio files by scripts/build_talks.py.
// The apply page only pastes text that is already in those files.
import data from "../data/talks.json";
import type { BioLength, Cfp } from "../types";

export interface Talk {
  code: string;
  title: string;
  track: string;
  level: string;
  audience: string;
  status: string;
  duration: string;
  short: string;
  abstract: string;
  takeaways: string[];
  prereqs: string;
  draft_note?: string;
}

export const TALKS: Talk[] = data.talks as Talk[];
export const BIOS: Record<BioLength, string> = data.bios as Record<BioLength, string>;
export const ORGANISER_MESSAGE: string = data.organiser_message;

/** What each talk is about, for matching against an event's name, theme and the agent's fit. */
const WORDS: Record<string, string[]> = {
  L07: ["ai", "agent", "agentic", "memory", "llm", "rag", "genai", "gen ai", "mcp", "vector", "women", "wtm"],
  L01: ["ai", "llm", "slm", "ml", "machine learning", "model", "genai", "inference", "mlops", "gemma", "devfest", "gdg", "google", "data science"],
  L18: ["jira", "atlassian", "confluence", "mcp", "coding", "copilot", "developer productivity", "devex", "agent", "automation", "ai coding"],
  L06: ["security", "cyber", "bsides", "owasp", "devsecops", "appsec", "ai", "women", "wtm", "grace hopper", "ghc"],
  L02: ["observability", "prometheus", "grafana", "sre", "platform", "devops", "kubernetes", "k8s", "kcd", "cloud native", "cncf", "monitoring", "reliability"],
  L03: ["kubernetes", "k8s", "kafka", "platform", "sre", "deployment", "canary", "cloud native", "cncf", "kcd", "devops", "argo"],
  L20: ["git", "github", "open source", "opensource", "foss", "student", "community", "workshop", "hacktoberfest", "beginner", "college"],
  L04: ["ai", "ui", "frontend", "react", "web", "javascript", "genai", "llm", "ux", "design"],
  L13: ["mcp", "ai", "agent", "student", "beginner", "backend", "tools"],
};
const FAMILY: Record<string, string[]> = {
  ai_agents: ["L07", "L01", "L13"], ai_dev: ["L18"], sre_platform: ["L02", "L03"], backend: ["L03"],
  security: ["L06"], community: ["L20"], women: ["L06", "L07"],
};

const has = (w: string, text: string) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(text);

/** Your talks ranked for this CFP, best first, with the words that matched. */
export function suggestTalks(c: Cfp): { talk: Talk; score: number; why: string[] }[] {
  const text = `${c.name} ${c.theme} ${c.requirements}`.toLowerCase();
  return TALKS.map((talk) => {
    const hits = (WORDS[talk.code] || []).filter((w) => has(w, text));
    const fam = (c.fit || []).filter((f) => FAMILY[f]?.includes(talk.code));
    let score = hits.length * 10 + fam.length * 15;
    if (/needs updating|idea-level/i.test(talk.status)) score -= 8;
    const why = [...fam.map((f) => f.replace("_", " ")), ...hits.slice(0, 3)];
    return { talk, score, why: [...new Set(why)] };
  }).sort((a, b) => b.score - a.score);
}

/** The status line's warnings, e.g. "Needs updating" or a wording rule, so you see them before you paste. */
export function caveat(t: Talk): string {
  const s = t.status;
  if (/^ready to submit\.?$/i.test(s) || /^delivered, reusable\.?$/i.test(s)) return "";
  return s;
}

/** True when the status asks you to fix or confirm something before submitting. */
export function mustCheck(t: Talk): boolean {
  return /needs updating|idea-level|after making|wording rule|confirm|co-present|placeholder/i.test(t.status);
}
