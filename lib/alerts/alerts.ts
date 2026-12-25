// Alerts. Each is written in the same step as the change it is about, so there is never one without the other, and sent after that step is safe.
import type { Settings } from "@/lib/booking/settings";
import { type Db, prepare, type Query, readSettings, settingsIn } from "@/lib/booking/store";
import { addDays, clock, nowIn, toInstant } from "@/lib/booking/time";
import { type Device, type Keys, keysIn, knownHost, type Note, push, type Sender } from "./push";
import { dueAt, type Kind, morningDue } from "./rules";
const MOST_TRIES = 5, MOST_DEVICES = 10, iso = (t: number) => new Date(t).toISOString();
/** Something Dre should hear about. Inside the step that caused it. */
export async function tellDre(t: Query, a: { kind: Kind; client?: string; booking?: string; request?: string; startsAt?: string }, now = Date.now()) {
  const { settings: s } = await settingsIn(t);
  // Booked and cancelled again before he ever heard of it: then there is nothing to tell.
  if (a.kind === "cancelled" && (await t("update alerts set state = 'dropped', changed_at = now() where booking_id = $1 and who = 'coach' and state = 'waiting' and kind in ('booked', 'asked') returning id", [a.booking])).rows.length) return;
  if (!s.alerts.on || !s.alerts[a.kind]) return;
  await t("insert into alerts (key, who, kind, client_id, booking_id, request_id, due) values ($1, 'coach', $2, $3, $4, $5, $6) on conflict (key) do nothing", [`${a.kind}:${a.booking ?? a.request}`, a.kind, a.client ?? null, a.booking ?? null, a.request ?? null, dueAt(s, now, a.startsAt).toISOString()]);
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
export type Listed = { id: string; name: string; since: string };
const DEVICE = "id, endpoint, p256dh, auth, origin";
/** Sends whatever is due. Safe to run twice at once: each alert is claimed by one of them. A claim left hanging for two minutes is picked up again. */
export async function sendDue(q: Db, seal: string, now = Date.now(), send: Sender = push): Promise<{ sent: number; dropped: number; later: number }> {
  const { settings: s } = await readSettings(q), n = { sent: 0, dropped: 0, later: 0 }; let keys: Keys | null = null;
  for (let round = 0; round < 10; round++) {
    const mine = (await q("update alerts set state = 'sending', tries = tries + 1, changed_at = $1 where id in (select id from alerts where who = 'coach' and due <= $1 and (state = 'waiting' or (state = 'sending' and changed_at < $1::timestamptz - interval '2 minutes')) order by due, id limit 10 for update skip locked) returning *, day::text as on_day", [iso(now)])).rows; if (!mine.length) break;
    for (const a of mine.sort((x, y) => Number(x.id) - Number(y.id))) {
      const done = (state: string, wait = 0) => q("update alerts set state = $2, changed_at = $3, due = $4 where id = $1", [a.id, state, iso(now), wait ? iso(now + wait) : a.due]), w = s.alerts.on && s.alerts[a.kind as Kind] ? await words(q, s, a, now) : null;
      const to = w ? (await q(`select ${DEVICE} from alert_devices where who = 'coach' and seal = $1`, [seal])).rows as Device[] : []; if (!w || !to.length) { await done("dropped"); n.dropped++; continue; }
      const { until, ...note } = w, k = (keys ??= await keysIn(q)), got = await Promise.all(to.map(async (d) => ({ d, r: await send(d, { ...note, tag: String(a.key) }, k, (until - now) / 1000) })));
      for (const { d, r } of got) if (r === "gone") await q("delete from alert_devices where id = $1", [d.id]); else if (r === "ok") await q("update alert_devices set last_ok = $2 where id = $1", [d.id, iso(now)]);
      if (got.some((x) => x.r === "ok")) { await done("sent"); n.sent++; } // one phone is enough. Trying again would ring the others twice
      else if (got.some((x) => x.r === "later") && Number(a.tries) < MOST_TRIES) { await done("waiting", 6e4 * 2 ** Number(a.tries)); n.later++; } else { await done("failed"); n.dropped++; }
    }
  }
  return n;
}
/** What the timer runs: put today's list in line if it is time, send what is due, clear out what is long done. */
export async function tick(q: Db, seal: string, now = Date.now(), send: Sender = push) {
  const { settings: s, version } = await readSettings(q), d = version ? morningDue(s, now) : null;
  if (d) await q("insert into alerts (key, who, kind, day, due) values ($1, 'coach', 'morning', $2, $3) on conflict (key) do nothing", [`morning:${d}`, d, iso(now)]);
  const n = await sendDue(q, seal, now, send); await q("delete from alerts where state in ('sent', 'failed', 'dropped') and changed_at < $1::timestamptz - interval '60 days'", [iso(now)]); return n;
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
    const [r] = (await t("insert into alert_devices (who, endpoint, p256dh, auth, name, origin, seal) values ('coach', $1, $2, $3, $4, $5, $6) on conflict (endpoint) do update set who = 'coach', client_id = null, p256dh = $2, auth = $3, name = $4, origin = $5, seal = $6 returning id", [d.endpoint, d.p256dh, d.auth, d.name, d.origin, seal])).rows;
    await t(`delete from alert_devices where who = 'coach' and id not in (select id from alert_devices where who = 'coach' order by (id = $1) desc, made_at desc limit ${MOST_DEVICES})`, [r.id]); return String(r.id);
  });
}
export async function dropDreDevice(q: Db, id: string) { await prepare(q); await q("delete from alert_devices where who = 'coach' and id = $1", [id]); }
export async function testDreDevice(q: Db, seal: string, id: string, send: Sender = push) {
  await prepare(q); const [d] = (await q(`select ${DEVICE} from alert_devices where who = 'coach' and seal = $1 and id = $2`, [seal, id])).rows as Device[]; if (!d) return "gone";
  const r = await send(d, { title: "Alerts are on", body: "This is what a new booking will feel like.", url: "/coach", tag: "test" }, await keysIn(q), 600); if (r === "gone") await dropDreDevice(q, id); return r;
}
