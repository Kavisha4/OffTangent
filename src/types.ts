// Shared shapes for the dashboard. The agent adapter (src/data/agent.ts) maps the
// speaking agent's Notion records onto these, so swapping the data source never
// touches the views.

export type Mode = "desk" | "community";
export type View = "overview" | "table" | "calendar" | "tasks" | "agent" | "board" | "explore" | "foryou" | "apply" | "picks";
export type Theme = "dark" | "light";

export type Category = "ai" | "cloud" | "devrel" | "wit" | "hack";
export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "ai", label: "AI & ML" },
  { id: "cloud", label: "Cloud & Backend" },
  { id: "devrel", label: "DevRel & Speaking" },
  { id: "wit", label: "Women in Tech" },
  { id: "hack", label: "Hackathons" },
];

export type Travel = "Yes" | "Partial" | "No" | "TBD";
export const TRAVEL: Travel[] = ["Yes", "Partial", "No", "TBD"];
export type Stay = "Yes" | "No" | "TBD";
export const STAY: Stay[] = ["Yes", "No", "TBD"];

export type Stage = "Discovered" | "Shortlisted" | "Drafting" | "Submitted" | "Accepted" | "Rejected";
export const STAGES: Stage[] = ["Discovered", "Shortlisted", "Drafting", "Submitted", "Accepted", "Rejected"];

export type Format = "In person" | "Online" | "Hybrid";
export type Region = "India" | "APAC" | "Europe" | "Americas" | "Africa" | "Middle East" | "Online";

export type Tag = "First-Time Friendly" | "Mentor Support" | "Travel Funded";

export interface Task {
  id: string;
  text: string;
  done: boolean;
}

export interface Notes {
  title: string;
  audience: string;
  abstract: string;
  freeform: string;
}

export interface Cfp {
  id: string;
  name: string;
  city: string;
  country: string;
  region: Region;
  format: Format;
  category: Category;
  cfpUrl: string;
  source: string;
  /** YYYY-MM-DD, local dates. Empty string means the agent could not find it. */
  cfpClose: string;
  eventStart: string;
  eventEnd: string;
  travel: Travel;
  stay: Stay;
  honorarium: string;
  stage: Stage;
  tags: Tag[];
  /** Topic prompt from the CFP page, used by the abstract starter. */
  theme: string;
  requirements: string;
  tasks: Task[];
  notes: Notes;
  /** Notion page id when the row came from the speaking agent. */
  agentPageId?: string;
  agentScore?: number;
  /** Topic families the agent matched (ai_agents, sre_platform, ...). */
  fit?: string[];
  /** Why the agent picked it, and what it read on the CFP page. */
  agentNote?: string;
  /** Normalised CFP URL; the same key the Python agent uses. */
  key?: string;
  sample?: boolean;
  /** Your application in progress: which talk, the copy you'll paste, what you've checked. */
  apply?: Application;
  /** Recommended to Off Tangent, with a line on why. */
  pick?: { note: string; at: number };
  updatedAt: number;
}

export type FeedStatus = "FETCHING" | "PARSED" | "DUPLICATE" | "ERROR" | "SKIPPED";

export interface FeedItem {
  id: string;
  ts: number;
  source: string;
  url: string;
  title: string;
  status: FeedStatus;
  confidence?: number;
  detail?: string;
  draft?: Cfp;
  handled?: "added" | "dismissed";
}

export interface MemberProfile {
  name: string;
  linkedin: string;
  headline: string;
  interests: string[];
  level: "first" | "some" | "experienced";
  where: "india" | "apac" | "online" | "anywhere";
}

export interface Workspace {
  cfps: Cfp[];
  feed: FeedItem[];
  lastSync?: number;
  profile?: MemberProfile;
  /** CFP keys you removed from the desk, so the agent doesn't add them back. */
  dismissed?: string[];
}

export interface Filters {
  category: Category | "all";
  travel: boolean;
  stay: boolean;
  remote: boolean;
  soon: boolean;
  firstTime: boolean;
  apac: boolean;
  query: string;
}

export const NO_FILTERS: Filters = {
  category: "all", travel: false, stay: false, remote: false, soon: false,
  firstTime: false, apac: false, query: "",
};

export const EMPTY_NOTES: Notes = { title: "", audience: "", abstract: "", freeform: "" };

export type BioLength = "short" | "medium" | "long";

export interface Application {
  speakerBio?: string;
  organiserNote?: string;
  talk?: string;
  short?: string;
  takeaways?: string;
  bio?: BioLength;
  checks?: string[];
  submittedOn?: string;
}
