// Everything that can be done to a client. No web code in here, so Dre's page today and his assistant later call exactly the same functions.
// Every change takes who did it and writes it to client_history in the same step.
import { tellDre } from "@/lib/alerts/alerts";
import type { Db, Query } from "@/lib/booking/store";
import { prepare } from "@/lib/booking/store";
import { hashOf, newToken } from "./tokens";
export type Actor = "coach" | "client" | "assistant" | "site"; // site: the site keeping time by itself
export type Status = "active" | "paused";
/** `invited`: a link is out and still works. `expired`: it ran out before they used it. */
export type Client = { id: string; name: string; contact: string; status: Status; joined: boolean; invite: "none" | "waiting" | "expired"; inviteEnds: string | null; lastSeen: string | null; credits: number; /** Sessions still to come, and every session on record. */ ahead: number; sessions: number };
export type TrainRequest = { id: string; name: string; contact: string; note: string; at: string };
export const INVITE_DAYS = 7;
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
export const log = (q: Query, client: string, actor: Actor, what: string, detail: object = {}) => q("insert into client_history (client_id, actor, what, detail) values ($1, $2, $3, $4)", [client, actor, what, JSON.stringify(detail)]);

export async function listClients(q: Db): Promise<Client[]> {
  await prepare(q);
  const { rows } = await q(`select c.*, exists (select 1 from passkeys p where p.client_id = c.id) as joined, (select max(last_used_at) from passkeys p where p.client_id = c.id) as seen, (select coalesce(sum(amount), 0) from credit_entries e where e.client_id = c.id) as credits, (select count(*) from bookings b where b.client_id = c.id) as sessions, (select count(*) from bookings b where b.client_id = c.id and b.status in ('asked', 'booked') and b.starts_at > now()) as ahead, i.expires_at, i.expires_at > now() as live
    from clients c left join invites i on i.client_id = c.id and i.used_at is null and i.cancelled_at is null order by lower(c.name), c.created_at`);
  return rows.map((r) => ({ id: String(r.id), name: String(r.name), contact: String(r.contact), status: r.status as Status, joined: !!r.joined, invite: r.expires_at ? (r.live ? "waiting" : "expired") : "none", inviteEnds: r.live ? iso(r.expires_at) : null, lastSeen: iso(r.seen), credits: Number(r.credits), ahead: Number(r.ahead), sessions: Number(r.sessions) }));
}
export async function listRequests(q: Db): Promise<TrainRequest[]> {
  await prepare(q); const { rows } = await q("select * from training_requests where closed_at is null order by created_at limit 200");
  return rows.map((r) => ({ id: String(r.id), name: String(r.name), contact: String(r.contact), note: String(r.note), at: iso(r.created_at)! }));
}
async function newInvite(t: Query, client: string) {
  const token = newToken();
  await t("update invites set cancelled_at = now() where client_id = $1 and used_at is null and cancelled_at is null", [client]);
  await t("insert into invites (client_id, token_hash, expires_at) values ($1, $2, now() + make_interval(days => $3))", [client, hashOf(token), INVITE_DAYS]);
  return token;
}
/** Adds a client and makes their link. The id comes from the caller, so pressing twice makes one client, not two. */
export async function addClient(q: Db, by: Actor, c: { id: string; name: string; contact: string; request?: string }): Promise<string> {
  await prepare(q);
  return q.tx(async (t) => {
    const { rows } = await t("insert into clients (id, name, contact) values ($1, $2, $3) on conflict (id) do nothing returning id", [c.id, c.name, c.contact]);
    if (rows.length) await log(t, c.id, by, "added");
    else await t("select 1 from clients where id = $1 for update", [c.id]);
    if (c.request) await t("update training_requests set closed_at = now(), client_id = $2 where id = $1 and closed_at is null", [c.request, c.id]);
    const token = await newInvite(t, c.id); await log(t, c.id, by, "invited"); return token;
  });
}
/** A fresh link. The old link stops working. With `lock`, every phone they set up before is signed out and can’t get back in: for a lost or stolen phone. */
export async function inviteAgain(q: Db, by: Actor, client: string, lock: boolean): Promise<string | null> {
  await prepare(q);
  return q.tx(async (t) => {
    const [c] = (await t("select status from clients where id = $1 for update", [client])).rows; if (!c || c.status !== "active") return null;
    if (lock) { await t("delete from client_sessions where client_id = $1", [client]); await t("delete from passkeys where client_id = $1", [client]); await t("delete from alert_devices where client_id = $1", [client]); await log(t, client, by, "old phones locked out"); }
    const token = await newInvite(t, client); await log(t, client, by, "invited"); return token;
  });
}
export async function editClient(q: Db, by: Actor, client: string, x: { name?: string; contact?: string; status?: Status }): Promise<boolean> {
  await prepare(q);
  return q.tx(async (t) => {
    const [c] = (await t("select name, contact, status from clients where id = $1 for update", [client])).rows; if (!c) return false;
    const n = { name: x.name ?? c.name, contact: x.contact ?? c.contact, status: x.status ?? c.status };
    await t("update clients set name = $2, contact = $3, status = $4 where id = $1", [client, n.name, n.contact, n.status]);
    if (n.name !== c.name || n.contact !== c.contact) await log(t, client, by, "details changed");
    if (n.status !== c.status) { await log(t, client, by, n.status === "paused" ? "paused" : "unpaused"); if (n.status === "paused") await t("delete from client_sessions where client_id = $1", [client]); }
    return true;
  });
}
export async function askToTrain(q: Db, r: { id: string; name: string; contact: string; note: string }) {
  await prepare(q); await q.tx(async (t) => { if ((await t("insert into training_requests (id, name, contact, note) values ($1, $2, $3, $4) on conflict (id) do nothing returning id", [r.id, r.name, r.contact, r.note])).rows.length) await tellDre(t, { kind: "spot", request: r.id }); });
}
export async function closeRequest(q: Db, id: string) { await prepare(q); await q("update training_requests set closed_at = now() where id = $1 and closed_at is null", [id]); }

/** Slows down anyone hammering a form. True means stop. Counts this try too. */
export async function tooFast(q: Db, kind: string, who: string, mine: number, everyone: number, minutes: number): Promise<boolean> {
  await prepare(q); await q("delete from attempts where at < now() - interval '1 day'");
  const [r] = (await q("select count(*) filter (where who = $2) as mine, count(*) as everyone from attempts where kind = $1 and at > now() - make_interval(mins => $3)", [kind, who, minutes])).rows;
  if (Number(r.mine) >= mine || Number(r.everyone) >= everyone) return true;
  await q("insert into attempts (kind, who) values ($1, $2)", [kind, who]); return false;
}
