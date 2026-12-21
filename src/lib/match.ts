// "For you": a light, explainable match between a member's interests and open CFPs.
// No black box: every result says which words matched. LinkedIn is not read automatically
// (LinkedIn blocks that); members paste their headline or About text instead.

import type { Cfp, MemberProfile } from "../types";
import { daysUntil } from "./dates";

export const INTERESTS: { id: string; label: string; words: string[] }[] = [
  { id: "ai", label: "AI & LLMs", words: ["ai", "llm", "genai", "agent", "agentic", "machine learning", "ml", "mlops", "rag", "copilot", "model", "data science", "inference", "mcp"] },
  { id: "cloud", label: "Cloud & DevOps", words: ["cloud", "devops", "kubernetes", "k8s", "kcd", "cncf", "cloud native", "platform", "sre", "observability", "infra", "aws", "azure", "gcp", "serverless"] },
  { id: "backend", label: "Backend & systems", words: ["backend", "distributed", "java", "jvm", "spring", "golang", "go", "rust", "kafka", "database", "postgres", "api", "microservices", "architecture"] },
  { id: "frontend", label: "Web & frontend", words: ["react", "javascript", "js", "typescript", "frontend", "web", "css", "vue", "angular", "node"] },
  { id: "mobile", label: "Mobile", words: ["android", "ios", "flutter", "kotlin", "swift", "mobile"] },
  { id: "data", label: "Data", words: ["data", "analytics", "bigquery", "sql", "python", "pycon", "data saturday"] },
  { id: "security", label: "Security", words: ["security", "bsides", "owasp", "cyber", "appsec", "devsecops", "offensive"] },
  { id: "open", label: "Open source", words: ["open source", "opensource", "foss", "linux", "fosdem", "scale"] },
  { id: "community", label: "Community & careers", words: ["community", "devfest", "gdg", "career", "student", "meetup", "devcon", "user group", "days"] },
  { id: "wit", label: "Women in tech", words: ["women", "wtm", "grace hopper", "girls", "she", "diversity"] },
  { id: "product", label: "Product & design", words: ["product", "design", "ux", "leadership", "management"] },
];

const STOP = new Set(["and", "the", "for", "with", "at", "in", "of", "a", "an", "to", "on", "i", "my", "engineer", "software", "developer", "senior", "lead", "sde", "student"]);

function has(word: string, text: string): boolean {
  const w = word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${w}([^a-z0-9]|$)`).test(text);
}

export interface Match {
  cfp: Cfp;
  score: number;
  why: string[];
}

export function profileWords(p: MemberProfile): string[] {
  return p.headline.toLowerCase().split(/[^a-z0-9+#.]+/).filter((w) => w.length > 1 && !STOP.has(w));
}

/** Product names that only look like an interest ("Power Platform" is not platform engineering). */
const NOT_A_TOPIC = ["power platform", "dynamics 365", "sharepoint", "power bi", "salesforce"];

/** "Global Power Platform Bootcamp Madrid 2027" and "... Online 2027" are one series. */
function series(name: string): string {
  return name.toLowerCase().replace(/\b(20\d\d|online|edition|experience|global|virtual)\b/g, " ").split(/[^a-z0-9]+/).filter(Boolean).slice(0, 3).join(" ");
}

export function rank(cfps: Cfp[], p: MemberProfile, limit = 12): Match[] {
  const chosen = INTERESTS.filter((i) => p.interests.includes(i.id));
  const extra = profileWords(p);
  const out: Match[] = [];
  for (const c of cfps) {
    const d = daysUntil(c.cfpClose);
    if (d === null || d < 0) continue;
    let text = `${c.name} ${c.theme} ${c.city} ${c.country}`.toLowerCase();
    for (const n of NOT_A_TOPIC) if (!p.headline.toLowerCase().includes(n)) text = text.split(n).join(" ");
    let score = 0;
    const why: string[] = [];
    for (const i of chosen) {
      const hits = i.words.filter((w) => has(w, text));
      if (hits.length) { score += 30 + 5 * Math.min(hits.length - 1, 2); why.push(`${i.label} (${hits.slice(0, 2).join(", ")})`); }
    }
    const headlineHits = extra.filter((w) => has(w, text));
    if (headlineHits.length) { score += 10 * Math.min(headlineHits.length, 3); why.push(`your headline: ${headlineHits.slice(0, 3).join(", ")}`); }
    if (!score) continue;
    const region = c.region;
    if (p.where === "india" && region === "India") { score += 25; why.push("in India"); }
    else if (p.where === "apac" && (region === "India" || region === "APAC")) { score += 20; why.push("in India / APAC"); }
    else if (p.where === "online" && c.format !== "In person") { score += 25; why.push("online"); }
    else if (p.where !== "anywhere" && !(p.where === "online" && c.format !== "In person")) score -= 15;
    if (p.level === "first") {
      if (c.format !== "In person" || /community|meetup|kcd|devfest|gdg|days|bootcamp|student/i.test(c.name)) { score += 15; why.push("good first stage"); }
      if (/summit|kubecon|pycon us|devoxx|qcon/i.test(c.name)) score -= 10;
    }
    if (c.travel === "Yes" || c.travel === "Partial") { score += 8; why.push("travel help"); }
    if (d <= 3) score -= 10; // too close to write a good abstract
    out.push({ cfp: c, score, why });
  }
  out.sort((a, b) => b.score - a.score || (daysUntil(a.cfp.cfpClose) ?? 0) - (daysUntil(b.cfp.cfpClose) ?? 0));
  // Variety: at most two from one event series.
  const seen = new Map<string, number>();
  return out.filter((m) => {
    const k = series(m.cfp.name);
    seen.set(k, (seen.get(k) || 0) + 1);
    return seen.get(k)! <= 2;
  }).slice(0, limit);
}

export const EMPTY_PROFILE: MemberProfile = { name: "", linkedin: "", headline: "", interests: [], level: "first", where: "anywhere" };
