// Plain-language search over CFPs. "ML in India closing this month" becomes:
// topic machine learning (also matches "ML", "MLOps", "AI"), place India, deadline within 31 days.
// No model is called: it's a fixed vocabulary, so the same words always give the same results.
import type { Cfp } from "../types";
import { daysUntil } from "./dates";

const TOPICS: { label: string; keys: string[]; match: string[] }[] = [
  { label: "AI", keys: ["ai", "a.i.", "artificial intelligence", "genai", "gen ai", "generative ai"], match: ["ai", "artificial intelligence", "genai", "gen ai", "generative", "llm", "agent", "agentic", "machine learning", "ml", "copilot", "gpt", "rag", "mcp", "aiworld"] },
  { label: "Machine learning", keys: ["ml", "machine learning", "mlops", "deep learning", "data science"], match: ["ml", "machine learning", "mlops", "deep learning", "data science", "applied machine learning", "neural", "ai"] },
  { label: "LLMs and agents", keys: ["llm", "llms", "agent", "agents", "agentic", "rag", "mcp", "copilot"], match: ["llm", "agent", "agentic", "rag", "mcp", "copilot", "genai", "gen ai", "context", "ai"] },
  { label: "Cloud and DevOps", keys: ["cloud", "devops", "kubernetes", "k8s", "cloud native", "cncf", "kcd", "sre", "platform", "aws", "azure", "gcp"], match: ["cloud", "devops", "kubernetes", "k8s", "kcd", "cncf", "cloud native", "sre", "platform engineering", "observability", "aws", "azure", "gcp", "serverless", "multicloud"] },
  { label: "Backend", keys: ["backend", "java", "golang", "go", "kafka", "distributed", "api", "microservices"], match: ["backend", "java", "jvm", "spring", "golang", "go", "rust", "kafka", "distributed", "api", "microservices", "architecture", "database"] },
  { label: "Web and frontend", keys: ["web", "frontend", "front end", "react", "javascript", "js", "typescript", "node"], match: ["web", "frontend", "react", "javascript", "js", "typescript", "node", "vue", "angular", "css"] },
  { label: "Mobile", keys: ["mobile", "android", "ios", "flutter", "kotlin", "swift"], match: ["mobile", "android", "ios", "flutter", "kotlin", "swift"] },
  { label: "Data", keys: ["data", "analytics", "python", "sql"], match: ["data", "analytics", "python", "pycon", "sql", "bigquery", "data saturday"] },
  { label: "Security", keys: ["security", "cyber", "cybersecurity", "appsec", "devsecops", "bsides"], match: ["security", "cyber", "appsec", "devsecops", "bsides", "owasp"] },
  { label: "Open source", keys: ["open source", "opensource", "foss", "linux"], match: ["open source", "opensource", "foss", "linux", "fosdem", "scale"] },
  { label: "Women in tech", keys: ["women", "women in tech", "wtm", "diversity", "girls"], match: ["women", "wtm", "grace hopper", "girls", "diversity", "she"] },
  { label: "Community events", keys: ["community", "devfest", "gdg", "meetup", "student", "students"], match: ["community", "devfest", "gdg", "meetup", "student", "kcd", "days", "user group"] },
];

const PLACES: { label: string; keys: string[]; test: (c: Cfp) => boolean }[] = [
  { label: "India", keys: ["india", "indian", "bangalore", "bengaluru", "hyderabad", "pune", "delhi", "mumbai", "chennai"], test: (c) => c.region === "India" },
  { label: "India or APAC", keys: ["apac", "asia", "singapore", "japan"], test: (c) => c.region === "India" || c.region === "APAC" },
  { label: "Europe", keys: ["europe", "eu", "uk", "germany", "london", "berlin", "paris"], test: (c) => c.region === "Europe" },
  { label: "Americas", keys: ["usa", "us", "america", "americas", "canada", "nyc"], test: (c) => c.region === "Americas" },
  { label: "Online", keys: ["online", "remote", "virtual"], test: (c) => c.format !== "In person" },
];

