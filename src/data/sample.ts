// Sample conferences for the Community Demo (and an optional, clearly marked sample set
// for an empty My Desk). Every event here is fictional so nobody mistakes a demo date
// for a real deadline. Dates are offsets from today so the demo always looks current.

import { addDays, today } from "../lib/dates";
import type { Cfp, FeedItem, Stage, Task } from "../types";
import { EMPTY_NOTES } from "../types";

let n = 0;
export const uid = (p = "id") => `${p}_${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const SUBMITTED_TASKS = [
  "Confirm abstract upload",
  "Send headshot & bio",
  "Confirm travel reimbursement",
  "Book travel",
  "Book hotel",
  "Finalize slide deck",
];

export function defaultTasks(stage: Stage): Task[] {
  if (stage !== "Submitted" && stage !== "Accepted") return [];
  return SUBMITTED_TASKS.map((text) => ({ id: uid("t"), text, done: false }));
}

type Seed = Omit<Cfp, "id" | "cfpClose" | "eventStart" | "eventEnd" | "tasks" | "notes" | "updatedAt"> & {
  close: number; start: number; days: number; done?: number[]; notes?: Partial<Cfp["notes"]>;
};

const SEEDS: Seed[] = [
  {
    name: "Inference Summit", city: "Bengaluru", country: "India", region: "India", format: "In person",
    category: "ai", cfpUrl: "https://sessionize.com/inference-summit-blr", source: "Sessionize",
    close: 3, start: 48, days: 2, travel: "Partial", stay: "Yes", honorarium: "Speaker pass",
    stage: "Shortlisted", tags: ["First-Time Friendly", "Mentor Support"],
    theme: "Running LLM inference in production: cost, latency and evaluation.",
    requirements: "Title, 300-word abstract, 3 takeaways, speaker bio, past talk link (optional).",
  },
  {
    name: "AgentOps Europe", city: "Amsterdam", country: "Netherlands", region: "Europe", format: "In person",
    category: "ai", cfpUrl: "https://agentops.eu/cfp", source: "PaperCall",
    close: 0, start: 95, days: 2, travel: "Yes", stay: "Yes", honorarium: "€500",
    stage: "Drafting", tags: ["Travel Funded"],
    theme: "Building, observing and governing AI agents in real systems.",
    requirements: "Title, abstract, outline, audience level, 2-minute video intro.",
    notes: { title: "Your agent needs an on-call rotation", audience: "Intermediate backend engineers",
      abstract: "## Hook\nAgents fail like distributed systems, not like chatbots.\n\n- Tracing tool calls\n- Budgets and kill switches\n- **Evals** in CI" },
  },
  {
    name: "Monsoon Systems Conf", city: "Mumbai", country: "India", region: "India", format: "Hybrid",
    category: "cloud", cfpUrl: "https://monsoonsystems.in/speak", source: "confs.tech",
    close: 12, start: 70, days: 2, travel: "Yes", stay: "Yes", honorarium: "Travel + stay",
    stage: "Drafting", tags: ["Travel Funded", "First-Time Friendly"],
    theme: "Distributed systems, queues, databases and the incidents that taught us.",
    requirements: "Title, abstract, outline, prior speaking (optional).",
  },
  {
    name: "KubeHarbor Asia", city: "Singapore", country: "Singapore", region: "APAC", format: "In person",
    category: "cloud", cfpUrl: "https://kubeharbor.asia/cfp", source: "Sessionize",
    close: -6, start: 40, days: 3, travel: "Partial", stay: "No", honorarium: "Ticket",
    stage: "Submitted", tags: [], done: [0, 1],
    theme: "Platform engineering and Kubernetes at scale.",
    requirements: "Title, abstract, level, session type.",
  },
  {
    name: "Latency Matters", city: "Berlin", country: "Germany", region: "Europe", format: "In person",
    category: "cloud", cfpUrl: "https://latencymatters.dev/cfp", source: "PaperCall",
    close: -20, start: 25, days: 2, travel: "Yes", stay: "Yes", honorarium: "€300",
    stage: "Accepted", tags: ["Travel Funded"], done: [0, 1, 2],
    theme: "Performance engineering from kernel to browser.",
    requirements: "Accepted. Slides due one week before.",
  },
  {
    name: "Women Who Ship APAC", city: "Hyderabad", country: "India", region: "India", format: "In person",
    category: "wit", cfpUrl: "https://womenwhoship.org/apac/cfp", source: "Luma",
    close: 5, start: 33, days: 1, travel: "Yes", stay: "Yes", honorarium: "Travel + stay",
    stage: "Shortlisted", tags: ["First-Time Friendly", "Mentor Support", "Travel Funded"],
    theme: "Stories and lessons from women engineers shipping real products.",
    requirements: "Title, 150-word abstract, short bio. Mentors pair with first-time speakers.",
  },
  {
    name: "Stage Ready Online", city: "Online", country: "", region: "Online", format: "Online",
    category: "devrel", cfpUrl: "https://stageready.events/cfp", source: "CFPLand",
    close: 20, start: 55, days: 1, travel: "No", stay: "No", honorarium: "None",
    stage: "Discovered", tags: ["First-Time Friendly", "Mentor Support"],
    theme: "Lightning talks on learning in public, writing and speaking.",
    requirements: "Title and 100-word abstract. 10-minute slots.",
  },
  {
    name: "Prompt to Prod Hack Weekend", city: "Pune", country: "India", region: "India", format: "In person",
    category: "hack", cfpUrl: "https://prompt2prod.dev/mentors", source: "Devfolio",
    close: 9, start: 30, days: 2, travel: "No", stay: "TBD", honorarium: "None",
    stage: "Discovered", tags: ["First-Time Friendly"],
    theme: "Mentor and run a workshop at a 36-hour GenAI hackathon.",
    requirements: "Workshop title, 90-minute outline, mentor availability.",
  },
  {
    name: "Small Models Workshop", city: "Online", country: "", region: "Online", format: "Online",
    category: "ai", cfpUrl: "https://smallmodels.ws/cfp", source: "GitHub",
    close: 27, start: 62, days: 1, travel: "No", stay: "No", honorarium: "None",
    stage: "Discovered", tags: [],
    theme: "On-device and small language models: training, distillation, evaluation.",
    requirements: "Title, 2-page extended abstract (PDF).",
  },
  {
    name: "Open Infra Days", city: "Tokyo", country: "Japan", region: "APAC", format: "In person",
    category: "cloud", cfpUrl: "https://openinfradays.jp/cfp", source: "Sessionize",
    close: 2, start: 80, days: 2, travel: "TBD", stay: "TBD", honorarium: "TBD",
    stage: "Discovered", tags: [],
    theme: "Open source infrastructure, storage and networking.",
    requirements: "Title, abstract, outline, video of a past talk.",
  },
  {
    name: "Vector Search Days", city: "Chennai", country: "India", region: "India", format: "In person",
    category: "ai", cfpUrl: "https://vectordays.in/cfp", source: "Luma",
    close: -30, start: 10, days: 1, travel: "No", stay: "No", honorarium: "None",
    stage: "Rejected", tags: [],
    theme: "Retrieval, embeddings and search quality.",
    requirements: "Closed.",
  },
];

export function seedCfps(opts: { sample?: boolean } = {}): Cfp[] {
  const t = today();
  return SEEDS.map(({ close, start, days, done = [], notes, ...s }) => {
    const tasks = defaultTasks(s.stage).map((task, i) => ({ ...task, done: done.includes(i) }));
    return {
      ...s,
      id: uid("cfp"),
      cfpClose: addDays(t, close),
      eventStart: addDays(t, start),
      eventEnd: addDays(t, start + days - 1),
      tasks,
      notes: { ...EMPTY_NOTES, ...notes },
      sample: opts.sample || undefined,
      updatedAt: Date.now(),
    };
  });
}

// What the simulated "Run Live Sync" finds, in order. Mixes new finds, a duplicate of an
// existing row and a failing source, so the demo shows the agent being honest.
export const SYNC_SCRIPT: Array<{ source: string; url: string; title: string; status: FeedItem["status"];
  confidence?: number; detail?: string; draft?: Omit<Seed, "stage" | "tags"> & { tags?: Cfp["tags"] } }> = [
  { source: "Sessionize API", url: "sessionize.com/api/v2/cfps?open=true", title: "Edge AI Days", status: "PARSED", confidence: 0.94,
    draft: { name: "Edge AI Days", city: "Bengaluru", country: "India", region: "India", format: "In person", category: "ai",
      cfpUrl: "https://sessionize.com/edge-ai-days", source: "Sessionize", close: 6, start: 52, days: 1, travel: "Partial",
      stay: "Yes", honorarium: "Speaker pass", tags: ["First-Time Friendly"],
      theme: "Running models on phones, cameras and microcontrollers.", requirements: "Title, abstract, 3 takeaways, bio." } },
  { source: "PaperCall", url: "papercall.io/events?open=1", title: "Inference Summit", status: "DUPLICATE", confidence: 0.99,
    detail: "Already in pipeline (same CFP URL)" },
  { source: "confs.tech (GitHub)", url: "github.com/tech-conferences/conference-data", title: "Postgres by the Sea", status: "PARSED", confidence: 0.88,
    draft: { name: "Postgres by the Sea", city: "Goa", country: "India", region: "India", format: "In person", category: "cloud",
      cfpUrl: "https://pgbythesea.in/cfp", source: "confs.tech", close: 15, start: 75, days: 2, travel: "Yes", stay: "Yes",
      honorarium: "Travel + stay", tags: ["Travel Funded"],
      theme: "Postgres internals, operations and extensions.", requirements: "Title, abstract, outline." } },
  { source: "CFPLand RSS", url: "cfpland.com/feed", title: "Unknown event (page timed out)", status: "ERROR",
    detail: "Timeout after 20s, will retry next run" },
  { source: "Luma", url: "lu.ma/discover?q=call+for+speakers", title: "Women in AI Meetup Pune", status: "PARSED", confidence: 0.81,
    draft: { name: "Women in AI Meetup", city: "Pune", country: "India", region: "India", format: "In person", category: "wit",
      cfpUrl: "https://lu.ma/wai-pune-speakers", source: "Luma", close: 4, start: 21, days: 1, travel: "No", stay: "No",
      honorarium: "None", tags: ["First-Time Friendly", "Mentor Support"],
      theme: "Short talks from women building with AI.", requirements: "Title and 2-line pitch." } },
  { source: "Devfolio", url: "devfolio.co/hackathons?mentors=open", title: "Agent Arena Hackathon", status: "PARSED", confidence: 0.77,
    draft: { name: "Agent Arena Hackathon", city: "Online", country: "", region: "Online", format: "Online", category: "hack",
      cfpUrl: "https://agentarena.devfolio.co/judges", source: "Devfolio", close: 11, start: 26, days: 2, travel: "No", stay: "No",
      honorarium: "None", tags: [], theme: "Judge and mentor an online AI agents hackathon.", requirements: "Short bio, availability." } },
  { source: "PaperCall", url: "papercall.io/events?open=1", title: "Frontend Nation (closed)", status: "SKIPPED",
    detail: "CFP already closed" },
];

export function draftFromScript(d: NonNullable<(typeof SYNC_SCRIPT)[number]["draft"]>): Cfp {
  const t = today();
  const { close, start, days, done: _d, notes: _n, tags = [], ...rest } = d as typeof d & { done?: number[]; notes?: unknown };
  return {
    ...rest, tags, id: uid("cfp"), stage: "Discovered",
    cfpClose: addDays(t, close), eventStart: addDays(t, start), eventEnd: addDays(t, start + days - 1),
    tasks: [], notes: { ...EMPTY_NOTES }, updatedAt: Date.now(),
  };
}
