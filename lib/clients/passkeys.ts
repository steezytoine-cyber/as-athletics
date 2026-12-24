// Face ID and fingerprint sign-in. The phone keeps the secret; we only ever hold the public half.
import { type AuthenticationResponseJSON, generateAuthenticationOptions, generateRegistrationOptions, type RegistrationResponseJSON, verifyAuthenticationResponse, verifyRegistrationResponse } from "@simplewebauthn/server";
import type { Db, Query } from "@/lib/booking/store";
import { prepare } from "@/lib/booking/store";
import { log } from "./clients";
import { startSession } from "./session";
import { hashOf, isToken, newToken } from "./tokens";
/** A passkey belongs to one web address. */
export type Site = { host: string; origin: string };
export type Refused = { ok: false; code: "link" | "paused" | "retry" | "unknown"; message: string };
const LINK: Refused = { ok: false, code: "link", message: "This link has run out or was already used. Ask Dre for a new one." };
const PAUSED: Refused = { ok: false, code: "paused", message: "Your account is on pause. Message Dre to get going again." };
const RETRY: Refused = { ok: false, code: "retry", message: "That took too long or didn’t go through. Try again." };
const UNKNOWN: Refused = { ok: false, code: "unknown", message: "This phone isn’t set up any more. Ask Dre for a new link." };
export const siteOf = (req: Request): Site => { const u = new URL(req.headers.get("origin")!); return { host: u.hostname, origin: u.origin }; }; // only used after fromUs() has checked the origin

async function keep(q: Query, purpose: "join" | "signin", challenge: string, client: string | null) {
  const id = newToken(); await q("delete from challenges where expires_at < now()");
  await q("insert into challenges (id_hash, challenge, purpose, client_id, expires_at) values ($1, $2, $3, $4, now() + interval '5 minutes')", [hashOf(id), challenge, purpose, client]); return id;
}
/** Each question we ask the phone can be answered once. */
async function spend(q: Query, purpose: "join" | "signin", id: string | undefined, client: string | null) {
  if (!isToken(id)) return null;
  const [r] = (await q("delete from challenges where id_hash = $1 and purpose = $2 and client_id is not distinct from $3::uuid and expires_at > now() returning challenge", [hashOf(id), purpose, client])).rows; return r ? String(r.challenge) : null;
}
/** Looks at an invite without using it up. */
export async function openInvite(q: Db, token: unknown): Promise<Refused | { ok: true; client: string; name: string; again: boolean }> {
  if (!isToken(token)) return LINK; await prepare(q);
  const [r] = (await q("select c.id, c.name, c.status, exists (select 1 from passkeys p where p.client_id = c.id) as again from invites i join clients c on c.id = i.client_id where i.token_hash = $1 and i.used_at is null and i.cancelled_at is null and i.expires_at > now()", [hashOf(token)])).rows;
  return !r ? LINK : r.status !== "active" ? PAUSED : { ok: true, client: String(r.id), name: String(r.name), again: !!r.again };
}
export async function startJoin(q: Db, site: Site, token: unknown) {
  const i = await openInvite(q, token); if (!i.ok) return i;
  const had = (await q("select id, transports from passkeys where client_id = $1", [i.client])).rows;
  const options = await generateRegistrationOptions({ rpName: "A.S. Athletics", rpID: site.host, userName: i.name, userDisplayName: i.name, userID: new TextEncoder().encode(i.client), attestationType: "none", excludeCredentials: had.map((p) => ({ id: String(p.id), transports: p.transports as string[] })), authenticatorSelection: { residentKey: "required", userVerification: "required" } });
  return { ok: true as const, options, ticket: await keep(q, "join", options.challenge, i.client) };
}
/** Saves the passkey, uses up the invite and signs them in: all of it, or none of it. */
export async function finishJoin(q: Db, site: Site, token: unknown, ticket: string | undefined, response: RegistrationResponseJSON): Promise<Refused | { ok: true; session: string }> {
  const i = await openInvite(q, token); if (!i.ok) return i;
  const challenge = await spend(q, "join", ticket, i.client); if (!challenge) return RETRY;
  const v = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: site.origin, expectedRPID: site.host, requireUserVerification: true }).catch(() => null);
  if (!v?.verified) return RETRY; const k = v.registrationInfo.credential;
  return q.tx(async (t) => {
    const [c] = (await t("select status from clients where id = $1 for update", [i.client])).rows; if (c?.status !== "active") return PAUSED; // same lock Dre's changes take, so a pause or a new link can't slip in between
    const used = await t("update invites set used_at = now() where token_hash = $1 and used_at is null and cancelled_at is null and expires_at > now() returning id", [hashOf(token as string)]); if (!used.rows.length) return LINK;
    const added = await t("insert into passkeys (id, client_id, public_key, counter, transports, last_used_at) values ($1, $2, $3, $4, $5, now()) on conflict (id) do nothing returning id", [k.id, i.client, Buffer.from(k.publicKey).toString("base64url"), k.counter, k.transports ?? []]);
    if (!added.rows.length) throw new Error("passkey already saved");
    await log(t, i.client, "client", "phone set up"); return { ok: true as const, session: await startSession(t, i.client) };
  });
}
export async function startSignIn(q: Db, site: Site) {
  await prepare(q); const options = await generateAuthenticationOptions({ rpID: site.host, userVerification: "required", allowCredentials: [] }); // names nobody, so it gives nobody away
  return { options, ticket: await keep(q, "signin", options.challenge, null) };
}
export async function finishSignIn(q: Db, site: Site, ticket: string | undefined, response: AuthenticationResponseJSON): Promise<Refused | { ok: true; session: string }> {
  await prepare(q); const challenge = await spend(q, "signin", ticket, null); if (!challenge) return RETRY;
  const [p] = (await q("select id, client_id, public_key, counter, transports from passkeys where id = $1", [response.id])).rows; if (!p) return UNKNOWN;
  const v = await verifyAuthenticationResponse({ response, expectedChallenge: challenge, expectedOrigin: site.origin, expectedRPID: site.host, requireUserVerification: true, credential: { id: String(p.id), publicKey: new Uint8Array(Buffer.from(String(p.public_key), "base64url")), counter: Number(p.counter), transports: p.transports as string[] } }).catch(() => null);
  if (!v?.verified) return RETRY;
  return q.tx(async (t) => {
    const [c] = (await t("select status from clients where id = $1 for update", [p.client_id])).rows; if (c?.status !== "active") return PAUSED;
    const still = await t("update passkeys set counter = $2, last_used_at = now() where id = $1 returning id", [p.id, v.authenticationInfo.newCounter]); if (!still.rows.length) return UNKNOWN; // locked out while they were signing in
    return { ok: true as const, session: await startSession(t, String(p.client_id)) };
  });
}
