// When an alert may go out. No database and no sending in here.
import type { Settings } from "@/lib/booking/settings";
import { addDays, nowIn, toInstant } from "@/lib/booking/time";
export type Kind = "booked" | "asked" | "cancelled" | "spot" | "morning";
/** A change to a session this close is worth waking someone for. */
export const URGENT_HOURS = 12;
const quietAt = (min: number, from: number, to: number) => from !== to && (from < to ? min >= from && min < to : min >= from || min < to);
/** Now, unless it is quiet time. Then it waits for the end of it, except when the session is close. */
export function dueAt(s: Settings, now: number, startsAt?: string): Date {
  const { quietFrom: a, quietTo: b } = s.alerts, w = nowIn(s.timeZone, now);
  if (!quietAt(w.min, a, b) || (startsAt && Date.parse(startsAt) - now <= URGENT_HOURS * 36e5)) return new Date(now);
  return toInstant(w.min < b ? w.date : addDays(w.date, 1), b, s.timeZone);
}
/** The morning list goes out once a day, from the time Dre picked until noon. Later than that it is no use. */
export const morningDue = (s: Settings, now: number) => { const w = nowIn(s.timeZone, now); return s.alerts.on && s.alerts.morning && w.min >= s.alerts.morningAt && w.min < 720 ? w.date : null; };
