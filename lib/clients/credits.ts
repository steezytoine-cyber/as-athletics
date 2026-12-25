// Credits: a list of changes that only grows. Dre adds them by hand after he is paid; bookings will add their own lines in step 3.
import { tellClient } from "@/lib/alerts/alerts";
import type { Db } from "@/lib/booking/store";
import { prepare } from "@/lib/booking/store";
import type { Actor } from "./clients";
export type CreditLine = { id: string; at: string; amount: number; after: number; reason: string; by: Actor };
export type Credits = { balance: number; lines: CreditLine[] };
export type Moved = { ok: true; balance: number } | { ok: false; code: "gone" | "short" | "differs"; message: string };
export const MOST = 100, SHOWN = 200;
/** Newest first. The caller must already know this client id is theirs to see. */
export async function readCredits(q: Db, client: string): Promise<Credits> {
  await prepare(q); const { rows } = await q("select id, at, amount, balance_after, reason, actor from credit_entries where client_id = $1 order by id desc limit $2", [client, SHOWN]);
  const lines = rows.map((r) => ({ id: String(r.id), at: new Date(r.at as string).toISOString(), amount: Number(r.amount), after: Number(r.balance_after), reason: String(r.reason), by: r.actor as Actor }));
  return { balance: lines[0]?.after ?? 0, lines };
}
/** Adds (above zero) or takes off (below zero). `key` is made once per change, so sending the same one twice counts once. */
export async function moveCredits(q: Db, by: Actor, client: string, m: { key: string; amount: number; reason: string }): Promise<Moved> {
  await prepare(q);
  return q.tx(async (t) => {
    if (!(await t("select 1 from clients where id = $1 for update", [client])).rows.length) return { ok: false, code: "gone", message: "That client isn’t here any more. Reload the page." }; // also holds everyone else back until this change is in
    const [had] = (await t("select client_id, amount, reason from credit_entries where key = $1", [m.key])).rows, now = Number((await t("select coalesce(sum(amount), 0) as n from credit_entries where client_id = $1", [client])).rows[0].n);
    if (had) return had.client_id === client && Number(had.amount) === m.amount && had.reason === m.reason ? { ok: true, balance: now } : { ok: false, code: "differs", message: "Your last try did go through. Check the history before you change anything else." };
    if (now + m.amount < 0) return { ok: false, code: "short", message: now ? `They only have ${now} credit${now === 1 ? "" : "s"} to take off.` : "They have no credits to take off." };
    const { rows } = await t("insert into credit_entries (client_id, kind, amount, reason, actor, key) values ($1, $2, $3, $4, $5, $6) returning balance_after", [client, m.amount > 0 ? "added" : "corrected", m.amount, m.reason, by, m.key]); if (m.amount > 0 && by !== "client") await tellClient(t, { kind: "credits", client, key: m.key, n: m.amount });
    return { ok: true, balance: Number(rows[0].balance_after) };
  });
}
