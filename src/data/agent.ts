// Adapter between the speaking agent (careeros/src/career_os/agents/speaking) and the dashboard.
//
// The agent keeps its records in Notion. `speak export-dashboard` writes them to a JSON
// snapshot with the shape below (snake_case, same field names as models.Opportunity).
// The dashboard reads that snapshot in three ways:
//   1. dashboard/public/agent-snapshot.json when you run `npm run dev` locally,
//   2. a pasted snapshot (Agent panel > Paste snapshot) anywhere, including the hosted link,
//   3. later, a live endpoint: set AGENT_ENDPOINT below and nothing else changes.

import type { Category, Cfp, FeedItem, Format, Region, Stage, Stay, Travel } from "../types";
import { EMPTY_NOTES } from "../types";
import { defaultTasks, uid } from "./sample";

export const AGENT_ENDPOINT = "./agent-snapshot.json";

export interface AgentOpportunity {
  page_id: string | null;
  event: string;
  cfp_url: string;
  event_url?: string;
  discovery_source?: string;
  deadline?: string | null;
  deadline_tz?: string;
  event_start?: string | null;
  event_end?: string | null;
  location?: string;
  country?: string;
  format?: string;
  theme?: string;
  tracks?: string;
  eligibility?: string;
  travel_covered?: string;
  accommodation_covered?: string;
  submission_requirements?: string;
  score?: number | null;
  status?: string;
  notes?: string;
  key?: string;
}

export interface AgentSubmission {
  opportunity_page_id: string;
  title: string;
  talk_id?: string;
  slot_state: string;
  confirmation?: string;
}

export interface AgentSnapshot {
  generated_at: string;
  source: string;
  opportunities: AgentOpportunity[];
  submissions?: AgentSubmission[];
}

// models.OPPORTUNITY_STATUSES -> dashboard pipeline stage
const STAGE_MAP: Record<string, Stage> = {
  Discovered: "Discovered", "Research required": "Discovered", Eligible: "Discovered",
  Shortlisted: "Shortlisted", Ranked: "Shortlisted", "Approved for submission": "Shortlisted",
  "Draft prepared": "Drafting", "Ready for review": "Drafting",
  Submitted: "Submitted", Waitlisted: "Submitted",
  Accepted: "Accepted",
  Rejected: "Rejected", Withdrawn: "Rejected", "CFP closed": "Rejected",
};

const travelOf = (v = ""): Travel => (v === "Yes" || v === "Partial" || v === "No" ? v : "TBD");
const stayOf = (v = ""): Stay => (v === "Yes" || v === "No" ? v : v === "Partial" ? "Yes" : "TBD");
const formatOf = (v = ""): Format => (v === "Online" || v === "Hybrid" ? v : "In person");

const RULES: Array<[Category, RegExp]> = [
  ["hack", /hackathon|hack\b|workshop|mentor|judge/i],
  ["wit", /women|wit\b|she |girls|grace hopper|ghc|diversity|inclusion/i],
  ["ai", /\bai\b|ml\b|machine learning|llm|genai|gen ai|agent|data science|nlp|vision|model/i],
  ["devrel", /devrel|speaking|community|career|developer experience|writing|leadership/i],
  ["cloud", /cloud|kubernetes|k8s|devops|backend|distributed|infra|platform|database|sre|java|go\b|rust/i],
];

export function categorize(text: string): Category {
  for (const [cat, re] of RULES) if (re.test(text)) return cat;
  return "cloud";
}

const APAC = /singapore|japan|australia|indonesia|malaysia|philippines|vietnam|thailand|korea|taiwan|hong kong|new zealand|sri lanka|bangladesh|nepal/i;
const EUROPE = /germany|netherlands|uk|united kingdom|france|spain|portugal|poland|italy|sweden|norway|denmark|finland|ireland|belgium|austria|switzerland|czech|greece|romania|hungary|estonia|latvia|lithuania/i;
const AMERICAS = /usa|united states|canada|mexico|brazil|argentina|chile|colombia|peru/i;

export function regionOf(country = "", format: Format): Region {
  if (format === "Online") return "Online";
  if (/india/i.test(country)) return "India";
  if (APAC.test(country)) return "APAC";
  if (EUROPE.test(country)) return "Europe";
  if (AMERICAS.test(country)) return "Americas";
  if (/uae|saudi|qatar|israel|turkey/i.test(country)) return "Middle East";
  if (/nigeria|kenya|south africa|egypt|ghana/i.test(country)) return "Africa";
  return "APAC";
}

