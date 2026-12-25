"use client";
import PhoneAlerts from "@/components/site/PhoneAlerts";
import { clink, tap } from "@/components/site/sound";
import { usePhone } from "@/lib/alerts/browser";
import type { Settings } from "@/lib/booking/settings";
import { clock } from "@/lib/booking/time";
import Flip from "./Flip";
type A = Settings["alerts"];
type C = A["clients"];
export const HERE = "/api/coach/alerts";
const KINDS: [keyof A, string][] = [["booked", "Someone books"], ["asked", "Someone needs my yes"], ["cancelled", "Someone cancels"], ["spot", "Someone new asks for a spot"], ["morning", "My sessions each morning"]];
const THEIRS: [keyof C, string][] = [["changes", "I book, answer or cancel"], ["credits", "Credits added, or none left"], ["first", "First reminder, while cancelling is free"], ["soon", "Last reminder, right before"]];
const T = (m: number) => m === 0 ? "Midnight" : m === 720 ? "Noon" : clock(m), hrs = (n: number) => `${n} hour${n === 1 ? "" : "s"}`, half = (from: number, to: number) => Array.from({ length: (to - from) / 30 + 1 }, (_, i) => from + i * 30);
/** Which phones ring, and what about. The switches save with the rest of the page; turning a phone on or off is instant. */
export default function Alerts({ a, set, cancelHours, onCount }: { a: A; set: (x: A) => void; cancelHours: number; onCount: (n: number) => void }) {
  const p = usePhone(HERE, (r) => onCount(r.devices.length)), c = a.clients, theirs = (x: Partial<C>) => set({ ...a, clients: { ...c, ...x } }), quiet = a.quietFrom !== a.quietTo;
  const pick = (id: string, label: string, v: number, all: number[], say: (n: number) => string, put: (n: number) => void) => <label htmlFor={id}>{label}<select id={id} value={v} onChange={(e) => { put(+e.target.value); clink(.5); tap(); }}>{all.map((m) => <option key={m} value={m}>{say(m)}</option>)}</select></label>;
  return <section id="alerts" className="co alerts"><h2>Phone alerts</h2>
    <div className="mine"><PhoneAlerts p={p} id="al" app="A.S. Coach" back="Tap Hours, come back to this spot, and turn alerts on." pitch="Your phone rings when something happens, even with the site closed. Names and times show on the lock screen, never contact details." />
      <div className="about"><Flip id="al-all" on={a.on} set={(v) => set({ ...a, on: v })}>{a.on ? "Alerts are on" : "All alerts are off, for clients too"}</Flip>
        {a.on && <><Flip id="al-quiet" on={quiet} set={(v) => set({ ...a, ...(v ? { quietFrom: 1260, quietTo: 480 } : { quietFrom: 0, quietTo: 0 }) })}>Quiet at night, for everyone</Flip>
          {quiet && <><div className="rules">{pick("al-from", "Quiet from", a.quietFrom, half(0, 1410), T, (n) => set({ ...a, quietFrom: n }))}{pick("al-to", "Quiet until", a.quietTo, half(300, 720), T, (n) => set({ ...a, quietTo: n }))}</div><p className="note">Alerts wait until quiet time ends, unless the session is less than 12 hours away.</p></>}</>}</div></div>
    {a.on && <div className="about"><h3>Tell me when</h3><div className="kinds">{KINDS.map(([k, n]) => <Flip key={k} id={`al-${k}`} on={!!a[k]} set={(v) => set({ ...a, [k]: v })}>{n}</Flip>)}</div>
      {a.morning && <div className="rules">{pick("al-at", "Morning list at", a.morningAt, half(300, 660), T, (n) => set({ ...a, morningAt: n }))}</div>}
      <h3>Tell clients when</h3><p className="note">Only clients who turn alerts on in their locker get these.</p><div className="kinds">{THEIRS.map(([k, n]) => <Flip key={k} id={`cl-${k}`} on={!!c[k]} set={(v) => theirs({ [k]: v })}>{n}</Flip>)}</div>
      {(c.first || c.soon) && <div className="rules">{c.first && cancelHours > 0 && pick("cl-firstat", "First reminder", c.firstHours, [1, 2, 3, 6, 12, 24], (n) => `${hrs(cancelHours + n)} before`, (n) => theirs({ firstHours: n }))}{c.soon && pick("cl-soonat", "Last reminder", c.soonHours, [1, 2, 3, 4, 6], (n) => `${hrs(n)} before`, (n) => theirs({ soonHours: n }))}</div>}
      {quiet && (c.first || c.soon) && <p className="note">A reminder that would land in quiet time goes out before it starts.</p>}</div>}</section>;
}
