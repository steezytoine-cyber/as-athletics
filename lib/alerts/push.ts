// Phone notifications. One of the ways to reach someone; texts and email will have the same shape.
import { createHash } from "node:crypto";
import * as webpush from "web-push";
import type { Db } from "@/lib/booking/store";
export type Device = { id: string; endpoint: string; p256dh: string; auth: string; origin: string };
export type Note = { title: string; body: string; url: string; tag: string };
/** `gone`: that phone switched alerts off, so forget it. `later`: worth another try. */
export type Result = "ok" | "gone" | "later" | "no";
export type Sender = (d: Device, n: Note, keys: Keys, seconds: number) => Promise<Result>;
export type Keys = { public: string; private: string };
/** Only the live site can reach a real phone. Every other copy goes through the motions and sends nothing. */
export const forReal = () => process.env.VERCEL_ENV === "production";
/** The phone makers' own delivery addresses. Nothing else is accepted, so this can't be used to make the site call somewhere it shouldn't. */
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
export const knownHost = (endpoint: string) => { try { const u = new URL(endpoint); return u.protocol === "https:" && !u.port && !u.username && HOSTS.some((h) => h.test(u.hostname)); } catch { return false; } };
/** Made by the site the first time they are needed. If two visits race, the first one saved wins. */
export async function keysIn(q: Db): Promise<Keys> {
  const read = async () => (await q("select public, private from alert_keys where id = 1")).rows[0] as Keys | undefined, had = await read(); if (had) return had;
  const k = webpush.generateVAPIDKeys(); await q("insert into alert_keys (id, public, private) values (1, $1, $2) on conflict (id) do nothing", [k.publicKey, k.privateKey]); return (await read())!;
}
export const push: Sender = async (d, n, keys, seconds) => {
  if (!forReal()) return "ok";
  try {
    await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(n), { vapidDetails: { subject: d.origin, publicKey: keys.public, privateKey: keys.private }, TTL: Math.max(60, Math.min(86400, Math.round(seconds))), urgency: "high", topic: createHash("sha256").update(n.tag).digest("base64url").slice(0, 32), timeout: 8000 });
    return "ok";
  } catch (e) { const c = (e as { statusCode?: number }).statusCode; console.error("alert not sent", c ?? "no answer"); return c === 404 || c === 410 ? "gone" : !c || c === 429 || c >= 500 ? "later" : "no"; }
};
