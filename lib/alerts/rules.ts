// When an alert may go out. No database and no sending in here.
import type { Settings } from "@/lib/booking/settings";
import { addDays, nowIn, toInstant } from "@/lib/booking/time";
export type Kind = "booked" | "asked" | "cancelled" | "spot" | "morning";
/** putin: Dre booked them. yes, cant: his answer to a request. dropped: he cancelled. first, soon: reminders. low: that was the last one and nothing is left. */
export type ClientKind = "putin" | "yes" | "cant" | "dropped" | "credits" | "low" | "first" | "soon";
export type Choices = { changes: boolean; reminders: boolean; credits: boolean };
export const ALL: Choices = { changes: true, reminders: true, credits: true };
const PART: Record<ClientKind, keyof Choices> = { putin: "changes", yes: "changes", cant: "changes", dropped: "changes", credits: "credits", low: "credits", first: "reminders", soon: "reminders" };
/** Dre allows it, and the client wants it. */
export const wanted = (s: Settings, k: ClientKind, c: Choices = ALL) => s.alerts.on && s.alerts.clients[k === "first" || k === "soon" ? k : PART[k] as "changes" | "credits"] && c[PART[k]];
/** A change to a session this close is worth waking someone for. */
export const URGENT_HOURS = 12;
const quietAt = (min: number, from: number, to: number) => from !== to && (from < to ? min >= from && min < to : min >= from || min < to);
export const quietNow = (s: Settings, now: number) => quietAt(nowIn(s.timeZone, now).min, s.alerts.quietFrom, s.alerts.quietTo);
/** Now, unless it is quiet time. Then it waits for the end of it, except when the session is close. */
export function dueAt(s: Settings, now: number, startsAt?: string): Date {
  const { quietFrom: a, quietTo: b } = s.alerts, w = nowIn(s.timeZone, now);
  if (!quietAt(w.min, a, b) || (startsAt && Date.parse(startsAt) - now <= URGENT_HOURS * 36e5)) return new Date(now);
  return toInstant(w.min < b ? w.date : addDays(w.date, 1), b, s.timeZone);
}
/** The morning list goes out once a day, from the time Dre picked until noon. Later than that it is no use. */
export const morningDue = (s: Settings, now: number) => { const w = nowIn(s.timeZone, now); return s.alerts.on && s.alerts.morning && w.min >= s.alerts.morningAt && w.min < 720 ? w.date : null; };
const QUARTER = 9e5, awake = (s: Settings, t: number) => { const m = nowIn("America/Chicago", t).min; return m >= 300 && m < 1290 && !quietAt(nowIn(s.timeZone, t).min, s.alerts.quietFrom, s.alerts.quietTo); }; // the timer (vercel.json) sleeps too, by Central time
/** A reminder that would land in quiet time goes out before it starts, never after. The half hour is how late the timer can be. */
const before = (s: Settings, t: number) => { for (let i = 0, x = t; i < 97; i++, x -= QUARTER) if (awake(s, x) && awake(s, x + 2 * QUARTER - 1)) return x; return null; };
export type Remind = { kind: "first" | "soon"; at: number; until: number };
/** When to remind someone about one session, and until when it is still any use. Follows the cancel rule the session was booked under. */
export function remindersFor(s: Settings, b: { startsAt: string; cancelHours: number; lateUses: boolean; credits: number }): Remind[] {
  const c = s.alerts.clients, start = Date.parse(b.startsAt), end = start - b.cancelHours * 36e5, out: Remind[] = []; if (!s.alerts.on) return out;
  const first = c.first && b.cancelHours > 0 && b.lateUses && b.credits > 0 ? before(s, end - c.firstHours * 36e5) : null; if (first) out.push({ kind: "first", at: first, until: end - QUARTER });
  const soon = c.soon ? before(s, start - c.soonHours * 36e5) : null; if (soon && !(first && soon - first < 2 * 36e5)) out.push({ kind: "soon", at: soon, until: start - QUARTER }); // two in a row would only be noise
  return out;
}
