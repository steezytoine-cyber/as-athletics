"use client";
import { useCallback, useEffect, useState } from "react";
import { clack, clink, tap, thud } from "@/components/site/sound";
import type { Settings } from "@/lib/booking/settings";
import { clock } from "@/lib/booking/time";
import { ask } from "@/lib/clients/browser";
import Flip from "./Flip";
type Listed = { id: string; name: string; since: string };
type A = Settings["alerts"];
const KINDS: [keyof A, string][] = [["booked", "Someone books"], ["asked", "Someone needs my yes"], ["cancelled", "Someone cancels"], ["spot", "Someone new asks for a spot"], ["morning", "My sessions each morning"]];
const HERE = "as-alerts-device", T = (m: number) => m === 0 ? "Midnight" : m === 720 ? "Noon" : clock(m), bytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const nameOf = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(u) ? "Android phone" : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows computer" : "Computer"; };
const apple = () => ["iPhone", "iPad"].includes(nameOf()), keep = (id: string | null) => { try { if (id) localStorage.setItem(HERE, id); else localStorage.removeItem(HERE); } catch { /* private browsing */ } }, kept = () => { try { return localStorage.getItem(HERE); } catch { return null; } };
const able = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const mine = async () => able() ? (await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription()) ?? null : null;
const tell = async (s: PushSubscription) => { const j = s.toJSON(); return ask<{ id: string }>("/api/coach/alerts", "POST", { endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, name: nameOf() }); };
/** Signing out on a shared or borrowed phone also stops its alerts. */
export async function quietHere() { const id = kept(); if (id) await ask("/api/coach/alerts", "DELETE", { id }); keep(null); await (await mine().catch(() => null))?.unsubscribe().catch(() => false); }

