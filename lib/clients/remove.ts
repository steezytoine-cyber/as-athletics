// Deleting a client for good. Everything about them goes, in one step: all of it, or none of it.
import { inTurn } from "@/lib/booking/sessions";
import type { Db } from "@/lib/booking/store";
import { prepare } from "@/lib/booking/store";
import type { Actor } from "./clients";
export type Removed = { ok: true; sessions: number; ahead: number; credits: number } | { ok: false; code: "gone" | "name"; message: string };
const plain = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
/** `typed` is their name, first or full, so a slip or a mixed-up id can't delete the wrong person. What stays is one line with no name in it: when, who did it, and how much went. */
export async function removeClient(q: Db, by: Extract<Actor, "coach" | "assistant">, client: string, typed: string): Promise<Removed> {
  await prepare(q);
  return inTurn(q, async (t) => {
    const [c] = (await t("select name from clients where id = $1 for update", [client])).rows; if (!c) return { ok: false, code: "gone", message: "That client is already gone." };
    const name = plain(String(c.name)); if (![name, name.split(" ")[0]].includes(plain(typed))) return { ok: false, code: "name", message: "That name doesn’t match, so nothing was deleted." };
    const [n] = (await t("select (select count(*) from bookings where client_id = $1) as sessions, (select count(*) from bookings where client_id = $1 and status in ('asked', 'booked') and starts_at > now()) as ahead, (select coalesce(sum(amount), 0) from credit_entries where client_id = $1) as credits", [client])).rows, r = { sessions: Number(n.sessions), ahead: Number(n.ahead), credits: Number(n.credits) };
    await t("select set_config('site.removing', $1, true)", [client]); // unlocks the histories for this one client, and only until this step ends
    await t("delete from alerts where client_id = $1 or booking_id in (select id from bookings where client_id = $1) or request_id in (select id from training_requests where client_id = $1)", [client]); for (const table of ["alert_devices", "alert_choices"]) await t(`delete from ${table} where client_id = $1`, [client]);
    for (const table of ["credit_entries", "bookings", "client_history", "client_sessions", "challenges", "passkeys", "invites", "training_requests"]) await t(`delete from ${table} where client_id = $1`, [client]);
    await t("delete from clients where id = $1", [client]); await t("insert into client_removals (actor, sessions, ahead, credits) values ($1, $2, $3, $4)", [by, r.sessions, r.ahead, r.credits]);
    return { ok: true, ...r };
  });
}
