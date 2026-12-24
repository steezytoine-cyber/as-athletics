import { type Booked, check, type Feed, feed, groupFor, practiceRef, type Refusal, type Request } from "./engine";
import type { Session } from "./sessions";
import { Settings } from "./settings";
import { addDays } from "./time";
// The browser's side. With no database connected, hours saved at /coach live on that device and the same rules run right here.
const KEY = "as-practice-coach-1", HEAD = "x-private-link";
export type Result = Refusal | { ok: true; ref: string; startsAt: string; endsAt: string; credits: number };
export const readDevice = (): Settings | null => { try { const p = Settings.safeParse(JSON.parse(localStorage.getItem(KEY) || "null")); return p.success ? p.data : null; } catch { return null; } };
export const saveDevice = (s: Settings) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export const clearDevice = () => { try { localStorage.removeItem(KEY); } catch { /* storage is off */ } };
export const linkFromUrl = () => new URLSearchParams(location.hash.slice(1)).get("k") ?? "";
const headers = (link: string): Record<string, string> => (link ? { [HEAD]: link } : {});
export async function loadFeed(link: string): Promise<Feed> {
  const from = new Date(Date.now() - 864e5).toISOString().slice(0, 10), to = addDays(from, 183), r = await fetch(`/api/booking/availability?from=${from}&to=${to}`, { headers: headers(link) }); if (!r.ok) throw new Error("feed");
  const f = await r.json() as Feed & { shared: boolean }, mine = f.shared ? null : readDevice(); return mine ? feed(mine, link, [], from, to, "device") : f;
}
/** The real thing: the server works out who you are from your sign-in. Throws only when no clear answer came back. */
export async function reserveReal(link: string, req: Request): Promise<Refusal | { ok: true; session: Session; balance: number }> {
  const r = await fetch("/api/booking/sessions", { method: "POST", headers: { "Content-Type": "application/json", ...headers(link) }, body: JSON.stringify(req) }); if (r.status >= 500) throw new Error("no answer"); return r.json();
}
export async function reserve(link: string, req: Request, on: Feed["hours"], booked: Booked[]): Promise<Result> {
  const mine = on === "device" ? readDevice() : null;
  if (mine) { const g = groupFor(mine, link); if (link && !g) return { ok: false, code: "bad-link", message: "This private link isn’t active any more. Ask Dre for a new one." }; const r = check(mine, g, booked, req); return r.ok ? { ...r, ref: practiceRef(req) } : r; }
  return (await fetch("/api/booking/sessions", { method: "POST", headers: { "Content-Type": "application/json", ...headers(link) }, body: JSON.stringify(req) })).json();
}
