import { BOOKING, creditsFor } from "./config";
import type { Group, Range, Settings } from "./settings";
import { addDays, nowIn, toInstant, weekday } from "./time";
// The rules, with no database or browser in them, so the server and the practice mode can never disagree.
export type Half = { at: number; open: boolean };
export type Day = { date: string; halves: Half[] }; // no halves means nothing is offered to this visitor that day
export type Booked = { date: string; start: number; minutes: number };
export type Request = { program: string; date: string; start: number; minutes: number; key: string };
export type Refusal = { ok: false; code: string; message: string };
export type Feed = { hours: "sample" | "device" | "dre"; private: boolean; badLink: boolean; paused: boolean; hoursSet: boolean; usesCredits: boolean; approve: boolean; lateUses: boolean; timeZone: string; place: string; leadHours: number; cancelHours: number; first: string; last: string; days: Day[] };
const S = BOOKING.step;
/** Which private group a link belongs to. null is the public. */
export const groupFor = (s: Settings, key?: string | null): Group | null => (key && s.groups.find((g) => g.key === key)) || null;
const halvesOf = (r: Range[]) => r.flatMap(([a, b]) => Array.from({ length: (b - a) / S }, (_, i) => a + i * S));
const offered = (s: Settings, who: string, week: Range[][], date: string) => s.off.some((o) => date >= o.from && date <= o.to) ? [] : halvesOf([...week[weekday(date)], ...s.extra.filter((e) => e.date === date && e.who === who).map((e): Range => [e.start, e.end])]);
/** Half hours this visitor may know about. Private hours are simply missing for everyone else, never shown as taken. */
export function visible(s: Settings, g: Group | null, date: string): number[] {
  const priv = new Set(s.groups.flatMap((x) => offered(s, x.id, x.week, date))), pub = offered(s, "open", s.open, date).filter((t) => !priv.has(t));
  return [...new Set(g ? [...offered(s, g.id, g.week, date), ...(g.alsoOpen ? pub : [])] : pub)].sort((a, b) => a - b);
}
/** Every half hour Dre offers anyone that day. For his eyes only. */
export const allHours = (s: Settings, date: string) => new Set([...offered(s, "open", s.open, date), ...s.groups.flatMap((g) => offered(s, g.id, g.week, date))]);
const rnd = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** Sample calendar only: pretend some times are gone so testers see every state. */
const pretendTaken = (d: string, t: number) => { const busy = 0.18 + rnd(d + "b") * 0.55; return rnd(d + "f") < 0.09 || rnd(`${d}h${Math.floor(t / 60)}`) < busy * 0.72 || rnd(`${d}m${t}`) < busy * 0.3; };
export const frame = (s: Settings, now = Date.now()) => { const first = nowIn(s.timeZone, now).date; return { first, last: addDays(first, s.daysAhead), cutoff: now + s.leadHours * 3600000 }; };
export function days(s: Settings, g: Group | null, booked: Booked[], from: string, to: string, now = Date.now()): Day[] {
  const w = frame(s, now), a = from < w.first ? w.first : from, b = to > w.last ? w.last : to, out: Day[] = [];
  for (let d = a; d <= b; d = addDays(d, 1)) { const mine = booked.filter((x) => x.date === d); out.push({ date: d, halves: visible(s, g, d).map((at) => ({ at, open: !s.paused && !(s.sample && pretendTaken(d, at)) && !mine.some((x) => at >= x.start && at < x.start + x.minutes) && toInstant(d, at, s.timeZone).getTime() >= w.cutoff })) }); }
  return out;
}
/** Can a session of this length start here? Every half hour it needs must be open and back to back. */
export const fits = (h: Half[], start: number, minutes: number) => { for (let t = start; t < start + minutes; t += S) if (!h.some((x) => x.at === t && x.open)) return false; return true; };
export const cost = (g: Group | null, minutes: number) => g && !g.credits ? 0 : creditsFor(minutes);
export function check(s: Settings, g: Group | null, booked: Booked[], r: Request, now = Date.now()): Refusal | { ok: true; startsAt: string; endsAt: string; credits: number } {
  const no = (code: string, message: string): Refusal => ({ ok: false, code, message }), w = frame(s, now), at = toInstant(r.date, r.start, s.timeZone);
  if (!creditsFor(r.minutes)) return no("bad-length", "That session length is not offered.");
  if (s.paused) return no("paused", "Dre is not taking bookings right now.");
  if (r.date > w.last) return no("too-far", `Sessions open ${s.daysAhead} days ahead.`);
  if (at.getTime() < w.cutoff) return no("too-soon", `Sessions need ${s.leadHours} hours’ notice.`);
  const [d] = days(s, g, booked, r.date, r.date, now);
  if (!d?.halves.length) return no("closed", "Nothing is open that day.");
  if (!fits(d.halves, r.start, r.minutes)) return no("taken", "That time isn’t open any more. Pick another one.");
  return { ok: true, startsAt: at.toISOString(), endsAt: new Date(at.getTime() + r.minutes * 60000).toISOString(), credits: cost(g, r.minutes)! };
}
/** Furthest ahead Dre can put someone in himself. */
export const DRE_AHEAD = 180;
/** Most weeks in one run: as many as fit in that. */
export const MOST_WEEKS = 26;
/** Dre booking someone in. It is his calendar, so notice, pausing and posted hours do not hold him back. `outside` says when he is going past his own hours. */
export function checkDre(s: Settings, r: Omit<Request, "key" | "program">, now = Date.now()): Refusal | { ok: true; startsAt: string; endsAt: string; credits: number; outside: boolean } {
  const no = (code: string, message: string): Refusal => ({ ok: false, code, message }), credits = creditsFor(r.minutes), at = toInstant(r.date, r.start, s.timeZone), w = nowIn(s.timeZone, at.getTime());
  if (!credits) return no("bad-length", "That session length is not offered.");
  if (r.start % S || r.start + r.minutes > 1440 || w.date !== r.date || w.min !== r.start) return no("bad-time", "That start time doesn’t work on that day. Pick another one."); // the last part: an hour the clocks skip
  if (at.getTime() <= now) return no("past", "That time has already gone by.");
  if (r.date > addDays(nowIn(s.timeZone, now).date, DRE_AHEAD)) return no("too-far", `You can book up to ${DRE_AHEAD} days ahead.`);
  const h = allHours(s, r.date); let outside = false; for (let t = r.start; t < r.start + r.minutes; t += S) if (!h.has(t)) outside = true;
  return { ok: true, startsAt: at.toISOString(), endsAt: new Date(at.getTime() + r.minutes * 60000).toISOString(), credits, outside };
}
/** Dre's rule: sessions are cancelled at least this long before they start, or not at all. */
export const canCancel = (startsAt: string, cancelHours: number, now = Date.now()) => Date.parse(startsAt) - now >= cancelHours * 3600000;
/** Everything the booking page is told. Group names, other links and other people's hours never leave here. */
export function feed(s: Settings, key: string | null, booked: Booked[], from: string, to: string, hours: Feed["hours"], now = Date.now()): Feed {
  const g = groupFor(s, key), w = frame(s, now), week = (x: Range[][]) => x.some((d) => d.length), some = (g: Group | null) => g ? week(g.week) || s.extra.some((e) => e.who === g.id && e.date >= w.first) : week(s.open) || s.extra.some((e) => e.who === "open" && e.date >= w.first);
  return { hours, private: !!g, badLink: !!key && !g, paused: s.paused, hoursSet: some(g) || (!!g?.alsoOpen && some(null)), usesCredits: !g || g.credits, approve: s.approve, lateUses: s.lateUses, timeZone: s.timeZone, place: s.place, leadHours: s.leadHours, cancelHours: s.cancelHours, first: w.first, last: w.last, days: days(s, g, booked, from, to, now) };
}
export const practiceRef = (r: Request) => `PRACTICE-${Math.floor(rnd(`${r.key}|${r.date}|${r.start}|${r.minutes}`) * 36 ** 5).toString(36).toUpperCase().padStart(5, "0")}`;
