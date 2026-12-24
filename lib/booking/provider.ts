import { BOOKING, creditsFor } from "./config";
import { sandbox } from "./sandbox";
import { addDays, nowIn, toInstant } from "./time";
export type Half = { at: number; open: boolean };
export type Day = { date: string; halves: Half[] }; // no halves means Dre is not coaching that day
export type Request = { program: string; date: string; start: number; minutes: number; key: string };
export type Result =
  | { ok: true; status: "confirmed" | "pending"; ref: string; mode: "sandbox" | "live"; startsAt: string; endsAt: string; credits: number }
  | { ok: false; code: "taken" | "closed" | "too-soon" | "too-far" | "bad-length"; message: string };
/** Any real booking system plugs in here. Swap the object, keep the site.
 *  `reserve` must be the authority: it checks the time again itself and must give the same answer for a repeated key. */
export interface BookingProvider { mode: "sandbox" | "live"; days(from: string, to: string): Promise<Day[]>; reserve(r: Request): Promise<{ ref: string; status: "confirmed" | "pending" } | null> }
const PROVIDERS: Record<string, BookingProvider> = { sandbox };
export const provider = (): BookingProvider => PROVIDERS[process.env.BOOKING_PROVIDER || BOOKING.provider] ?? sandbox;
/** Can a session of this length start here? Every half hour it needs must be open and back to back. */
export function fits(halves: Half[], start: number, minutes: number) { for (let t = start; t < start + minutes; t += BOOKING.step) if (!halves.some((h) => h.at === t && h.open)) return false; return true; }
export const starts = (halves: Half[], minutes: number) => halves.filter((h) => fits(halves, h.at, minutes)).map((h) => h.at);
export function window(now = Date.now()) { return { first: nowIn(BOOKING.timeZone, now).date, last: addDays(nowIn(BOOKING.timeZone, now).date, BOOKING.daysAhead), cutoff: now + BOOKING.leadHours * 3600000 }; }
export async function availability(from: string, to: string, now = Date.now()): Promise<Day[]> {
  const w = window(now), a = from < w.first ? w.first : from, b = to > w.last ? w.last : to; if (a > b) return [];
  return (await provider().days(a, b)).map((d) => ({ ...d, halves: d.halves.map((h) => ({ ...h, open: h.open && toInstant(d.date, h.at, BOOKING.timeZone).getTime() >= w.cutoff })) }));
}
export async function reserve(r: Request, now = Date.now()): Promise<Result> {
  const credits = creditsFor(r.minutes), w = window(now), at = toInstant(r.date, r.start, BOOKING.timeZone);
  if (!credits) return { ok: false, code: "bad-length", message: "That session length is not offered." };
  if (r.date > w.last) return { ok: false, code: "too-far", message: `Sessions open ${BOOKING.daysAhead} days ahead.` };
  if (at.getTime() < w.cutoff) return { ok: false, code: "too-soon", message: `Sessions need ${BOOKING.leadHours} hours' notice.` };
  const [day] = await availability(r.date, r.date, now);
  if (!day?.halves.length) return { ok: false, code: "closed", message: "Dre is not coaching that day." };
  const got = fits(day.halves, r.start, r.minutes) ? await provider().reserve(r) : null;
  if (!got) return { ok: false, code: "taken", message: "That time just went. Pick another one." };
  return { ok: true, ...got, mode: provider().mode, startsAt: at.toISOString(), endsAt: new Date(at.getTime() + r.minutes * 60000).toISOString(), credits };
}
