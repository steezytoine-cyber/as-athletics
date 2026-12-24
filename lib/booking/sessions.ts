// Real sessions. Every way a booking can change is one function here, taking who did it, so Dre's page today and his assistant later follow the same rules.
import type { Actor } from "@/lib/clients/clients";
import { log } from "@/lib/clients/clients";
import { randomInt } from "node:crypto";
import { BOOKING } from "./config";
import { allHours, type Booked, canCancel, check, checkDre, groupFor, type Refusal, type Request } from "./engine";
import type { Settings } from "./settings";
import { type Db, prepare, type Query, settingsIn } from "./store";
import { addDays, clock, nowIn, toInstant } from "./time";
export type State = "asked" | "booked" | "declined" | "cancelled" | "late" | "noshow";
/** `back`: the credits it took were returned. */
export type Session = { id: string; ref: string; program: string; date: string; start: number; minutes: number; startsAt: string; endsAt: string; credits: number; state: State; cancelHours: number; lateUses: boolean; back: boolean };
export type CoachSession = Session & { client: string; name: string; contact: string; link: string; outside: boolean };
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
const label = (s: Session) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(`${s.date}T00:00:00Z`));
const balanceOf = async (t: Query, client: string) => Number((await t("select coalesce(sum(amount), 0) as n from credit_entries where client_id = $1", [client])).rows[0].n);
/** One change at a time across the whole calendar. With one coach this costs nothing and rules out two changes tripping over each other. */
const inTurn = <T>(q: Db, work: (t: Query) => Promise<T>) => q.tx(async (t) => { await t("select pg_advisory_xact_lock(72175002)"); return work(t); });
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
/** The booking, its credits and its history, written in one go. Every check happens before this. */
async function write(t: Query, by: Actor, client: string, s: Settings, r: Request, b: { startsAt: string; endsAt: string; credits: number; link: string | null; state: "asked" | "booked"; outsideOk: boolean }): Promise<Session> {
  await t("insert into bookings (id, ref, client_id, program, starts_at, ends_at, credits, cancel_hours, late_uses, link, status, booked_by, outside_ok) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)", [r.key, newRef(), client, r.program, b.startsAt, b.endsAt, b.credits, s.cancelHours, s.lateUses, b.link, b.state, by, b.outsideOk]);
  const x = shape((await find(t, r.key))!, s.timeZone);
  if (x.credits) await t("insert into credit_entries (client_id, kind, amount, reason, actor, key, booking_id) values ($1, 'booked', $2, $3, $4, $5, $5)", [client, -x.credits, `${x.minutes} minute session, ${label(x)}`, by, x.id]);
  await log(t, client, by, `session ${x.state}`, { booking: x.id, ref: x.ref }); return x;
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
      const x = await write(t, by, client, s, r, { ...ok, link: g?.id ?? null, state: s.approve && by === "client" ? "asked" : "booked", outsideOk: false }); return { ok: true, session: x, balance: have - x.credits };
    });
  } catch (e) { if ((e as { code?: string }).code === "23P01") return no("taken", "That time isn’t open any more. Pick another one."); throw e; } // the database had the last word
}
/** Dre puts a client in himself. His posted hours, notice and pause do not stop him, but two people at once and a balance below zero always do. `credits: false` means this one is not paid with credits. */
export async function bookFor(q: Db, by: "coach" | "assistant", client: string, r: Request & { credits: boolean }, now = Date.now()): Promise<Done<{ session: CoachSession; balance: number }>> {
  await prepare(q);
  try {
    return await inTurn(q, async (t) => {
      const [c] = (await t("select status, name from clients where id = $1 for update", [client])).rows; if (!c) return no("gone", "That client isn’t here any more. Reload the page.");
      const { settings: s } = await settingsIn(t, true); if (s.sample) return no("practice", "Save your Hours page once first. That switches real booking on."); await letGo(t, s.timeZone, now);
      const at = toInstant(r.date, r.start, s.timeZone).toISOString(), out = async (balance: number) => ({ ok: true as const, session: (await full(t, s, "b.id = $1", [r.key]))[0], balance }), had = await find(t, r.key);
      if (had) { const x = shape(had, s.timeZone); return had.client_id === client && x.startsAt === at && x.minutes === r.minutes && x.program === r.program && x.credits > 0 === r.credits && x.state === "booked" ? out(await balanceOf(t, client)) : no("again", "Your last try did go through. Check the day before you book again."); }
      if (c.status !== "active") return no("paused", `${c.name} is paused. Unpause them first.`);
      const ok = checkDre(s, r, now); if (!ok.ok) return ok;
      const [other] = (await t(`select b.starts_at, b.ends_at, b.status, c.name from bookings b join clients c on c.id = b.client_id where b.status in ${HOLDS} and tstzrange(b.starts_at, b.ends_at) && tstzrange($1, $2) order by b.starts_at limit 1`, [ok.startsAt, ok.endsAt])).rows;
      if (other) { const [a, b] = [other.starts_at, other.ends_at].map((v) => clock(nowIn(s.timeZone, new Date(v as string).getTime()).min)); return no("taken", other.status === "asked" ? `${other.name} asked for ${a} to ${b}. Answer that one first.` : `${other.name} already has ${a} to ${b}.`); }
      const have = await balanceOf(t, client), cost = r.credits ? ok.credits : 0; if (have < cost) return no("credits", `${c.name} has ${have} credit${have === 1 ? "" : "s"} and this uses ${cost}. Add credits first, or book it without them.`);
      await write(t, by, client, s, r, { startsAt: ok.startsAt, endsAt: ok.endsAt, credits: cost, link: null, state: "booked", outsideOk: ok.outside }); return out(have - cost);
    });
  } catch (e) { if ((e as { code?: string }).code === "23P01") return no("taken", "Somebody just took that time. Pick another one."); throw e; }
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
    await move(t, "client", r, s, late ? "late" : "cancelled", used ? null : "Cancelled"); return out();
  });
}
export type Act = "approve" | "decline" | "cancel" | "noshow" | "came" | "giveback";
/** Everything Dre can do to one session. Doing the same thing twice changes nothing the second time. */
export async function act(q: Db, by: Actor, id: string, what: Act, now = Date.now()): Promise<Done<{ session: CoachSession }>> {
  await prepare(q);
  return inTurn(q, async (t) => {
    const { settings } = await settingsIn(t); await letGo(t, settings.timeZone, now); const r = await find(t, id); if (!r) return GONE;
    const s = shape(r, settings.timeZone), begun = Date.parse(s.startsAt) <= now, wrong = no("state", "That already changed. Take another look.");
    const out = async () => ({ ok: true as const, session: (await full(t, settings, "b.id = $1", [id]))[0] });
    if (what === "approve") { if (s.state === "booked") return out(); if (s.state !== "asked") return wrong; await move(t, by, r, s, "booked", null); }
    else if (what === "decline") { if (s.state === "declined") return out(); if (s.state !== "asked") return wrong; await move(t, by, r, s, "declined", "Dre couldn’t make it"); }
    else if (what === "cancel") { if (s.state === "cancelled") return out(); if (s.state !== "asked" && s.state !== "booked") return wrong; if (begun) return no("started", "This one already started. Mark it as a no-show instead."); await move(t, by, r, s, "cancelled", "Dre cancelled"); }
    else if (what === "noshow") { if (s.state === "noshow") return out(); if (s.state !== "booked") return wrong; if (!begun) return no("early", "It hasn’t started yet."); await move(t, by, r, s, "noshow", s.lateUses ? null : "Missed session"); }
    else if (what === "came") { if (s.state === "booked") return out(); if (s.state !== "noshow") return wrong; if (s.back) return no("back", "The credits already went back, so this stays as it is."); await move(t, by, r, s, "booked", null); }
    else { if (s.back) return out(); if (!s.credits || (s.state !== "late" && s.state !== "noshow")) return wrong; await giveCredits(t, by, String(r.client_id), s, "Dre gave it back"); await log(t, String(r.client_id), by, "credits given back", { booking: s.id, ref: s.ref }); }
    return out();
  });
}
/** One client's own sessions: everything ahead, then the last 30 behind them. */
export async function mySessions(q: Db, client: string, now = Date.now()): Promise<{ balance: number; sessions: Session[] }> {
  await prepare(q); const tz = (await settingsIn(q)).settings.timeZone; await tidyUp(q, tz, now); const t = new Date(now).toISOString();
  const { rows } = await q(`(select ${FIELDS} from bookings b where client_id = $1 and ends_at > $2 order by starts_at limit 200) union all (select ${FIELDS} from bookings b where client_id = $1 and ends_at <= $2 order by starts_at desc limit 30)`, [client, t]);
  return { balance: await balanceOf(q, client), sessions: rows.map((r) => shape(r, tz)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)) };
}
export async function mySession(q: Db, client: string, id: string): Promise<Session | null> { await prepare(q); const r = await find(q, id); return r && r.client_id === client ? shape(r, (await settingsIn(q)).settings.timeZone) : null; }
async function full(q: Query, s: Settings, where: string, values: unknown[]): Promise<CoachSession[]> {
  const { rows } = await q(`select ${FIELDS}, c.name, c.contact from bookings b join clients c on c.id = b.client_id where ${where} order by b.starts_at, b.created_at limit 1000`, values), hours = new Map<string, Set<number>>();
  return rows.map((r) => {
    const x = shape(r, s.timeZone); if (!hours.has(x.date)) hours.set(x.date, allHours(s, x.date)); const h = hours.get(x.date)!; let outside = false;
    for (let m = x.start; m < x.start + x.minutes; m += BOOKING.step) if (!h.has(m) && !r.outside_ok) outside = true;
    return { ...x, client: String(r.client_id), name: String(r.name), contact: String(r.contact), link: s.groups.find((g) => g.id === r.link)?.name ?? "", outside };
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
