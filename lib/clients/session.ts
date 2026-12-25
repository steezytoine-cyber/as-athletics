// Who is signed in. The server works this out from the cookie every time; nothing the browser says about itself is trusted.
import type { Db, Query } from "@/lib/booking/store";
import { prepare } from "@/lib/booking/store";
import { hashOf, isToken, newToken } from "./tokens";
export const CLIENT_COOKIE = "as_client", SESSION_DAYS = 90;
export type Me = { id: string; name: string };
export const readCookie = (req: Request, name: string) => req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
export const cookie = (name: string, v: string, maxAge: number) => `${name}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
export async function startSession(t: Query, client: string) {
  const token = newToken(); await t("delete from client_sessions where expires_at < now()");
  await t("insert into client_sessions (token_hash, client_id, expires_at) values ($1, $2, now() + make_interval(days => $3))", [hashOf(token), client, SESSION_DAYS]); return token;
}
export async function me(q: Db, token: string | undefined): Promise<Me | null> {
  if (!isToken(token)) return null; await prepare(q);
  const [r] = (await q("select c.id, c.name from client_sessions s join clients c on c.id = s.client_id where s.token_hash = $1 and s.expires_at > now() and c.status = 'active'", [hashOf(token)])).rows;
  return r ? { id: String(r.id), name: String(r.name) } : null;
}
export async function endSession(q: Db, token: string | undefined) { if (!isToken(token)) return; await prepare(q); await q("delete from alert_devices where who = 'client' and seal = $1", [hashOf(token)]); await q("delete from client_sessions where token_hash = $1", [hashOf(token)]); } // that phone’s alerts stop with it
