import { useEffect, useRef } from "react";

/** Keyboard behaviour every dialog needs: focus moves in, Tab stays in, Escape closes, focus returns. */
export function useDialog<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  const opener = useRef(document.activeElement as HTMLElement | null); // read before autoFocus moves it
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const box = ref.current;
    const before = opener.current;
    const items = () => [...(box?.querySelectorAll<HTMLElement>(
      "a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)") ?? [])]
      .filter((el) => el.offsetParent !== null);
    if (box && !box.contains(document.activeElement)) box.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab" || !box) return;
      const all = items();
      if (!all.length) return;
      const at = document.activeElement;
      if (e.shiftKey && (at === all[0] || at === box)) { e.preventDefault(); all[all.length - 1].focus(); }
      else if (!e.shiftKey && (at === all[all.length - 1] || !box.contains(at))) { e.preventDefault(); all[0].focus(); }
    };
    addEventListener("keydown", onKey);
    return () => { removeEventListener("keydown", onKey); before?.focus?.(); };
  }, []);
  return ref;
}
