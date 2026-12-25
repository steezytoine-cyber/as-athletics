"use client";
import { useState } from "react";
import PhoneAlerts from "@/components/site/PhoneAlerts";
import Flip from "@/components/coach/Flip";
import { usePhone } from "@/lib/alerts/browser";
import type { Choices } from "@/lib/alerts/rules";
import { ask } from "@/lib/clients/browser";
export const MINE = "/api/client/alerts";
const KINDS: [keyof Choices, string][] = [["reminders", "Remind me before I train"], ["changes", "Dre books, answers or cancels"], ["credits", "My credits change or run out"]];
/** In the locker: this phone's alerts, and what they are about. Each switch saves by itself. */
export default function Alerts() {
  const [c, setC] = useState<Choices | null>(null), [offers, setOffers] = useState<Choices | null>(null), [err, setErr] = useState("");
  const p = usePhone<{ choices: Choices; offers: Choices }>(MINE, (r) => { setC(r.choices); setOffers(r.offers); }), some = offers && KINDS.filter(([k]) => offers[k]);
  const put = async (x: Choices) => { const was = c; setC(x); setErr(""); const r = await ask(MINE, "PATCH", x); if (!r.ok) { setC(was); setErr(r.message); } };
  if (some && !some.length) return null; // Dre has them all off, so there is nothing to sign up for
  return <section className="pings" id="alerts" aria-labelledby="al-h"><div><h2 id="al-h">Alerts</h2><PhoneAlerts p={p} id="al" app="A.S. Athletics" back="Scroll down to this spot and turn alerts on." pitch="Get a reminder before you train, and hear it first when Dre changes something. Works with the site closed." /></div>
    {c && some && !!p.list?.length && <div className="about"><h3>Tell me about</h3><div className="kinds">{some.map(([k, n]) => <Flip key={k} id={`al-${k}`} on={c[k]} set={(v) => void put({ ...c, [k]: v })}>{n}</Flip>)}</div>{err && <p className="err" role="alert">{err}</p>}</div>}</section>;
}