/** CFP URL dedupe key, same rules as models.normalize_cfp_url. */
export function cfpKey(url: string): string {
  let raw = (url || "").trim();
  if (!raw) return "";
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const path = u.pathname.replace(/\/+/g, "/").replace(/\/$/, "").toLowerCase();
    const q = [...u.searchParams.entries()]
      .filter(([k]) => !/^(utm_|ref$|fbclid$|gclid$|source$)/i.test(k))
      .map(([k, v]) => `${k}=${v}`).sort().join("&");
    return host + path + (q ? `?${q}` : "");
  } catch {
    return raw.toLowerCase();
  }
}

export function opportunityToCfp(o: AgentOpportunity, subs: AgentSubmission[] = []): Cfp {
  const format = formatOf(o.format);
  const [city = ""] = (o.location || "").split(",").map((s) => s.trim());
  const mine = subs.filter((s) => s.opportunity_page_id === o.page_id && s.slot_state !== "Withdrawn");
  let stage: Stage = STAGE_MAP[o.status || "Discovered"] || "Discovered";
  if (mine.some((s) => s.slot_state === "Submitted") && (stage === "Discovered" || stage === "Shortlisted" || stage === "Drafting"))
    stage = "Submitted";
  const tags: Cfp["tags"] = [];
  if (o.travel_covered === "Yes") tags.push("Travel Funded");
  if (/first[- ]time|beginner|new speaker/i.test(`${o.eligibility} ${o.theme}`)) tags.push("First-Time Friendly");
  if (/mentor/i.test(`${o.eligibility} ${o.theme} ${o.notes}`)) tags.push("Mentor Support");
  return {
    id: o.page_id ? `notion_${o.page_id}` : uid("cfp"),
    agentPageId: o.page_id || undefined,
    agentScore: o.score ?? undefined,
    name: o.event,
    city: format === "Online" ? "Online" : city || o.location || "",
    country: o.country || "",
    region: regionOf(o.country, format),
    format,
    category: categorize(`${o.event} ${o.theme} ${o.tracks}`),
    cfpUrl: o.cfp_url,
    source: o.discovery_source || "Agent",
    cfpClose: o.deadline || "",
    eventStart: o.event_start || "",
    eventEnd: o.event_end || o.event_start || "",
    travel: travelOf(o.travel_covered),
    stay: stayOf(o.accommodation_covered),
    honorarium: "",
    stage,
    tags,
    theme: o.theme || o.tracks || "",
    requirements: o.submission_requirements || "",
    tasks: defaultTasks(stage),
    notes: { ...EMPTY_NOTES, title: mine[0]?.title || "", freeform: o.notes || "" },
    updatedAt: Date.now(),
  };
}

export function isSnapshot(x: unknown): x is AgentSnapshot {
  return !!x && typeof x === "object" && Array.isArray((x as AgentSnapshot).opportunities);
}

/** Turn a snapshot into feed lines: PARSED for new CFPs, DUPLICATE for ones already on the desk. */
export function snapshotToFeed(snap: AgentSnapshot, existing: Cfp[]): FeedItem[] {
  const have = new Set(existing.map((c) => cfpKey(c.cfpUrl)));
  const now = Date.now();
  return snap.opportunities.map((o, i) => {
    const key = cfpKey(o.cfp_url);
    const missing = [!o.deadline && "deadline", !o.event_start && "event date",
      (!o.travel_covered || o.travel_covered === "Unknown") && "travel"].filter(Boolean);
    const dup = have.has(key);
    return {
      id: uid("f"),
      ts: now + i,
      source: o.discovery_source || snap.source || "speaking agent",
      url: o.cfp_url,
      title: o.event,
      status: dup ? "DUPLICATE" : "PARSED",
      confidence: missing.length ? Math.max(0.5, 0.95 - missing.length * 0.12) : 0.95,
      detail: dup ? "Already on your desk" : missing.length ? `Missing: ${missing.join(", ")}` : undefined,
      draft: dup ? undefined : opportunityToCfp(o, snap.submissions),
    } satisfies FeedItem;
  });
}

export async function fetchSnapshot(): Promise<AgentSnapshot> {
  const res = await fetch(AGENT_ENDPOINT, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!isSnapshot(data)) throw new Error("Not an agent snapshot");
  return data;
}
