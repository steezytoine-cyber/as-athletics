import { z } from "zod";
// Dre's own settings: one document, changed at /coach at any time. Anything he has not decided stays empty and the site says so politely.
const time = z.int().min(0).max(1440).multipleOf(30), date = z.iso.date(), id = z.string().regex(/^[a-z0-9]{6,20}$/);
const range = z.tuple([time, time]).refine(([a, b]) => a < b, "The end has to be after the start.");
/** Sorted, with overlaps joined, so the same hours always look the same. */
export const tidy = (r: Range[]): Range[] => { const out: Range[] = []; for (const [a, b] of [...r].sort((x, y) => x[0] - y[0])) { const l = out.at(-1); if (l && a <= l[1]) l[1] = Math.max(l[1], b); else out.push([a, b]); } return out; };
const week = z.array(z.array(range).max(12)).length(7).transform((w) => w.map((d) => tidy(d as Range[])));
const zone = z.string().max(60).refine((t) => { try { new Intl.DateTimeFormat("en-US", { timeZone: t }); return true; } catch { return false; } }, "That time zone is not known.");
/** What clients' phones tell them. `firstHours`: before free cancelling ends. `soonHours`: before the session. */
export const CLIENTS = { changes: true, credits: true, first: true, firstHours: 3, soon: true, soonHours: 2 };
/** What Dre's phone tells him. Suggested by us, his to change at /coach. Quiet from and to the same time means never quiet. */
export const ALERTS = { on: true, booked: true, asked: true, cancelled: true, spot: true, morning: true, morningAt: 480, quietFrom: 1260, quietTo: 480, clients: CLIENTS };
const Alerts = z.object({ on: z.boolean(), booked: z.boolean(), asked: z.boolean(), cancelled: z.boolean(), spot: z.boolean(), morning: z.boolean(), morningAt: time.min(300).max(660), quietFrom: time.max(1410), quietTo: time.max(1410),
  clients: z.object({ changes: z.boolean(), credits: z.boolean(), first: z.boolean(), firstHours: z.int().min(1).max(24), soon: z.boolean(), soonHours: z.int().min(1).max(12) }).default(CLIENTS) });
export const Settings = z.object({
  sample: z.boolean(), // true only until Dre saves for the first time
  timeZone: zone,
  leadHours: z.int().min(0).max(336),
  cancelHours: z.int().min(0).max(336),
  daysAhead: z.int().min(7).max(180),
  paused: z.boolean(),
  approve: z.boolean().default(false), // Dre says yes to each one first
  lateUses: z.boolean().default(true), // late cancels and no-shows use the credits. Dre can always give them back
  place: z.string().trim().max(120),
  open: week, // Sunday first. What everyone can see
  groups: z.array(z.object({ id, name: z.string().trim().min(1).max(40), key: z.string().regex(/^[A-Za-z0-9_-]{22}$/), week, alsoOpen: z.boolean(), credits: z.boolean() })).max(12),
  off: z.array(z.object({ id, from: date, to: date }).refine((o) => o.from <= o.to, "The last day has to be on or after the first.")).max(100),
  extra: z.array(z.object({ id, date, start: time, end: time, who: z.string().max(20) }).refine((e) => e.start < e.end, "The end has to be after the start.")).max(200),
  alerts: Alerts.default(ALERTS),
});
export type Range = [number, number];
export type Settings = z.infer<typeof Settings>;
export type Group = Settings["groups"][number];
const none = (): Range[][] => Array.from({ length: 7 }, () => []);
/** Where Dre starts: his confirmed rule, everything else open. */
export const START: Settings = { sample: false, timeZone: "America/Chicago", leadHours: 12, cancelHours: 24, daysAhead: 60, paused: false, approve: false, lateUses: true, place: "", open: none(), groups: [], off: [], extra: [], alerts: ALERTS };
/** Made-up hours so testers have something to press. Never Dre's. */
export const SAMPLE: Settings = { ...START, sample: true, open: [[], ...Array.from({ length: 4 }, () => [[360, 660], [900, 1140]] as Range[]), [[360, 720]], [[480, 720]]] };
/** What Dre has not filled in yet. */
export const todo = (s: Settings) => [...(!s.open.some((d) => d.length) && !s.extra.some((e) => e.who === "open") ? ["hours" as const] : []), ...(!s.place ? ["place" as const] : [])];
export const newId = () => Math.random().toString(36).slice(2, 12).padEnd(10, "0");
/** 128 random bits. Whoever holds the link sees those hours, so it cannot be guessable. */
export const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
