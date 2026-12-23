import { useCallback, useEffect, useRef, useState } from "react";
import type { Cfp, Mode, Theme, View, Workspace } from "../types";


const DESK_VIEWS: View[] = ["overview", "apply", "table", "calendar", "tasks", "explore", "agent"];
const COMMUNITY_VIEWS: View[] = ["picks", "foryou", "explore", "board", "agent"];
export const viewsFor = (m: Mode) => (m === "desk" ? DESK_VIEWS : COMMUNITY_VIEWS);

export interface AppState {
  /** 2 = community mode uses real CFPs (1 had fictional demo events). */
  v?: number;
  mode: Mode;
  view: View;
  /** Last page per mode, so switching modes returns where you were. */
  views: Record<Mode, View>;
  theme: Theme;
  desk: Workspace;
  community: Workspace;
}

export function fresh(): AppState {
  return {
    mode: location.hash === "#community" ? "community" : "desk",
    v: 2,
    view: location.hash === "#community" ? "picks" : "overview",
    views: { desk: "overview", community: "picks" },
    theme: "light",
    desk: { cfps: [], feed: [] },
    community: { cfps: [], feed: [] },
  };
}

export function resetCommunity(): Workspace {
  return { cfps: [], feed: [] };
}

export function useAppState(initial: AppState, persist: (state:AppState)=>void) {
  const [state, setState] = useState<AppState>(initial);
  const past = useRef<AppState[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (state !== initial) persist(state);
  }, [state, initial, persist]);

  useEffect(() => {
    const onHash = () => {
      const h = location.hash;
      if (h === "#community" || h === "#desk") {
        const mode: Mode = h === "#community" ? "community" : "desk";
        setState((s) => ({ ...s, mode, view: s.views[mode] }));
      }
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  /** Change UI-only fields; not undoable. */
  const setUi = useCallback((patch: Partial<Pick<AppState, "mode" | "view" | "theme">>) => {
    setState((s) => {
      const mode = patch.mode ?? s.mode;
      const view = patch.view ?? (patch.mode ? s.views[mode] : s.view);
      return { ...s, ...patch, mode, view, views: { ...s.views, [mode]: view } };
    });
    if (patch.mode) {
      past.current = [];
      setCanUndo(false);
      try {
        window.history.replaceState(null, "", patch.mode === "community" ? "#community" : "#desk");
      } catch {
        /* sandboxed frame */
      }
    }
  }, []);

  /** Change the workspace of the current mode; undoable. */
  const update = useCallback((fn: (ws: Workspace) => Workspace, undoable = true, target?: Mode) => {
    setState((s) => {
      if (undoable) {
        past.current = [...past.current.slice(-30), s];
        setCanUndo(true);
      }
      const which = target ?? s.mode;
      const next = fn(which === "desk" ? s.desk : s.community);
      return which === "desk" ? { ...s, desk: next } : { ...s, community: next };
    });
  }, []);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (prev) setState((s) => ({ ...prev, mode: s.mode, view: s.view, views: s.views, theme: s.theme }));
    setCanUndo(past.current.length > 0);
  }, []);

  const patchCfp = useCallback((id: string, patch: Partial<Cfp>, undoable = true) => {
    update((ws) => ({
      ...ws,
      cfps: ws.cfps.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)),
    }), undoable);
  }, [update]);

  return { state, setUi, update, undo, canUndo, patchCfp };
}

export type Store = ReturnType<typeof useAppState>;
