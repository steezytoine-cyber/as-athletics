// Real sessions. Every way a booking can change is one function here, taking who did it, so Dre's page today and his assistant later follow the same rules.
import { tellClient, tellDre } from "@/lib/alerts/alerts";
import type { Actor } from "@/lib/clients/clients";
import { log } from "@/lib/clients/clients";
import { type CreditLine, readCredits } from "@/lib/clients/credits";
import { createHash, randomInt } from "node:crypto";
import { wanted } from "@/lib/alerts/rules";
import { BOOKING } from "./config";
import { allHours, type Booked, canCancel, check, checkDre, groupFor, MOST_WEEKS, type Refusal, type Request } from "./engine";
import type { Settings } from "./settings";
import { type Db, prepare, type Query, settingsIn } from "./store";
import { addDays, clock, nowIn, toInstant, weekday } from "./time";
export type State = "asked" | "booked" | "declined" | "cancelled" | "late" | "noshow";
/** `back`: the credits it took were returned. */
export type Session = { id: string; ref: string; program: string; date: string; start: number; minutes: number; startsAt: string; endsAt: string; credits: number; state: State; cancelHours: number; lateUses: boolean; back: boolean };
export type CoachSession = Session & { client: string; name: string; contact: string; link: string; outside: boolean; run: { n: number; of: number; left: number } | null; /** Their own phone tells them when Dre changes this. */ rings: boolean };
// run: which one this is in a weekly run, and how many after it are still on
export type Done<T = object> = Refusal | ({ ok: true } & T);
const no = (code: string, message: string): Refusal => ({ ok: false, code, message });
const GONE = no("gone", "That session isn’t here any more. Reload the page."), HOLDS = "('asked', 'booked', 'noshow')";
const FIELDS = "b.*, exists (select 1 from credit_entries e where e.booking_id = b.id and e.kind = 'returned') as back";
type Row = Record<string, unknown>;
/** Stored as exact moments, shown in Dre's time zone. Changing his hours or his zone never moves anyone. */
const shape = (r: Row, tz: string): Session => {
  const a = new Date(r.starts_at as string), b = new Date(r.ends_at as string), w = nowIn(tz, a.getTime());
  return { id: String(r.id), ref: String(r.ref), program: String(r.program), date: w.date, start: w.min, minutes: (b.getTime() - a.getTime()) / 60000, startsAt: a.toISOString(), endsAt: b.toISOString(), credits: Number(r.credits), state: r.status as State, cancelHours: Number(r.cancel_hours), lateUses: !!r.late_uses, back: !!r.back };
};
const shortDay = (date: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(`${date}T00:00:00Z`)), label = (s: Session) => shortDay(s.date);
const balanceOf = async (t: Query, client: string) => Number((await t("select coalesce(sum(amount), 0) as n from credit_entries where client_id = $1", [client])).rows[0].n);
/** One change at a time across the whole calendar. With one coach this costs nothing and rules out two changes tripping over each other. */
export const inTurn = <T>(q: Db, work: (t: Query) => Promise<T>) => q.tx(async (t) => { await t("select pg_advisory_xact_lock(72175002)"); return work(t); });
const find = async (t: Query, id: string) => (await t(`select ${FIELDS} from bookings b where b.id = $1`, [id])).rows[0] as Row | undefined;
const giveCredits = (t: Query, by: Actor, client: string, s: Session, why: string) => s.credits && !s.back ? t("insert into credit_entries (client_id, kind, amount, reason, actor, key, booking_id) values ($1, 'returned', $2, $3, $4, gen_random_uuid(), $5)", [client, s.credits, `${why}, ${label(s)}`, by, s.id]) : null;
async function move(t: Query, by: Actor, r: Row, s: Session, to: State, credits: string | null) {
  await t("update bookings set status = $2 where id = $1", [s.id, to]); if (credits) await giveCredits(t, by, String(r.client_id), s, credits); await log(t, String(r.client_id), by, `session ${to}`, { booking: s.id, ref: s.ref, creditsBack: !!credits && s.credits > 0 });
}
/** A request Dre never answered in time is let go, and the credits come back. */
async function letGo(t: Query, tz: string, now: number) {
  for (const r of (await t(`select ${FIELDS} from bookings b where status = 'asked' and starts_at <= $1`, [new Date(now).toISOString()])).rows) await move(t, "site", r, shape(r, tz), "declined", "Not confirmed in time");
}
async function tidyUp(q: Db, tz: string, now: number) { if ((await q("select 1 from bookings where status = 'asked' and starts_at <= $1 limit 1", [new Date(now).toISOString()])).rows.length) await inTurn(q, (t) => letGo(t, tz, now)); }

