// The agent's data file: every open CFP from public lists, scored for Kavisha.
// Written by `speak discover` (src/career_os/agents/speaking/discovery.py) and refreshed daily.
// Served beside the page as ./data/open-cfps.json, so it loads on the hosted link too.

import type { Cfp } from "../types";
import { cfpKey, opportunityToCfp, type AgentOpportunity, type AgentSnapshot } from "./agent";

export const FEED_URL = "./data/open-cfps.json";

export interface FeedOpportunity extends AgentOpportunity {
  fit?: string[];
  speaker_support?: string;
  verified_note?: string;
  verified_on?: string;
}

export interface Feed extends AgentSnapshot {
  min_score: number;
  opportunities: FeedOpportunity[];
}

const CACHE = "offtangent.feed.v1";

export function cachedFeed(): Feed | null {
  try {
    return JSON.parse(localStorage.getItem(CACHE) || "null");
  } catch {
    return null;
  }
}

export async function loadFeed(): Promise<Feed> {
  const res = await fetch(`${FEED_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const feed = (await res.json()) as Feed;
  if (!Array.isArray(feed.opportunities)) throw new Error("Not a CFP feed");
  try {
    localStorage.setItem(CACHE, JSON.stringify(feed));
  } catch {
    /* quota: fine, we just refetch */
  }
  return feed;
}

export function feedToCfp(o: FeedOpportunity): Cfp {
  const c = opportunityToCfp(o);
  const key = o.key || cfpKey(o.cfp_url);
  const notes = [o.verified_note && `Checked on the CFP page${o.verified_on ? ` (${o.verified_on})` : ""}: ${o.verified_note}`,
    o.speaker_support && !/not stated|not found/i.test(o.speaker_support) && `Speaker support: ${o.speaker_support}`,
    o.notes && `Why it fits: ${o.notes}`].filter(Boolean).join("\n");
  return {
    ...c,
    id: `cfp_${key.replace(/[^a-z0-9]+/gi, "_").slice(0, 80)}`,
    key,
    fit: o.fit || [],
    agentScore: o.score ?? undefined,
    agentNote: notes,
    notes: { ...c.notes, freeform: "" },
    honorarium: "",
  };
}

/** Fields the agent owns. Your stage, notes, tasks and anything you edited stay yours. */
export function refreshFromFeed(mine: Cfp, fresh: Cfp): Cfp {
  return {
    ...mine,
    cfpClose: fresh.cfpClose || mine.cfpClose,
    eventStart: fresh.eventStart || mine.eventStart,
    eventEnd: fresh.eventEnd || mine.eventEnd,
    theme: mine.theme || fresh.theme,
    travel: mine.travel === "TBD" ? fresh.travel : mine.travel,
    stay: mine.stay === "TBD" ? fresh.stay : mine.stay,
    agentScore: fresh.agentScore,
    agentNote: fresh.agentNote,
    fit: fresh.fit,
    source: fresh.source,
  };
}
