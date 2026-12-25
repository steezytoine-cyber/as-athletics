"use client";
// The phone's side of alerts, the same for Dre and for a client. `at` is the address that keeps track of whose phones these are.
import { useCallback, useEffect, useRef, useState } from "react";
import { clack, tap, thud } from "@/components/site/sound";
import { ask } from "@/lib/clients/browser";
export type Listed = { id: string; name: string; since: string };
export type Can = "" | "yes" | "install" | "blocked" | "no";
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), bytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
export const nameOf = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(u) ? "Android phone" : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows computer" : "Computer"; };
export const thisOne = () => nameOf() === "Computer" ? "computer" : nameOf();
const apple = () => ["iPhone", "iPad"].includes(nameOf()), able = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const key = (at: string) => at.includes("coach") ? "as-alerts-device" : "as-alerts-mine", kept = (at: string) => { try { return localStorage.getItem(key(at)); } catch { return null; } }, keep = (at: string, id: string | null) => { try { if (id) localStorage.setItem(key(at), id); else localStorage.removeItem(key(at)); } catch { /* private browsing */ } };
const mine = async () => able() ? (await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription()) ?? null : null;
const tell = async (at: string, s: PushSubscription) => { const j = s.toJSON(); return ask<{ id: string }>(at, "POST", { endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, name: nameOf(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Chicago" }); };
/** Stops this phone. Only our own list changes: the phone's sign-up itself may still serve the other side (Dre testing as a client). */
export async function quietHere(at: string) { const id = kept(at); if (id) await ask(at, "DELETE", { id }); keep(at, null); }
export function usePhone<T extends object>(at: string, onLoad?: (r: T & { devices: Listed[] }) => void) {
  const [list, setList] = useState<Listed[] | null>(null), [vapid, setVapid] = useState(""), [real, setReal] = useState(true), [here, setHere] = useState<string | null>(null), [can, setCan] = useState<Can>(""), [busy, setBusy] = useState(false), [say, setSay] = useState<[string, boolean] | null>(null), told = useRef(onLoad); told.current = onLoad;
  const load = useCallback(async () => { const r = await ask<{ key: string; devices: Listed[]; real: boolean } & T>(at); if (!r.ok) { setSay([r.message, true]); return null; } setSay(null); setList(r.devices); setVapid(r.key); setReal(r.real); told.current?.(r); return r; }, [at]);
  useEffect(() => { void (async () => {
    setCan(!able() ? (apple() ? "install" : "no") : Notification.permission === "denied" ? "blocked" : "yes"); const r = await load(), id = kept(at); if (!r || !id) return;
    // Phones sometimes change their delivery address, so one that is already on checks in each visit. Only if the site still knows it as theirs.
    const s = await mine().catch(() => null); if (!s || !r.devices.some((d) => d.id === id)) return keep(at, null); const t = await tell(at, s); if (t.ok && t.id !== id) { keep(at, t.id); await load(); } setHere(t.ok ? t.id : id);
  })(); }, [at, load]);
  const ring = async (id: string) => { const r = await ask<{ real: boolean }>(at, "PUT", { id }); setSay(r.ok ? [r.real ? "Test sent. It should show up in a few seconds." : "This is a test copy of the site, so no real alert was sent.", false] : [r.message, true]); if (!r.ok && r.code === "gone") { keep(at, null); setHere(null); setList((l) => l?.filter((d) => d.id !== id) ?? l); } };
  const on = async () => {
    setBusy(true); setSay(null);
    try {
      if (await Notification.requestPermission() !== "granted") { const no = Notification.permission === "denied"; setCan(no ? "blocked" : "yes"); setSay(no ? null : ["Tap Allow when your phone asks.", true]); return; }
      await navigator.serviceWorker.register("/sw.js", { scope: "/" }); const w = await navigator.serviceWorker.ready; let s = await w.pushManager.getSubscription(); const k = s?.options?.applicationServerKey;
      if (s && (!k || b64(k) !== vapid)) { await s.unsubscribe(); s = null; } s ??= await w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(vapid) });
      const r = await tell(at, s); if (!r.ok) { setSay([r.message, true]); return; }
      keep(at, r.id); setHere(r.id); await load(); thud(); clack(); tap([24, 30, 40]); await ring(r.id);
    } catch { setSay(["This device wouldn’t switch alerts on. Check your connection and try again.", true]); } finally { setBusy(false); }
  };
  const off = async (id: string) => { setBusy(true); setSay(null); if (id === here) { await quietHere(at); setHere(null); } else await ask(at, "DELETE", { id }); await load(); clack(); tap(); setBusy(false); };
  return { list, real, here, can, busy, say, ready: !!vapid, on, off: (id: string) => void off(id), test: () => { if (!here) return; setBusy(true); void ring(here).finally(() => setBusy(false)); }, others: (list ?? []).filter((d) => d.id !== here) };
}
export type Phone = ReturnType<typeof usePhone>;
