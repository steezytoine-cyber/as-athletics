// Alerts. Each is written in the same step as the change it is about, so there is never one without the other, and sent after that step is safe.
import type { Settings } from "@/lib/booking/settings";
import { type Db, prepare, type Query, readSettings, settingsIn } from "@/lib/booking/store";
import { addDays, clock, nowIn, toInstant } from "@/lib/booking/time";
import { type Device, type Keys, keysIn, knownHost, type Note, push, type Sender } from "./push";
import { ALL, type Choices, type ClientKind, dueAt, type Kind, morningDue, quietNow, remindersFor, wanted } from "./rules";
const MOST_TRIES = 5, MOST_DEVICES = 10, iso = (t: number) => new Date(t).toISOString();
/** Something Dre should hear about. Inside the step that caused it. */
export async function tellDre(t: Query, a: { kind: Kind; client?: string; booking?: string; request?: string; startsAt?: string }, now = Date.now()) {
  const { settings: s } = await settingsIn(t);
  // Booked and cancelled again before he ever heard of it: then there is nothing to tell.
  if (a.kind === "cancelled" && (await t("update alerts set state = 'dropped', changed_at = now() where booking_id = $1 and who = 'coach' and state = 'waiting' and kind in ('booked', 'asked') returning id", [a.booking])).rows.length) return;
  if (!s.alerts.on || !s.alerts[a.kind]) return;
  await t("insert into alerts (key, who, kind, client_id, booking_id, request_id, due) values ($1, 'coach', $2, $3, $4, $5, $6) on conflict (key) do nothing", [`${a.kind}:${a.booking ?? a.request}`, a.kind, a.client ?? null, a.booking ?? null, a.request ?? null, dueAt(s, now, a.startsAt).toISOString()]);
}
/** Something a client should hear about. Inside the step that caused it. `n`: how many credits or sessions. */
export async function tellClient(t: Query, a: { kind: ClientKind; client: string; key: string; booking?: string; startsAt?: string; n?: number }, now = Date.now()) {
  const { settings: s } = await settingsIn(t); if (!wanted(s, a.kind) || !(await t("select 1 from alert_devices where client_id = $1 limit 1", [a.client])).rows.length) return; // no phone signed up, nothing to line up
  // Booked by Dre and cancelled again before they heard of it: the first alert says what is still on, or nothing at all.
  if (a.kind === "dropped" && (await t("select 1 from alerts a join bookings h on h.id = a.booking_id join bookings b on b.id = $1 where a.who = 'client' and a.kind = 'putin' and a.state = 'waiting' and (h.id = b.id or h.run_id = b.run_id)", [a.booking])).rows.length) return;
  await t("insert into alerts (key, who, kind, client_id, booking_id, amount, due) values ($1, 'client', $2, $3, $4, $5, $6) on conflict (key) do nothing", [`${a.kind}:${a.key}`, a.kind, a.client, a.booking ?? null, a.n ?? null, dueAt(s, now, a.startsAt).toISOString()]);
}
type Row = Record<string, unknown>;
const day = (date: string, today: string) => date === today ? "Today" : date === addDays(today, 1) ? "Tomorrow" : new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(`${date}T00:00:00Z`));
/** The words, from what is true right now. Nothing back means it no longer matters. `until`: after that it is old news. */
async function words(q: Query, s: Settings, a: Row, now: number): Promise<(Omit<Note, "tag"> & { until: number }) | null> {
  const today = nowIn(s.timeZone, now).date, when = (d: unknown) => { const w = nowIn(s.timeZone, new Date(d as string).getTime()); return `${day(w.date, today)}, ${clock(w.min)}`; };
  if (a.kind === "spot") { const [r] = (await q("select name from training_requests where id = $1 and closed_at is null", [a.request_id])).rows; return r ? { title: "New person asking for a spot", body: `${r.name} wants to train with you.`, url: "/coach/clients", until: now + 864e5 } : null; }
  if (a.kind === "morning") {
    const d = String(a.on_day); if (d !== today) return null; const from = toInstant(d, 0, s.timeZone), to = toInstant(addDays(d, 1), 0, s.timeZone);
    const on = (await q("select b.starts_at, b.status, c.name from bookings b join clients c on c.id = b.client_id where b.status in ('booked', 'asked') and b.starts_at >= $1 and b.starts_at < $2 and b.ends_at > $3 order by b.starts_at", [from.toISOString(), to.toISOString(), iso(now)])).rows; if (!on.length) return null;
    const list = on.slice(0, 6).map((x) => `${clock(nowIn(s.timeZone, new Date(x.starts_at as string).getTime()).min)} ${String(x.name).split(" ")[0]}${x.status === "asked" ? " (needs your yes)" : ""}`); if (on.length > 6) list.push(`and ${on.length - 6} more`);
    return { title: on.length === 1 ? "1 session today" : `${on.length} sessions today`, body: list.join("\n"), url: "/coach/sessions", until: to.getTime() };
  }
  const [b] = (await q("select b.starts_at, b.ends_at, b.status, b.credits, b.late_uses, b.cancel_hours, c.name from bookings b join clients c on c.id = b.client_id where b.id = $1", [a.booking_id])).rows; if (!b) return null;
  const start = new Date(b.starts_at as string).getTime(), mins = (new Date(b.ends_at as string).getTime() - start) / 60000, url = "/coach/sessions"; if (start <= now) return null;
  if (a.kind === "booked") return b.status === "booked" ? { title: `${b.name} booked`, body: `${when(b.starts_at)}, ${mins} minutes.`, url, until: start } : null;
  if (a.kind === "asked") return b.status === "asked" ? { title: `${b.name} wants a session`, body: `${when(b.starts_at)}, ${mins} minutes. It needs your yes.`, url, until: start } : null;
  if (b.status !== "cancelled" && b.status !== "late") return null; const late = b.status === "late";
  return { title: `${b.name} cancelled${late ? " late" : ""}`, body: `${when(b.starts_at)} is open again.${late && b.late_uses && Number(b.credits) ? " Their credits were used." : ""}`, url, until: start };
}
const many = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** The same for a client. Only ever about them. `zone` is where their phone is, so a time is never mistaken for their own. */
async function clientWords(q: Query, s: Settings, a: Row, now: number, zone: string): Promise<(Omit<Note, "tag"> & { until: number }) | null> {
  const today = nowIn(s.timeZone, now).date, time = (t: number) => { const h = nowIn(s.timeZone, t).min, there = nowIn(zone, t).min; return `${clock(h)}${h === there ? "" : ` (${clock(there)} where you are)`}`; }, when = (t: number) => `${day(nowIn(s.timeZone, t).date, today)}, ${time(t)}`;
  const url = "/locker", kind = a.kind as ClientKind, balance = async () => Number((await q("select coalesce(sum(amount), 0) as n from credit_entries where client_id = $1", [a.client_id])).rows[0].n);
  if (kind === "credits") {
    const have = await balance(); if (!have) return null; const [fixed] = (await q("select 1 from credit_entries where client_id = $1 and kind = 'corrected' and at > $2 limit 1", [a.client_id, a.made_at])).rows;
    return { title: fixed ? "Your credits changed" : a.booking_id ? `Dre gave you ${many(Number(a.amount), "credit")} back` : `Dre added ${many(Number(a.amount), "credit")}`, body: `You have ${have} now. Pick a time and put them to work.`, url: "/book", until: now + 864e5 };
  }
  if (kind === "low") {
    const have = await balance(), ahead = (await q("select 1 from bookings where client_id = $1 and status in ('asked', 'booked') and starts_at > $2 limit 1", [a.client_id, iso(now)])).rows.length; if (have > 1 || ahead) return null;
    return { title: have ? "1 credit left" : "You’re out of credits", body: "That was your last session on the books. Message Dre to keep it going.", url, until: now + 864e5 };
  }
  const [b] = (await q("select * from bookings where id = $1", [a.booking_id])).rows; if (!b) return null;
  if (kind === "putin" && b.run_id) {
    const on = (await q("select starts_at from bookings where run_id = $1 and status = 'booked' and starts_at > $2 order by starts_at", [b.run_id, iso(now)])).rows.map((r) => new Date(r.starts_at as string).getTime()); if (!on.length) return null;
    return { title: on.length === 1 ? "Dre booked you in" : `Dre booked you in for ${on.length} sessions`, body: `${on.length === 1 ? "" : "First one: "}${when(on[0])}.`, url, until: on[0] };
  }
  const start = new Date(b.starts_at as string).getTime(), mins = (new Date(b.ends_at as string).getTime() - start) / 60000, n = Number(a.amount ?? 1), back = Number(b.credits) * n, credits = back ? ` Your ${many(back, "credit")} ${back === 1 ? "is" : "are"} back.` : ""; if (start <= now) return null;
  if (kind === "dropped") return b.status === "cancelled" ? { title: n > 1 ? `Dre cancelled ${n} sessions` : "Dre cancelled your session", body: `${n > 1 ? "From " : ""}${when(start)}${n > 1 ? " on" : ""}.${credits}`, url, until: start } : null;
  if (kind === "cant") return b.status === "declined" ? { title: "Dre can’t make that time", body: `${when(start)}.${credits}`, url, until: start } : null;
  if (b.status !== "booked") return null;
  if (kind === "putin") return { title: "Dre booked you in", body: `${when(start)}, ${mins} minutes.`, url, until: start };
  if (kind === "yes") return { title: "Dre said yes", body: `You’re on: ${when(start)}, ${mins} minutes.`, url, until: start };
  const end = start - Number(b.cancel_hours) * 36e5, place = s.place ? ` ${s.place}${/[.!?]$/.test(s.place) ? "" : "."}` : "";
  if (kind === "first") return now < end ? { title: `You train ${day(nowIn(s.timeZone, start).date, today).replace(/^To/, "to")}, ${time(start)}`, body: `Can’t make it? Cancel by ${when(end).replace(/^To/, "to")}, and your ${many(Number(b.credits), "credit")} ${Number(b.credits) === 1 ? "comes" : "come"} back.`, url, until: end } : null;
  return { title: `You train ${day(nowIn(s.timeZone, start).date, today).replace(/^To/, "to")}, ${time(start)}`, body: `${mins} minutes.${place} See you there.`, url, until: start };
}
export type Listed = { id: string; name: string; since: string };
const DEVICE = "d.id, d.endpoint, d.p256dh, d.auth, d.origin";
export const choicesOf = async (q: Query, client: string): Promise<Choices> => ((await q("select changes, reminders, credits from alert_choices where client_id = $1", [client])).rows[0] as Choices | undefined) ?? ALL;
/** Sends whatever is due. Safe to run twice at once: each alert is claimed by one of them. A claim left hanging for two minutes is picked up again. */
export async function sendDue(q: Db, seal: string, now = Date.now(), send: Sender = push): Promise<{ sent: number; dropped: number; later: number }> {
  const { settings: s } = await readSettings(q), n = { sent: 0, dropped: 0, later: 0 }; let keys: Keys | null = null;
  for (let round = 0; round < 10; round++) {
    const batch = (await q("update alerts set state = 'sending', tries = tries + 1, changed_at = $1 where id in (select id from alerts where due <= $1 and (state = 'waiting' or (state = 'sending' and changed_at < $1::timestamptz - interval '2 minutes')) order by due, id limit 10 for update skip locked) returning *, day::text as on_day", [iso(now)])).rows; if (!batch.length) break;
    for (const a of batch.sort((x, y) => Number(x.id) - Number(y.id))) {
      const done = (state: string, wait = 0) => q("update alerts set state = $2, changed_at = $3, due = $4 where id = $1", [a.id, state, iso(now), wait ? iso(now + wait) : a.due]), mine = a.who === "client"; let to: (Device & { zone: string | null })[] = [];
      if (mine ? wanted(s, a.kind as ClientKind, await choicesOf(q, String(a.client_id))) : s.alerts.on && s.alerts[a.kind as Kind]) to = (await q(`select ${DEVICE}, d.zone from alert_devices d ${mine ? "join clients c on c.id = d.client_id and c.status = 'active' where d.who = 'client' and d.client_id = $1" : "where d.who = 'coach' and d.seal = $1"}`, [mine ? a.client_id : seal])).rows as typeof to;
      const notes = new Map<string, Awaited<ReturnType<typeof words>>>(); for (const d of to) { const z = (mine && d.zone) || s.timeZone; if (!notes.has(z)) notes.set(z, mine ? await clientWords(q, s, a, now, z) : await words(q, s, a, now)); }
      if (!to.length || [...notes.values()].some((w) => !w)) { await done("dropped"); n.dropped++; continue; }
      const k = (keys ??= await keysIn(q)), got = await Promise.all(to.map(async (d) => { const { until, ...note } = notes.get((mine && d.zone) || s.timeZone)!; return { d, r: await send(d, { ...note, tag: String(a.key) }, k, (until - now) / 1000) }; }));
      for (const { d, r } of got) if (r === "gone") await q("delete from alert_devices where id = $1", [d.id]); else if (r === "ok") await q("update alert_devices set last_ok = $2 where id = $1", [d.id, iso(now)]);
      if (got.some((x) => x.r === "ok")) { await done("sent"); n.sent++; } // one phone is enough. Trying again would ring the others twice
      else if (got.some((x) => x.r === "later") && Number(a.tries) < MOST_TRIES) { await done("waiting", 6e4 * 2 ** Number(a.tries)); n.later++; } else { await done("failed"); n.dropped++; }
    }
  }
  return n;
}
/** Puts reminders in line, and a word to anyone whose last session just ended with nothing left. Only for people with a phone signed up. Worked out fresh each time, so a changed rule counts at once. */
async function remind(q: Db, s: Settings, now: number) {
  if (!s.alerts.on || s.sample) return; const PHONE = "exists (select 1 from alert_devices d where d.client_id = b.client_id)", add = (key: string, kind: ClientKind, client: unknown, booking: unknown, due: number) => q("insert into alerts (key, who, kind, client_id, booking_id, due) values ($1, 'client', $2, $3, $4, $5) on conflict (key) do nothing", [key, kind, client, booking, iso(due)]);
  const ahead = (await q(`select b.id, b.client_id, b.starts_at, b.cancel_hours, b.late_uses, b.credits, b.created_at from bookings b where b.status = 'booked' and b.starts_at > $1 and b.starts_at < $1::timestamptz + make_interval(hours => b.cancel_hours + 60) and ${PHONE}`, [iso(now)])).rows;
  for (const b of ahead) for (const r of remindersFor(s, { startsAt: new Date(b.starts_at as string).toISOString(), cancelHours: Number(b.cancel_hours), lateUses: !!b.late_uses, credits: Number(b.credits) })) if (r.at <= now && now < r.until && !(now - r.at > 36e5 && quietNow(s, now)) && new Date(b.created_at as string).getTime() < r.at) await add(`${r.kind}:${b.id}`, r.kind, b.client_id, b.id, now); // booked after its reminder was due: they just picked it, so skip it
  if (s.alerts.clients.credits) for (const b of (await q(`select distinct on (b.client_id) b.id, b.client_id from bookings b where b.status = 'booked' and b.ends_at <= $1 and b.ends_at > $1::timestamptz - interval '1 day' and ${PHONE} and not exists (select 1 from bookings n where n.client_id = b.client_id and n.status in ('asked', 'booked') and n.starts_at > b.starts_at) and (select coalesce(sum(amount), 0) from credit_entries e where e.client_id = b.client_id) < 2 order by b.client_id, b.starts_at desc`, [iso(now)])).rows) await add(`low:${b.id}`, "low", b.client_id, b.id, dueAt(s, now).getTime());
}
/** What the timer runs: put today's list and the reminders in line if it is time, send what is due, clear out what is long done. */
export async function tick(q: Db, seal: string, now = Date.now(), send: Sender = push) {
  const { settings: s, version } = await readSettings(q), d = version ? morningDue(s, now) : null;
  if (d) await q("insert into alerts (key, who, kind, day, due) values ($1, 'coach', 'morning', $2, $3) on conflict (key) do nothing", [`morning:${d}`, d, iso(now)]);
  await remind(q, s, now); const n = await sendDue(q, seal, now, send); await q("delete from alerts where state in ('sent', 'failed', 'dropped') and changed_at < $1::timestamptz - interval '60 days'", [iso(now)]); return n;
}
/** After an answer has gone out. A sending problem is never the visitor's problem. */
export const sendSoon = async (q: Db, seal: string) => { try { await sendDue(q, seal); } catch (e) { console.error("alerts could not be sent", (e as Error).name); } };
export async function dreDevices(q: Db, seal: string): Promise<{ key: string; devices: Listed[] }> {
  await prepare(q); await q("delete from alert_devices where who = 'coach' and seal is distinct from $1", [seal]);
  return { key: (await keysIn(q)).public, devices: (await q("select id, name, made_at from alert_devices where who = 'coach' order by made_at", [])).rows.map((r) => ({ id: String(r.id), name: String(r.name), since: new Date(r.made_at as string).toISOString() })) };
}
export type NewDevice = { endpoint: string; p256dh: string; auth: string; name: string; origin: string };
export async function addDreDevice(q: Db, seal: string, d: NewDevice): Promise<string | null> {
  await prepare(q); if (!knownHost(d.endpoint)) return null;
  return q.tx(async (t) => {
    const [r] = (await t("insert into alert_devices (who, endpoint, p256dh, auth, name, origin, seal) values ('coach', $1, $2, $3, $4, $5, $6) on conflict (endpoint, who) do update set p256dh = $2, auth = $3, name = $4, origin = $5, seal = $6 returning id", [d.endpoint, d.p256dh, d.auth, d.name, d.origin, seal])).rows;
    await t(`delete from alert_devices where who = 'coach' and id not in (select id from alert_devices where who = 'coach' order by (id = $1) desc, made_at desc limit ${MOST_DEVICES})`, [r.id]); return String(r.id);
  });
}
export async function dropDreDevice(q: Db, id: string) { await prepare(q); await q("delete from alert_devices where who = 'coach' and id = $1", [id]); }
export async function testDreDevice(q: Db, seal: string, id: string, send: Sender = push) {
  await prepare(q); const [d] = (await q(`select ${DEVICE} from alert_devices d where d.who = 'coach' and d.seal = $1 and d.id = $2`, [seal, id])).rows as Device[]; if (!d) return "gone";
  const r = await send(d, { title: "Alerts are on", body: "This is what a new booking will feel like.", url: "/coach", tag: "test" }, await keysIn(q), 600); if (r === "gone") await dropDreDevice(q, id); return r;
}
/** A client's own phones. The caller must already know who is signed in. `seal` is the sign-in it was turned on under: signing out there turns it off. */
export async function clientDevices(q: Db, client: string): Promise<{ key: string; devices: Listed[]; choices: Choices; offers: Choices }> {
  await prepare(q); const { settings: { alerts: a } } = await settingsIn(q), on = a.on;
  return { key: (await keysIn(q)).public, devices: (await q("select id, name, made_at from alert_devices where who = 'client' and client_id = $1 order by made_at", [client])).rows.map((r) => ({ id: String(r.id), name: String(r.name), since: new Date(r.made_at as string).toISOString() })), choices: await choicesOf(q, client), offers: { changes: on && a.clients.changes, reminders: on && (a.clients.first || a.clients.soon), credits: on && a.clients.credits } };
}
export async function addClientDevice(q: Db, client: string, seal: string, d: NewDevice & { zone: string }): Promise<string | null> {
  await prepare(q); if (!knownHost(d.endpoint)) return null;
  return q.tx(async (t) => {
    const [r] = (await t("insert into alert_devices (who, client_id, endpoint, p256dh, auth, name, origin, seal, zone) values ('client', $1, $2, $3, $4, $5, $6, $7, $8) on conflict (endpoint, who) do update set client_id = $1, p256dh = $3, auth = $4, name = $5, origin = $6, seal = $7, zone = $8 returning id", [client, d.endpoint, d.p256dh, d.auth, d.name, d.origin, seal, d.zone])).rows;
    await t(`delete from alert_devices where who = 'client' and client_id = $2 and id not in (select id from alert_devices where who = 'client' and client_id = $2 order by (id = $1) desc, made_at desc limit ${MOST_DEVICES})`, [r.id, client]); return String(r.id);
  });
}
export async function dropClientDevice(q: Db, client: string, id: string) { await prepare(q); await q("delete from alert_devices where who = 'client' and client_id = $1 and id = $2", [client, id]); }
export async function testClientDevice(q: Db, client: string, id: string, send: Sender = push) {
  await prepare(q); const [d] = (await q(`select ${DEVICE} from alert_devices d where d.who = 'client' and d.client_id = $1 and d.id = $2`, [client, id])).rows as Device[]; if (!d) return "gone";
  const r = await send(d, { title: "Alerts are on", body: "We’ll remind you before you train.", url: "/locker", tag: "test-mine" }, await keysIn(q), 600); if (r === "gone") await dropClientDevice(q, client, id); return r;
}
export async function chooseAlerts(q: Db, client: string, c: Choices) { await prepare(q); await q("insert into alert_choices (client_id, changes, reminders, credits) values ($1, $2, $3, $4) on conflict (client_id) do update set changes = $2, reminders = $3, credits = $4", [client, c.changes, c.reminders, c.credits]); }
