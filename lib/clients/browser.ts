// The browser's side of accounts. Every answer comes back as { ok } so no page has to guess what a failure looks like.
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from "@simplewebauthn/browser";
export type Reply<T> = ({ ok: true } & T) | { ok: false; status: number; code?: string; message: string };
export async function ask<T = object>(url: string, method = "GET", body?: object): Promise<Reply<T>> {
  try {
    const r = await fetch(url, { method, cache: "no-store", ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) }), j = await r.json().catch(() => ({})) as T & { message?: string; code?: string };
    return r.ok ? { ...j, ok: true } : { ok: false, status: r.status, code: j.code, message: j.message ?? "Something went wrong. Try again." };
  } catch { return { ok: false, status: 0, message: "No connection. Check your signal, then try again." }; }
}
const no = (message: string, code?: string) => ({ ok: false as const, status: 0, message, code });
const why = (e: unknown, doing: string) => (e as Error)?.name === "InvalidStateError" ? no("This phone is already set up. You can sign in.", "have") : no(`${doing} Tap the button to try again. If nothing pops up, open this page in Safari or Chrome.`, "stopped");
type Opt<K extends "r" | "a"> = { options: Parameters<K extends "r" ? typeof startRegistration : typeof startAuthentication>[0]["optionsJSON"] };
export async function joinWith(token: string): Promise<Reply<object>> {
  if (!browserSupportsWebAuthn()) return no("This browser can’t do Face ID or fingerprint sign-in. Open your link in Safari or Chrome.");
  const s = await ask<Opt<"r">>("/api/client/join", "POST", { token }); if (!s.ok) return s;
  try { return await ask("/api/client/join", "POST", { token, answer: await startRegistration({ optionsJSON: s.options }) }); } catch (e) { return why(e, "Your phone didn’t finish setting up."); }
}
export async function signIn(): Promise<Reply<object>> {
  if (!browserSupportsWebAuthn()) return no("This browser can’t do Face ID or fingerprint sign-in. Open this page in Safari or Chrome.");
  const s = await ask<Opt<"a">>("/api/client/signin", "POST", {}); if (!s.ok) return s;
  try { return await ask("/api/client/signin", "POST", { answer: await startAuthentication({ optionsJSON: s.options }) }); } catch (e) { return why(e, "That sign-in didn’t finish."); }
}
export const first = (name: string) => name.split(" ")[0];
