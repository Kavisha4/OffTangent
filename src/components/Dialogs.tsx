import { useState } from "react";
import { useDialog } from "../lib/useDialog";
import { webLink } from "../lib/url";
import { categorize, regionOf } from "../data/agent";
import { uid } from "../data/sample";
import type { Category, Cfp, Format, Stay, Travel, Workspace } from "../types";
import { CATEGORIES, EMPTY_NOTES, STAY, TRAVEL } from "../types";
import { Btn } from "./ui";

function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer: React.ReactNode }) {
  const box = useDialog<HTMLDivElement>(onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-navy/25 p-4 pt-[8vh]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div ref={box} tabIndex={-1} className="outline-none relative w-full max-w-[560px] rounded-sm border border-line bg-white shadow-[0_24px_48px_-24px_rgba(14,27,45,0.35)]">
        <header className="flex items-center border-b border-line px-5 py-3">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <Btn tone="ghost" size="sm" className="ml-auto" onClick={onClose} aria-label="Close">Esc ✕</Btn>
        </header>
        <div className="px-5 py-4">{children}</div>
        <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>
      </div>
    </div>
  );
}

const input = "h-9 w-full rounded-sm border border-line bg-white px-2.5 text-[13.5px] outline-none focus:border-navy/50";

function L({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={wide ? "col-span-2 block" : "block"}>
      <span className="mb-1 block text-[12px] font-medium text-slate">{label}</span>
      {children}
    </label>
  );
}

export function AddCfpDialog({ onClose, onAdd }: { onClose: () => void; onAdd: (c: Cfp) => void }) {
  const [f, setF] = useState({
    name: "", cfpUrl: "", cfpClose: "", eventStart: "", eventEnd: "", city: "", country: "",
    format: "In person" as Format, category: "" as Category | "", travel: "TBD" as Travel, stay: "TBD" as Stay, theme: "",
  });
  const [badLink, setBadLink] = useState(false);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    const cfpUrl = webLink(f.cfpUrl);
    if (f.cfpUrl.trim() && !cfpUrl) {
      setBadLink(true);
      document.getElementById("cfp-url")?.focus();
      return;
    }
    onAdd({
      id: uid("cfp"), name: f.name.trim(), cfpUrl, source: "Added by hand",
      cfpClose: f.cfpClose, eventStart: f.eventStart, eventEnd: f.eventEnd || f.eventStart,
      city: f.format === "Online" ? "Online" : f.city.trim(), country: f.country.trim(), format: f.format,
      region: regionOf(f.country, f.format), category: f.category || categorize(`${f.name} ${f.theme}`),
      travel: f.travel, stay: f.stay, honorarium: "", stage: "Discovered", tags: [],
      theme: f.theme.trim(), requirements: "", tasks: [], notes: { ...EMPTY_NOTES }, updatedAt: Date.now(),
    });
  };
  return (
    <Modal
      title="Add a CFP"
      onClose={onClose}
      footer={<><Btn onClick={onClose}>Cancel</Btn><Btn tone="primary" type="submit" form="add-cfp" disabled={!f.name.trim()}>Add to pipeline</Btn></>}
    >
      <form id="add-cfp" onSubmit={submit} className="grid grid-cols-2 gap-3">
        <L label="Event name" wide><input id="cfp-name" autoFocus className={input} value={f.name} onChange={(e) => set({ name: e.target.value })} /></L>
        <L label="CFP link" wide><input id="cfp-url" className={input} value={f.cfpUrl} onChange={(e) => { set({ cfpUrl: e.target.value }); setBadLink(false); }} aria-invalid={badLink} aria-describedby={badLink ? "cfp-url-error" : undefined} inputMode="url" placeholder="https://sessionize.com/…" />
          {badLink && <span id="cfp-url-error" role="alert" className="mt-1 block text-[12px] text-ver-ink">That doesn't look like a web link. Paste the full address, or leave it empty.</span>}</L>
        <L label="CFP closes"><input id="cfp-close" type="date" className={input} value={f.cfpClose} onChange={(e) => set({ cfpClose: e.target.value })} /></L>
        <L label="Category">
          <select id="cfp-cat" className={input} value={f.category} onChange={(e) => set({ category: e.target.value as Category })}>
            <option value="">Guess from name</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </L>
        <L label="Event starts"><input id="cfp-start" type="date" className={input} value={f.eventStart} onChange={(e) => set({ eventStart: e.target.value })} /></L>
        <L label="Event ends"><input id="cfp-end" type="date" className={input} value={f.eventEnd} min={f.eventStart} onChange={(e) => set({ eventEnd: e.target.value })} /></L>
        <L label="Format">
          <select id="cfp-format" className={input} value={f.format} onChange={(e) => set({ format: e.target.value as Format })}>
            {["In person", "Hybrid", "Online"].map((x) => <option key={x}>{x}</option>)}
          </select>
        </L>
        <L label="City"><input id="cfp-city" className={input} value={f.city} onChange={(e) => set({ city: e.target.value })} disabled={f.format === "Online"} /></L>
        <L label="Country"><input id="cfp-country" className={input} value={f.country} onChange={(e) => set({ country: e.target.value })} /></L>
        <div />
        <L label="Travel covered?">
          <select id="cfp-travel" className={input} value={f.travel} onChange={(e) => set({ travel: e.target.value as Travel })}>{TRAVEL.map((x) => <option key={x}>{x}</option>)}</select>
        </L>
        <L label="Accommodation covered?">
          <select id="cfp-stay" className={input} value={f.stay} onChange={(e) => set({ stay: e.target.value as Stay })}>{STAY.map((x) => <option key={x}>{x}</option>)}</select>
        </L>
        <L label="Theme or tracks" wide><input id="cfp-theme" className={input} value={f.theme} onChange={(e) => set({ theme: e.target.value })} /></L>
      </form>
    </Modal>
  );
}

export function BackupDialog({ data, onClose, onRestore }: { data: Workspace; onClose: () => void; onRestore: (w: Workspace) => void }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const json = JSON.stringify({ kind: "offtangent-desk", exported: new Date().toISOString(), ...data }, null, 2);
  const copy = async () => {
    try { await navigator.clipboard.writeText(json); setMsg("Copied. Paste it into a note or file to keep it."); }
    catch { setMsg("Your browser blocked copying. Select the text below and copy it."); }
  };
  const restore = () => {
    try {
      const w = JSON.parse(text);
      if (!Array.isArray(w.cfps)) throw new Error();
      onRestore({ cfps: w.cfps, feed: Array.isArray(w.feed) ? w.feed : [], lastSync: w.lastSync });
    } catch {
      setMsg("That doesn't look like a desk backup.");
    }
  };
  return (
    <Modal title="Backup and restore My Desk" onClose={onClose} footer={<><Btn onClick={onClose}>Close</Btn><Btn tone="primary" onClick={restore} disabled={!text.trim()}>Restore from pasted backup</Btn></>}>
      <p className="text-[13px] text-slate">
        Your desk saves to your account. Copy a backup to keep a separate snapshot or restore one below.
        Restoring replaces the current desk (Undo brings it back).
      </p>
      <div className="mt-3 flex items-center gap-2">
        <Btn onClick={copy}>Copy backup ({data.cfps.length} CFPs)</Btn>
        {msg && <span className="text-[12px] text-slate">{msg}</span>}
      </div>
      <textarea
        id="restore-text"
        aria-label="Backup to restore"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={7}
        placeholder="Paste a backup here to restore it"
        className="num mt-3 w-full rounded-sm border border-line p-2 text-[11.5px] outline-none focus:border-navy/50"
      />
    </Modal>
  );
}
