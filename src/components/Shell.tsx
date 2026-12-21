import type { ReactNode } from "react";
import { today, short } from "../lib/dates";
import type { Category, Mode, View } from "../types";
import { CATEGORIES } from "../types";
import { Btn, cx } from "./ui";

import logo from "../assets/off-tangent-logo.png";

export type NavItem = { id: View; label: string; count?: number; hot?: boolean };

export function Sidebar({ mode, onMode, items, view, onView, category, onCategory, catCounts, open, onClose, footer }: {
  mode: Mode; onMode: (m: Mode) => void; items: NavItem[]; view: View; onView: (v: View) => void;
  category: Category | "all"; onCategory: (c: Category | "all") => void; catCounts: Record<string, number>;
  open: boolean; onClose: () => void; footer: ReactNode;
}) {
  const go = (fn: () => void) => () => { fn(); onClose(); };
  return (
    <>
      {open && <button className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={onClose} aria-label="Close menu" />}
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-40 flex w-[236px] flex-col bg-side text-side-ink transition-transform lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="px-3 pt-3">
          <div className="rounded-sm bg-[#f5f4ef] px-3 pt-3 pb-2">
            <img src={logo} alt="Off Tangent" className="mx-auto block h-auto w-full max-w-[180px]" />
            <p className="mt-1.5 text-center text-[10.5px] font-semibold tracking-[0.06em] text-[#0e1b2d]">
              FOR THOSE WHO <span className="text-[#e05e37]">DEVIATE FROM</span> THE DEFAULT.
            </p>
          </div>
        </div>

        <div className="px-3 pt-3">
          <div role="tablist" aria-label="Mode" className="grid grid-cols-2 rounded-sm bg-black/10 p-0.5 text-[12.5px] font-medium">
            {([["desk", "My Desk"], ["community", "Community"]] as const).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={mode === id}
                onClick={go(() => onMode(id))}
                className={cx("h-7 rounded-xs cursor-pointer", mode === id ? "bg-side-active text-[#ffffff]" : "hover:bg-black/5")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <nav className="flex-1 overflow-auto scroll-thin pb-3">
          <Group label={mode === "desk" ? "Desk" : "Community"}>
            {items.map((it) => (
              <Row key={it.id} active={view === it.id} onClick={go(() => onView(it.id))} count={it.count} hot={it.hot}>{it.label}</Row>
            ))}
          </Group>
          <Group label="Categories">
            {[{ id: "all" as const, label: "All CFPs" }, ...CATEGORIES].map((c) => (
              <Row key={c.id} active={category === c.id && view !== "overview" && view !== "agent"} onClick={go(() => onCategory(c.id))} count={catCounts[c.id]}>
                {c.label}
              </Row>
            ))}
          </Group>
        </nav>

        <div className="border-t border-black/10 px-3 py-3">{footer}</div>
      </aside>
    </>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="pt-4">
      <p className="px-4 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] opacity-60">{label}</p>
      <ul>{children}</ul>
    </div>
  );
}

function Row({ active, onClick, children, count, hot }: { active: boolean; onClick: () => void; children: ReactNode; count?: number; hot?: boolean }) {
  return (
    <li>
      <button
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        className={cx(
          "flex h-9 w-full items-center gap-2 px-4 text-left text-[13.5px] cursor-pointer",
          active ? "bg-side-active text-[#ffffff] font-medium" : "hover:bg-black/[0.07]",
        )}
      >
        <span className="flex-1 truncate">{children}</span>
        {count !== undefined && count > 0 && (
          <span className={cx("num rounded-xs px-1.5 text-[11px] leading-[18px]", hot ? "bg-side-active text-[#ffffff]" : active ? "text-[#ffffffb3]" : "opacity-70")}>
            {count}
          </span>
        )}
      </button>
    </li>
  );
}

export function Topbar({ query, onQuery, onMenu, onSync, syncing, onAdd }: {
  query: string; onQuery: (q: string) => void; onMenu: () => void; onSync: () => void; syncing: boolean; onAdd: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-paper/95 px-4 backdrop-blur-[2px] lg:px-6">
      <Btn tone="ghost" size="sm" className="lg:hidden" onClick={onMenu} aria-label="Open menu">☰</Btn>
      <input
        type="search"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        placeholder="Search events, cities, topics"
        aria-label="Search"
        className="h-9 w-full max-w-[340px] rounded-sm border border-line bg-white px-3 text-[13px] outline-none placeholder:text-mute focus:border-ver"
      />
      <div className="ml-auto flex items-center gap-2">
        <span className="num hidden text-[12px] text-slate md:inline">Today: {short(today())}</span>
        <Btn size="sm" onClick={onSync} disabled={syncing} title="Ask the agent for new CFPs">
          <span className={cx("size-[7px] rounded-full", syncing ? "bg-ver animate-pulse" : "bg-ok")} />
          <span className="hidden sm:inline">{syncing ? "Syncing…" : "Sync"}</span>
        </Btn>
        <Btn size="sm" tone="accent" onClick={onAdd} aria-label="Add CFP">+<span className="hidden sm:inline"> Add CFP</span></Btn>
      </div>
    </header>
  );
}

export function PageHead({ title, sub, right }: { title: string; sub: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3 border-b border-line pb-4">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
        <p className="text-[13px] text-slate">{sub}</p>
      </div>
      <div className="ml-auto">{right}</div>
    </div>
  );
}
