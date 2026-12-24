// Dates are plain "YYYY-MM-DD" in the gym's time zone, times are minutes after midnight there.
export const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
export const addDays = (date: string, n: number) => { const [y, m, d] = date.split("-").map(Number); return iso(y, m - 1, d + n); };
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
const wall = (t: number, tz: string) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(t).map((x) => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
export const nowIn = (tz: string, t = Date.now()) => wall(t, tz);
/** The exact moment a gym date and time happens, daylight saving included. */
export function toInstant(date: string, min: number, tz: string) {
  const want = Date.parse(`${date}T00:00:00Z`) + min * 60000; let t = want;
  for (let i = 0; i < 3; i++) { const w = wall(t, tz), got = Date.parse(`${w.date}T00:00:00Z`) + w.min * 60000; if (got === want) break; t += want - got; }
  return new Date(t);
}
export const clock = (min: number) => { const h = Math.floor(min / 60) % 24, m = min % 60; return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
export const longDate = (date: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(new Date(`${date}T00:00:00Z`));
export const zoneName = (tz: string, at: Date) => new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "long" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? tz;