/** Which phones ring, and what about. The switches save with the rest of the page; turning a phone on or off is instant. */
export default function Alerts({ a, set, onCount }: { a: A; set: (x: A) => void; onCount: (n: number) => void }) {
  const [list, setList] = useState<Listed[] | null>(null), [key, setKey] = useState(""), [real, setReal] = useState(true), [here, setHere] = useState<string | null>(null), [can, setCan] = useState<"" | "yes" | "install" | "blocked" | "no">(""), [busy, setBusy] = useState(false), [say, setSay] = useState<[string, boolean] | null>(null);
  const load = useCallback(async () => { const r = await ask<{ key: string; devices: Listed[]; real: boolean }>("/api/coach/alerts"); if (!r.ok) { setSay([r.message, true]); return null; } setList(r.devices); setKey(r.key); setReal(r.real); onCount(r.devices.length); return r; }, [onCount]);
  useEffect(() => { void (async () => {
    setCan(!able() ? (apple() ? "install" : "no") : Notification.permission === "denied" ? "blocked" : "yes"); let r = await load(); if (!r) return;
    const s = await mine().catch(() => null); if (!s) return keep(null); // phones sometimes change their delivery address, so an already-on phone checks in each visit
    let id = kept(); if (id || r.devices.length) { const t = id ? await tell(s) : null; if (t?.ok) { id = t.id; keep(id); r = await load(); } } setHere(id && r?.devices.some((d) => d.id === id) ? id : null);
  })(); }, [load]);
  const on = async () => {
    setBusy(true); setSay(null);
    try {
      if (await Notification.requestPermission() !== "granted") { setCan(Notification.permission === "denied" ? "blocked" : "yes"); setSay(Notification.permission === "denied" ? null : ["Tap Allow when your phone asks.", true]); return; }
      await navigator.serviceWorker.register("/sw.js", { scope: "/" }); const w = await navigator.serviceWorker.ready; await (await w.pushManager.getSubscription())?.unsubscribe();
      const r = await tell(await w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) })); if (!r.ok) { setSay([r.message, true]); return; }
      keep(r.id); setHere(r.id); await load(); thud(); clack(); tap([24, 30, 40]); await ring(r.id);
    } catch { setSay(["This device wouldn’t switch alerts on. Check your connection and try again.", true]); } finally { setBusy(false); }
  };
  const ring = async (id: string) => { const r = await ask<{ real: boolean }>("/api/coach/alerts", "PUT", { id }); setSay(r.ok ? [r.real ? "Test sent. It should show up in a few seconds." : "This is a test copy of the site, so no real alert was sent.", false] : [r.message, true]); if (!r.ok && r.code === "gone") { setHere(null); await load(); } };
  const off = async (id: string) => { setBusy(true); setSay(null); if (id === here) { await quietHere(); setHere(null); } else await ask("/api/coach/alerts", "DELETE", { id }); await load(); clack(); tap(); setBusy(false); };
  const others = (list ?? []).filter((d) => d.id !== here), hour = (from: number, to: number) => Array.from({ length: (to - from) / 30 + 1 }, (_, i) => from + i * 30), quiet = a.quietFrom !== a.quietTo;
  const pick = (id: string, label: string, v: number, all: number[], put: (n: number) => void) => <label htmlFor={id}>{label}<select id={id} value={v} onChange={(e) => { put(+e.target.value); clink(.5); tap(); }}>{all.map((m) => <option key={m} value={m}>{T(m)}</option>)}</select></label>;
  return <section id="alerts" className="co alerts"><h2>Phone alerts</h2>
    <div className="phone">{list === null ? <p>{say ? say[0] : "Checking this device."}</p>
      : here ? <><p className="on"><b>On for this {nameOf() === "Computer" ? "computer" : nameOf()}.</b></p><div className="acts2"><button id="al-test" className="cta" disabled={busy} onClick={() => { setBusy(true); void ring(here).finally(() => setBusy(false)); }}>Send a test</button><button id="al-off" className="ghost" disabled={busy} onClick={() => void off(here)}>Turn off here</button></div></>
      : can === "install" ? <><p><b>On an iPhone or iPad, alerts work from the Home Screen icon.</b> It takes a minute, once:</p><ol><li>In Safari, tap the Share button, then “Add to Home Screen”.</li><li>Open the new A.S. Coach icon and sign in there.</li><li>Tap Hours, come back to this spot, and turn alerts on.</li></ol></>
      : can === "blocked" ? <p><b>Alerts are blocked for this site on this device.</b> Open the device’s notification settings, find A.S. Coach or this site, allow it, then reload this page.</p>
      : can === "no" ? <p>This browser can’t show alerts. Use your phone, or Chrome on a computer.</p>
      : <><p>Your phone rings when something happens, even with the site closed. Names and times show on the lock screen, never contact details.</p><button id="al-on" className="cta" disabled={busy || !key} onClick={() => void on()}>{busy ? "Turning on" : "Turn on alerts here"}</button></>}
      {list !== null && say && <p role="status" className={say[1] ? "err" : "told"}>{say[0]}</p>}{!real && !say && list !== null && <p className="note">Test copy: alerts only ring from the live site.</p>}
      {others.length > 0 && <ul className="list">{others.map((d) => <li key={d.id}><span><b>{d.name}</b> also gets alerts</span><button className="x" aria-label={`Stop alerts on ${d.name}`} disabled={busy} onClick={() => void off(d.id)}>×</button></li>)}</ul>}</div>
    <div className="about"><Flip id="al-all" on={a.on} set={(v) => set({ ...a, on: v })}>{a.on ? "Alerts are on" : "All alerts are off"}</Flip>
      {a.on && <><h3>Tell me when</h3><div className="kinds">{KINDS.map(([k, n]) => <Flip key={k} id={`al-${k}`} on={!!a[k]} set={(v) => set({ ...a, [k]: v })}>{n}</Flip>)}</div>
        <div className="rules">{quiet && <>{pick("al-from", "Quiet from", a.quietFrom, hour(0, 1410), (n) => set({ ...a, quietFrom: n }))}{pick("al-to", "Quiet until", a.quietTo, hour(300, 720), (n) => set({ ...a, quietTo: n }))}</>}{a.morning && pick("al-at", "Morning list at", a.morningAt, hour(300, 660), (n) => set({ ...a, morningAt: n }))}</div>
        <Flip id="al-quiet" on={quiet} set={(v) => set({ ...a, ...(v ? { quietFrom: 1260, quietTo: 480 } : { quietFrom: 0, quietTo: 0 }) })}>Quiet at night</Flip>{quiet && <p className="note">Alerts wait until quiet time ends, unless the session is less than 12 hours away.</p>}</>}</div></section>;
}