/** Times that are gone. Dates and times only: never who, so it is safe to build the public calendar from. */
export async function taken(q: Query, tz: string, from: string, to: string): Promise<Booked[]> {
  const { rows } = await q(`select starts_at, ends_at from bookings where status in ${HOLDS} and ends_at > $1 and starts_at < $2`, [toInstant(addDays(from, -1), 0, tz).toISOString(), toInstant(addDays(to, 2), 0, tz).toISOString()]);
  return rows.map((r) => { const a = new Date(r.starts_at as string).getTime(), w = nowIn(tz, a); return { date: w.date, start: w.min, minutes: (new Date(r.ends_at as string).getTime() - a) / 60000 }; });
}
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", newRef = () => `AS-${Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join("")}`;
type Slot = { id: string; startsAt: string; endsAt: string; outsideOk: boolean };
/** Bookings, their credits and their history, written in one go. Every check happens before this. */
async function write(t: Query, by: Actor, client: string, s: Settings, program: string, b: { credits: number; link: string | null; state: "asked" | "booked"; run: string | null }, slots: Slot[]): Promise<Session[]> {
  await t(`insert into bookings (id, ref, client_id, program, starts_at, ends_at, credits, cancel_hours, late_uses, link, status, booked_by, outside_ok, run_id)
    select x.id, x.ref, $2::uuid, $3::text, x.a, x.b, $4::int, $5::int, $6::boolean, $7::text, $8::text, $9::text, x.o, $10::uuid from jsonb_to_recordset($1::jsonb) as x(id uuid, ref text, a timestamptz, b timestamptz, o boolean) order by x.a`,
  [JSON.stringify(slots.map((x) => ({ id: x.id, ref: newRef(), a: x.startsAt, b: x.endsAt, o: x.outsideOk }))), client, program, b.credits, s.cancelHours, s.lateUses, b.link, b.state, by, b.run]);
  const made = (await t(`select ${FIELDS} from bookings b where b.id = any($1::uuid[]) order by b.starts_at`, [slots.map((x) => x.id)])).rows.map((r) => shape(r, s.timeZone));
  if (b.credits) await t("insert into credit_entries (client_id, kind, amount, reason, actor, key, booking_id) select $2::uuid, 'booked', $3::int, x.why, $4::text, x.id, x.id from jsonb_to_recordset($1::jsonb) as x(id uuid, why text, n int) order by x.n", [JSON.stringify(made.map((x, n) => ({ id: x.id, why: `${x.minutes} minute session, ${label(x)}`, n }))), client, -b.credits, by]);
  await t("insert into client_history (client_id, actor, what, detail) select $2::uuid, $3::text, $4::text, d from jsonb_array_elements($1::jsonb) d", [JSON.stringify(made.map((x) => ({ booking: x.id, ref: x.ref, ...(b.run && { run: b.run }) }))), client, by, `session ${b.state}`]);
  return made;
}
/** Books it, or says why not. `key` is made once per try and becomes the booking's id, so sending it twice books once. Time, credits and history are written together or not at all. */
export async function book(q: Db, by: Actor, client: string, r: Request & { link?: string | null }, now = Date.now()): Promise<Done<{ session: Session; balance: number }>> {
  await prepare(q);
  try {
    return await inTurn(q, async (t) => {
      const [c] = (await t("select status from clients where id = $1 for update", [client])).rows; if (c?.status !== "active") return no("signin", "Sign in again to book.");
      const { settings: s } = await settingsIn(t, true); if (s.sample) return no("practice", "Dre hasn’t opened his calendar yet."); await letGo(t, s.timeZone, now);
      const at = toInstant(r.date, r.start, s.timeZone), had = await find(t, r.key);
      if (had) { const x = shape(had, s.timeZone); return had.client_id === client && x.startsAt === at.toISOString() && x.minutes === r.minutes && x.program === r.program && (x.state === "asked" || x.state === "booked") ? { ok: true, session: x, balance: await balanceOf(t, client) } : no("again", "Something got mixed up. Pick your time again."); }
      const g = groupFor(s, r.link); if (r.link && !g) return no("bad-link", "This private link isn’t active any more. Ask Dre for a new one.");
      const ok = check(s, g, await taken(t, s.timeZone, r.date, r.date), r, now); if (!ok.ok) return ok;
      const have = await balanceOf(t, client); if (have < ok.credits) return no("credits", `This one uses ${ok.credits} credit${ok.credits === 1 ? "" : "s"} and you have ${have}. Message Dre to get more.`);
      const [x] = await write(t, by, client, s, r.program, { credits: ok.credits, link: g?.id ?? null, state: s.approve && by === "client" ? "asked" : "booked", run: null }, [{ id: r.key, startsAt: ok.startsAt, endsAt: ok.endsAt, outsideOk: false }]); if (by === "client") await tellDre(t, { kind: x.state === "asked" ? "asked" : "booked", client, booking: x.id, startsAt: x.startsAt }, now); return { ok: true, session: x, balance: have - x.credits };
    });
  } catch (e) { if ((e as { code?: string }).code === "23P01") return no("taken", "That time isn’t open any more. Pick another one."); throw e; } // the database had the last word
}
/** Who already has any of these times, soonest first. */
const overlaps = async (t: Query, slots: { startsAt: string; endsAt: string }[], tz: string) => (await t(`select b.starts_at, b.ends_at, b.status, c.name from bookings b join clients c on c.id = b.client_id where b.status in ${HOLDS} and exists (select 1 from jsonb_to_recordset($1::jsonb) as x(a timestamptz, b timestamptz) where tstzrange(b.starts_at, b.ends_at) && tstzrange(x.a, x.b)) order by b.starts_at`, [JSON.stringify(slots.map((x) => ({ a: x.startsAt, b: x.endsAt })))])).rows.map((o) => {
  const a = new Date(o.starts_at as string).getTime(), b = new Date(o.ends_at as string).getTime(), w = nowIn(tz, a); return { a, b, date: w.date, name: String(o.name), asked: o.status === "asked", span: `${clock(w.min)} to ${clock(nowIn(tz, b).min)}` };
});
/** The later sessions in a run get ids worked out from the first, so sending the same run again finds the same bookings. */
const idFor = (key: string, date: string) => { const h = createHash("sha256").update(`${key}|${date}`).digest("hex"); return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
/** Dre puts a client in himself, once or for a run of dates (`also`). His posted hours, notice and pause do not stop him, but two people at once and a balance below zero always do. A run books together or not at all. `credits: false` means it is not paid with credits. */
export async function bookFor(q: Db, by: "coach" | "assistant", client: string, r: Request & { credits: boolean; also?: string[] }, now = Date.now()): Promise<Done<{ session: CoachSession; dates: string[]; balance: number }>> {
  await prepare(q); const dates = [...new Set([r.date, ...(r.also ?? [])])].sort(), many = dates.length > 1; if (dates.length > MOST_WEEKS) return no("too-many", `That’s more than ${MOST_WEEKS} sessions at once.`);
  try {
    return await inTurn(q, async (t) => {
      const [c] = (await t("select status, name from clients where id = $1 for update", [client])).rows; if (!c) return no("gone", "That client isn’t here any more. Reload the page.");
      const { settings: s } = await settingsIn(t, true); if (s.sample) return no("practice", "Save your Hours page once first. That switches real booking on."); await letGo(t, s.timeZone, now);
      const out = async (balance: number) => ({ ok: true as const, session: (await full(t, s, "b.id = $1", [r.key]))[0], dates, balance }), had = await find(t, r.key);
      if (had) {
        const all = (had.run_id ? (await t(`select ${FIELDS} from bookings b where b.run_id = $1 order by b.starts_at`, [had.run_id])).rows : [had]).map((x) => shape(x, s.timeZone));
        return had.client_id === client && all.length === dates.length && all.every((x, i) => x.startsAt === toInstant(dates[i], r.start, s.timeZone).toISOString() && x.minutes === r.minutes && x.program === r.program && x.credits > 0 === r.credits && x.state === "booked") ? out(await balanceOf(t, client)) : no("again", "Your last try did go through. Check the day before you book again.");
      }
      if (c.status !== "active") return no("paused", `${c.name} is paused. Unpause them first.`);
      const slots: Slot[] = []; let each = 0;
      for (const date of dates) { const ok = checkDre(s, { ...r, date }, now); if (!ok.ok) return many ? no(ok.code, `${shortDay(date)}: ${ok.message}`) : ok; each = r.credits ? ok.credits : 0; slots.push({ id: slots.length ? idFor(r.key, date) : r.key, startsAt: ok.startsAt, endsAt: ok.endsAt, outsideOk: ok.outside }); }
      const [o] = await overlaps(t, slots, s.timeZone); if (o) { const when = many ? `${shortDay(o.date)}, ${o.span}` : o.span; return no("taken", o.asked ? `${o.name} asked for ${when}. Answer that one first.` : `${o.name} already has ${when}.`); }
      const have = await balanceOf(t, client), cost = each * slots.length; if (have < cost) return no("credits", `${c.name} has ${have} credit${have === 1 ? "" : "s"} and this uses ${cost}. Add credits first, or book it without them.`);
      await write(t, by, client, s, r.program, { credits: each, link: null, state: "booked", run: many ? r.key : null }, slots); await tellClient(t, { kind: "putin", client, key: r.key, booking: r.key, startsAt: slots[0].startsAt }, now); return out(have - cost);
    });
  } catch (e) { if ((e as { code?: string }).code === "23P01") return no("taken", "Somebody just took that time. Pick another one."); throw e; }
}
/** `why` is empty when that week is free. `off` can still be booked if Dre wants to. The rest can't. */
export type PlanWeek = { date: string; why: "" | "off" | "taken" | "no"; note: string };
/** The same time every week from a date on, and what stands in the way. Changes nothing. */
export async function planRun(q: Db, r: { date: string; start: number; minutes: number }, now = Date.now()): Promise<PlanWeek[]> {
  await prepare(q); const { settings: s } = await settingsIn(q), weeks: { date: string; ok: ReturnType<typeof checkDre> }[] = [];
  for (let i = 0; i < MOST_WEEKS; i++) { const date = addDays(r.date, i * 7), ok = checkDre(s, { ...r, date }, now); if (!ok.ok && ok.code === "too-far") break; weeks.push({ date, ok }); }
  const busy = await overlaps(q, weeks.flatMap((w) => w.ok.ok ? [w.ok] : []), s.timeZone);
  return weeks.map(({ date, ok }) => {
    if (!ok.ok) return { date, why: "no", note: ok.message }; const a = Date.parse(ok.startsAt), b = Date.parse(ok.endsAt), o = busy.find((x) => x.a < b && x.b > a);
    if (o) return { date, why: "taken", note: `${o.name} ${o.asked ? "asked for" : "has"} ${o.span}` }; return s.off.some((x) => date >= x.from && date <= x.to) ? { date, why: "off", note: "your time off" } : { date, why: "", note: "" };
  });
}
/** A client cancels their own. `expect` is what the page promised about their credits. If the deadline passed in between, nothing happens and they are told. */
export async function cancelOwn(q: Db, client: string, id: string, expect: "back" | "used", now = Date.now()): Promise<Done<{ session: Session; balance: number }>> {
  await prepare(q);
  return inTurn(q, async (t) => {
    const r = await find(t, id); if (!r || r.client_id !== client) return GONE; const tz = (await settingsIn(t)).settings.timeZone, s = shape(r, tz), out = async () => ({ ok: true as const, session: shape((await find(t, id))!, tz), balance: await balanceOf(t, client) });
    if (s.state === "cancelled" || s.state === "late") return out(); if (s.state !== "asked" && s.state !== "booked") return GONE;
    if (Date.parse(s.startsAt) <= now) return no("started", "This one has already started, so it can’t be cancelled. Message Dre.");
    const late = s.state === "booked" && !canCancel(s.startsAt, s.cancelHours, now), used = late && s.lateUses && s.credits > 0;
    if (used && expect === "back") return no("late", `It’s now under ${s.cancelHours} hours away, so your credits won’t come back. Cancel anyway?`);
    await move(t, "client", r, s, late ? "late" : "cancelled", used ? null : "Cancelled"); await tellDre(t, { kind: "cancelled", client, booking: s.id, startsAt: s.startsAt }, now); return out();
  });
}
export type Act = "approve" | "decline" | "cancel" | "noshow" | "came" | "giveback";
/** Everything Dre can do to one session. Doing the same thing twice changes nothing the second time. */
export async function act(q: Db, by: Actor, id: string, what: Act, now = Date.now()): Promise<Done<{ session: CoachSession }>> {
  await prepare(q);
  return inTurn(q, async (t) => {
    const { settings } = await settingsIn(t); await letGo(t, settings.timeZone, now); const r = await find(t, id); if (!r) return GONE;
    const s = shape(r, settings.timeZone), begun = Date.parse(s.startsAt) <= now, wrong = no("state", "That already changed. Take another look.");
    const out = async () => ({ ok: true as const, session: (await full(t, settings, "b.id = $1", [id]))[0] }), tell = (kind: "yes" | "cant" | "dropped") => tellClient(t, { kind, client: String(r.client_id), key: s.id, booking: s.id, startsAt: s.startsAt }, now);
    if (what === "approve") { if (s.state === "booked") return out(); if (s.state !== "asked") return wrong; await move(t, by, r, s, "booked", null); await tell("yes"); }
    else if (what === "decline") { if (s.state === "declined") return out(); if (s.state !== "asked") return wrong; await move(t, by, r, s, "declined", "Dre couldn’t make it"); await tell("cant"); }
    else if (what === "cancel") { if (s.state === "cancelled") return out(); if (s.state !== "asked" && s.state !== "booked") return wrong; if (begun) return no("started", "This one already started. Mark it as a no-show instead."); await move(t, by, r, s, "cancelled", "Dre cancelled"); await tell("dropped"); }
    else if (what === "noshow") { if (s.state === "noshow") return out(); if (s.state !== "booked") return wrong; if (!begun) return no("early", "It hasn’t started yet."); await move(t, by, r, s, "noshow", s.lateUses ? null : "Missed session"); }
    else if (what === "came") { if (s.state === "booked") return out(); if (s.state !== "noshow") return wrong; if (s.back) return no("back", "The credits already went back, so this stays as it is."); await move(t, by, r, s, "booked", null); }
    else { if (s.back) return out(); if (!s.credits || (s.state !== "late" && s.state !== "noshow")) return wrong; await giveCredits(t, by, String(r.client_id), s, "Dre gave it back"); await log(t, String(r.client_id), by, "credits given back", { booking: s.id, ref: s.ref }); await tellClient(t, { kind: "credits", client: String(r.client_id), key: `back:${s.id}`, booking: s.id, n: s.credits }, now); }
    return out();
  });
}
/** Dre ends a weekly run from one session on: that one and every later one still booked. All the credits go back. */
export async function cancelRest(q: Db, by: "coach" | "assistant", id: string, now = Date.now()): Promise<Done<{ session: CoachSession; ended: number; credits: number }>> {
  await prepare(q);
  return inTurn(q, async (t) => {
    const { settings: s } = await settingsIn(t), r = await find(t, id); if (!r) return GONE; if (!r.run_id) return no("state", "That one isn’t part of a weekly run.");
    if (new Date(r.starts_at as string).getTime() <= now) return no("started", "This one already started. End the run from a later session.");
    const rest = (await t(`select ${FIELDS} from bookings b where b.run_id = $1 and b.starts_at >= $2 and b.status = 'booked' order by b.starts_at`, [r.run_id, r.starts_at])).rows; let credits = 0;
    for (const x of rest) { const one = shape(x, s.timeZone); credits += one.credits; await move(t, by, x, one, "cancelled", "Dre cancelled"); }
    if (rest.length) await tellClient(t, { kind: "dropped", client: String(r.client_id), key: `${rest[0].id}`, booking: String(rest[0].id), startsAt: new Date(rest[0].starts_at as string).toISOString(), n: rest.length }, now);
    return { ok: true, session: (await full(t, s, "b.id = $1", [id]))[0], ended: rest.length, credits };
  });
}
/** One client's own sessions: everything ahead, then the last 30 behind them. */
export async function mySessions(q: Db, client: string, now = Date.now()): Promise<{ balance: number; sessions: Session[] }> {
  await prepare(q); const tz = (await settingsIn(q)).settings.timeZone; await tidyUp(q, tz, now); const t = new Date(now).toISOString();
  const { rows } = await q(`(select ${FIELDS} from bookings b where client_id = $1 and ends_at > $2 order by starts_at limit 200) union all (select ${FIELDS} from bookings b where client_id = $1 and ends_at <= $2 order by starts_at desc limit 30)`, [client, t]);
  return { balance: await balanceOf(q, client), sessions: rows.map((r) => shape(r, tz)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)) };
}
/** How many weeks of work the client's home page shows. */
export const WORK_WEEKS = 12;
/** `total`: sessions trained, ever. `last`: the newest twelve, oldest first. `dropped`: ones still ahead that Dre had to cancel or turn down. */
export type Home = { balance: number; lines: CreditLine[]; sessions: Session[]; place: string; timeZone: string; today: string; total: number; last: string[]; weeks: { from: string; n: number }[]; dropped: Session[] };
/** Everything on one client's home page, in one go. The caller must already know this client id is theirs to see. */
export async function myHome(q: Db, client: string, now = Date.now()): Promise<Home> {
  const { balance, sessions } = await mySessions(q, client, now), { settings: s } = await settingsIn(q), t = new Date(now).toISOString(), { lines } = await readCredits(q, client);
  const done = (await q("select starts_at from bookings where client_id = $1 and status = 'booked' and ends_at <= $2 order by starts_at", [client, t])).rows.map((r) => nowIn(s.timeZone, new Date(r.starts_at as string).getTime()).date);
  const dropped = (await q(`select ${FIELDS} from bookings b where b.client_id = $1 and b.starts_at > $2 and b.status in ('cancelled', 'declined') and (select h.actor from client_history h where h.client_id = b.client_id and h.what in ('session cancelled', 'session declined') and h.detail->>'booking' = b.id::text order by h.id desc limit 1) in ('coach', 'assistant') order by b.starts_at limit 30`, [client, t])).rows.map((r) => shape(r, s.timeZone));
  const today = nowIn(s.timeZone, now).date, week = addDays(today, -weekday(today)), weeks = Array.from({ length: WORK_WEEKS }, (_, i) => { const from = addDays(week, 7 * (i + 1 - WORK_WEEKS)), to = addDays(from, 7); return { from, n: done.filter((d) => d >= from && d < to).length }; });
  return { balance, lines, sessions, place: s.place, timeZone: s.timeZone, today, total: done.length, last: done.slice(-12), weeks, dropped };
}
export async function mySession(q: Db, client: string, id: string): Promise<Session | null> { await prepare(q); const r = await find(q, id); return r && r.client_id === client ? shape(r, (await settingsIn(q)).settings.timeZone) : null; }
async function full(q: Query, s: Settings, where: string, values: unknown[]): Promise<CoachSession[]> {
  const { rows } = await q(`select ${FIELDS}, c.name, c.contact, c.status = 'active' and exists (select 1 from alert_devices d where d.client_id = c.id) and coalesce((select a.changes from alert_choices a where a.client_id = c.id), true) as rings, r.* from bookings b left join lateral (select count(*) as run_of, count(*) filter (where x.starts_at <= b.starts_at) as run_n, count(*) filter (where x.starts_at > b.starts_at and x.status = 'booked') as run_left from bookings x where x.run_id = b.run_id) r on b.run_id is not null join clients c on c.id = b.client_id where ${where} order by b.starts_at, b.created_at limit 1000`, values), hours = new Map<string, Set<number>>();
  return rows.map((r) => {
    const x = shape(r, s.timeZone); if (!hours.has(x.date)) hours.set(x.date, allHours(s, x.date)); const h = hours.get(x.date)!; let outside = false;
    for (let m = x.start; m < x.start + x.minutes; m += BOOKING.step) if (!h.has(m) && !r.outside_ok) outside = true;
    return { ...x, client: String(r.client_id), name: String(r.name), contact: String(r.contact), link: s.groups.find((g) => g.id === r.link)?.name ?? "", outside, run: r.run_id ? { n: Number(r.run_n), of: Number(r.run_of), left: Number(r.run_left) } : null, rings: !!r.rings && wanted(s, "putin") };
  });
}
/** Booked times that Dre's hours no longer cover. They stay on: he decides. */
export async function clashes(q: Db, now = Date.now()): Promise<CoachSession[]> { await prepare(q); const { settings } = await settingsIn(q); return (await full(q, settings, "b.status in ('asked', 'booked') and b.starts_at > $1", [new Date(now).toISOString()])).filter((x) => x.outside); }
export type Week = { timeZone: string; today: string; place: string; days: { date: string; hours: number[] }[]; sessions: CoachSession[]; asked: CoachSession[]; clashes: CoachSession[]; next: CoachSession | null };
/** Dre's schedule for a run of days, plus everything ahead that needs him. */
export async function schedule(q: Db, from: string | null, count: number, now = Date.now()): Promise<Week> {
  await prepare(q); const { settings: s } = await settingsIn(q), tz = s.timeZone; await tidyUp(q, tz, now);
  const today = nowIn(tz, now).date, a = from ?? today, dates = Array.from({ length: count }, (_, i) => addDays(a, i)), t = new Date(now).toISOString();
  const [sessions, ahead] = [await full(q, s, "b.starts_at >= $1 and b.starts_at < $2 and b.status <> 'declined'", [toInstant(a, 0, tz).toISOString(), toInstant(addDays(a, count), 0, tz).toISOString()]), await full(q, s, "b.status in ('asked', 'booked') and b.ends_at > $1", [t])];
  return { timeZone: tz, today, place: s.place, days: dates.map((date) => ({ date, hours: s.sample ? [] : [...allHours(s, date)].sort((x, y) => x - y) })), sessions, asked: ahead.filter((x) => x.state === "asked"), clashes: ahead.filter((x) => x.outside), next: ahead.find((x) => x.state === "booked") ?? null };
}