const STOP = new Set(["show", "me", "find", "talks", "talk", "cfp", "cfps", "conference", "conferences", "events", "event", "in", "on", "for", "with", "and", "or", "the", "a", "an", "that", "which", "are", "is", "open", "any", "some", "i", "can", "apply", "to", "about", "near", "closing", "close", "closes", "this", "next", "within", "days", "day", "weeks", "week", "month", "speaking", "speak", "speakers", "speaker", "help", "support", "tech", "good", "best", "great", "where", "please", "list", "all", "new", "upcoming", "soon", "only", "from", "at", "of", "my"]);

const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (w: string, text: string) => new RegExp(`(^|[^a-z0-9])${esc(w)}([^a-z0-9]|$)`).test(text);

export interface Parsed {
  chips: string[];
  test: (c: Cfp) => boolean;
}

export function parseQuery(raw: string): Parsed {
  let q = ` ${raw.toLowerCase().replace(/[,?!]/g, " ")} `;
  const chips: string[] = [];
  const tests: ((c: Cfp) => boolean)[] = [];
  const take = (k: string) => { if (has(k, q)) { q = q.replace(new RegExp(`(^|[^a-z0-9])${esc(k)}(?=[^a-z0-9]|$)`, "g"), " "); return true; } return false; };

  // Deadline: "this week", "next 2 weeks", "this month", "in 10 days"
  let within: number | null = null;
  const n = q.match(/(?:next|within|in)\s+(\d+)\s+(day|week|month)s?/);
  if (n) { within = +n[1] * (n[2] === "day" ? 1 : n[2] === "week" ? 7 : 31); q = q.replace(n[0], " "); }
  else if (/this week|closing soon|urgent/.test(q)) within = 7;
  else if (/next week|two weeks/.test(q)) within = 14;
  else if (/this month|next month/.test(q)) within = /next month/.test(q) ? 62 : 31;
  if (within !== null) {
    const w = within;
    chips.push(`closes within ${w} days`);
    tests.push((c) => { const d = daysUntil(c.cfpClose); return d !== null && d >= 0 && d <= w; });
  }

  // Support
  if (/travel|flight|funded|sponsor/.test(q)) { chips.push("travel help"); tests.push((c) => c.travel === "Yes" || c.travel === "Partial"); q = q.replace(/travel|flights?|funded|sponsored?/g, " "); }
  if (/hotel|accommodation|stay/.test(q)) { chips.push("hotel covered"); tests.push((c) => c.stay === "Yes"); q = q.replace(/hotel|accommodation|stay/g, " "); }
  if (/first[- ]?time|beginner|newbie|new speaker|first talk/.test(q)) {
    chips.push("good first stage");
    tests.push((c) => c.format !== "In person" || /community|meetup|kcd|devfest|gdg|days|bootcamp|student/i.test(c.name));
    q = q.replace(/first[- ]?time(rs?)?|beginners?|newbies?|new speakers?|first talks?/g, " ");
  }

  // Places
  const longFirst = (k: string[]) => [...k].sort((a, b) => b.length - a.length);
  for (const p of PLACES) if (longFirst(p.keys).some(take)) { chips.push(p.label); tests.push(p.test); }

  // Topics: each named topic must match; inside a topic any of its words will do.
  for (const t of TOPICS) {
    if (longFirst(t.keys).some(take)) {
      chips.push(t.label);
      tests.push((c) => { const text = textOf(c); return t.match.some((w) => has(w, text)); });
    }
  }

  // Anything left is matched as plain words (a city, an organiser, "kcd pune").
  const rest = q.split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w));
  if (rest.length) {
    chips.push(`"${rest.join(" ")}"`);
    tests.push((c) => { const text = textOf(c); return rest.every((w) => text.includes(w)); });
  }
  return { chips, test: (c) => tests.every((t) => t(c)) };
}

function textOf(c: Cfp): string {
  return `${c.name} ${c.city} ${c.country} ${c.theme} ${c.source} ${(c.fit || []).join(" ").replace(/_/g, " ")}`.toLowerCase();
}

export const EXAMPLES = [
  "ML in India",
  "AI talks online closing this month",
  "Kubernetes in Europe",
  "first time speakers, next 2 weeks",
  "security with travel help",
  "women in tech",
];
