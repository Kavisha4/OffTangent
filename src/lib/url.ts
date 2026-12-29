/** "sessionize.com/x" -> "https://sessionize.com/x". Empty when it cannot be a web link. */
export function webLink(value: string): string {
  const text = value.trim();
  if (!text) return "";
  const full = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text) ? text : `https://${text.replace(/^\/+/, "")}`;
  try {
    const url = new URL(full);
    const ok = ["https:", "http:"].includes(url.protocol) && url.hostname.includes(".") && !url.username && !url.password && full.length <= 8192;
    return ok ? full : "";
  } catch {
    return "";
  }
}
