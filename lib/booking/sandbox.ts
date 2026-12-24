import type { BookingProvider, Day } from "./provider";
import { addDays, weekday } from "./time";
// PRACTICE DATA. Made-up hours so the calendar can be tested. Nothing here is Dre's real schedule and nothing is stored.
const rnd = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const HOURS: Record<number, [number, number][]> = { 0: [], 1: [[360, 660], [900, 1140]], 2: [[360, 660], [900, 1140]], 3: [[360, 660], [900, 1140]], 4: [[360, 660], [900, 1140]], 5: [[360, 720]], 6: [[480, 720]] };
function day(date: string): Day {
  const busy = 0.18 + rnd(date + "b") * 0.55, full = rnd(date + "f") < 0.09, halves: Day["halves"] = [];
  for (const [a, b] of HOURS[weekday(date)]) for (let t = a; t < b; t += 30) { const hour = Math.floor(t / 60), wholeHour = rnd(`${date}h${hour}`) < busy * 0.72, half = rnd(`${date}m${t}`) < busy * 0.3; halves.push({ at: t, open: !full && !wholeHour && !half }); }
  return { date, halves };
}
export const sandbox: BookingProvider = {
  mode: "sandbox",
  async days(from, to) { const out: Day[] = []; for (let d = from; d <= to && out.length < 100; d = addDays(d, 1)) out.push(day(d)); return out; },
  async reserve(r) { const n = Math.floor(rnd(`${r.key}|${r.date}|${r.start}|${r.minutes}`) * 36 ** 5); return { ref: `PRACTICE-${n.toString(36).toUpperCase().padStart(5, "0")}`, status: "confirmed" }; },
};
