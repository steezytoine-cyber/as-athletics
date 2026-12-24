"use client";
import { useEffect, useState } from "react";
import { clack, clink, tap, thud } from "@/components/site/sound";
import { ask, first, joinWith, signIn } from "@/lib/clients/browser";
import { BOOKING } from "@/lib/booking/config";
import type { Session } from "@/lib/booking/sessions";
import { clock, longDate } from "@/lib/booking/time";
import History, { type Line } from "./History";
import Locker from "./Locker";
import Plates, { credits } from "./Plates";
import Top from "./Top";
// Two pages, one locker. /join is where a private link lands. /locker is where a client signs in, and what they see once they are in.
type At = "wait" | "invited" | "dead" | "paused" | "out" | "in" | "off" | "down";
export default function Client({ page }: { page: "join" | "locker" }) {
  const [at, setAt] = useState<At>("wait"), [name, setName] = useState(""), [again, setAgain] = useState(false), [fresh, setFresh] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [have, setHave] = useState(false), [token, setToken] = useState(""), [pot, setPot] = useState<{ balance: number; lines: Line[] } | "wait" | "bad">("wait"), [next, setNext] = useState<Session | null | "wait">("wait");
  const look = async () => { const r = await ask<{ ready: boolean; me: { name: string } | null }>("/api/client/session"); if (!r.ok) return setAt("down"); if (r.me) setName(r.me.name); setAt(!r.ready ? "off" : r.me ? "in" : "out"); };
  useEffect(() => { void (async () => {
    if (page === "locker") return look();
    const t = location.hash.slice(1); setToken(t); const r = await ask<{ name: string; again: boolean }>("/api/client/invite", "POST", { token: t });
    if (r.ok) { setName(r.name); setAgain(r.again); setAt("invited"); } else setAt(r.code === "off" ? "off" : r.code === "paused" ? "paused" : r.code === "link" || r.status === 400 ? "dead" : "down");
  })(); }, [page]);
  const count = async () => { setPot("wait"); void ask<{ sessions: Session[] }>("/api/client/sessions").then((r) => setNext(r.ok ? r.sessions.find((s) => (s.state === "booked" || s.state === "asked") && Date.parse(s.endsAt) > Date.now()) ?? null : "wait")); const r = await ask<{ balance: number; lines: Line[] }>("/api/client/credits"); if (r.ok) setPot(r); else if (r.status === 401) { setName(""); setAt("out"); } else setPot("bad"); };
  useEffect(() => { if (at === "in") void count(); }, [at]);
  const swing = () => { setFresh(true); setAt("in"); clack(); tap([24, 40, 60]); setTimeout(thud, 420); };
  const go = async (f: () => ReturnType<typeof signIn>) => {
    setBusy(true); setErr(""); setHave(false); clink(.6); tap(); const r = await f(); setBusy(false);
    if (r.ok) { if (page === "join") history.replaceState(null, "", "/locker"); else await look(); return swing(); }
    if (r.code === "link") return setAt("dead"); if (r.code === "paused") return setAt("paused"); setErr(r.message); setHave(r.code === "have");
  };
  const out = async () => { setBusy(true); const r = await ask("/api/client/session", "DELETE"); setBusy(false); if (!r.ok) return setErr(r.message); setName(""); setFresh(false); setErr(""); setAt("out"); clack(); tap(20); };
  const oops = err && <p className="err" role="alert">{err}</p>;
  return <div className="as bk-page cl-page"><Top links={[["Calendar", "/book"], ["The gym", "/"]]} />
    <main className="bk-main cl-main"><div className="cl-say" aria-live="polite">
      {at === "wait" && <h1>Your locker</h1>}
      {at === "invited" && <><h1>{again ? "New phone" : "This one’s yours"}</h1><p className="lead">{again ? `${first(name)}, set up this phone and you can sign in with it from now on.` : `${first(name)}, Dre saved you a spot. Set up your sign-in and your locker opens.`}</p><button id="join" className="cta" disabled={busy} onClick={() => void go(() => joinWith(token))}>{busy ? "Waiting for your phone" : "Set up Face ID or fingerprint"}</button>{oops}{have && <a className="ghost" href="/locker">Sign in</a>}<p className="note">No password to remember. Your face or fingerprint never leaves your phone, and we never see it.</p></>}
      {at === "dead" && <><h1>Link’s done</h1><p className="lead">This link has run out or was already used. Already set up on this phone? Sign in. If not, ask Dre for a new link.</p><a className="cta" href="/locker">Sign in</a></>}
      {at === "paused" && <><h1>On pause</h1><p className="lead">Your account is on pause. Message Dre to get going again.</p></>}
      {at === "out" && <><h1>Your locker</h1><p className="lead">Sign in with the face, fingerprint or screen lock you set up.</p><button id="signin" className="cta" disabled={busy} onClick={() => void go(signIn)}>{busy ? "Waiting for your phone" : "Open my locker"}</button>{oops}<div className="cl-more"><p><b>New or lost phone?</b> Ask Dre for a fresh link.</p><p><b>Not training with Dre yet?</b> <a href="/request">Ask for a spot</a></p></div></>}
      {at === "in" && <><h1>{fresh ? "You’re in" : `Hey ${first(name)}`}</h1><p className="lead">{fresh ? `Good to have you, ${first(name)}. This is your locker.` : "This is your locker."}</p>
        {next !== "wait" && <section className="nextup" aria-label="Next session">{next ? <><p>{next.state === "asked" ? "Waiting on Dre" : "Next session"}</p><h2>{longDate(next.date)}</h2><p><b>{clock(next.start)} to {clock(next.start + next.minutes)}</b></p></> : <p>No sessions booked yet.</p>}</section>}
        <section className="pot" aria-labelledby="pot-h">{pot === "wait" ? <p className="sub">Counting your credits.</p> : pot === "bad" ? <><p className="err" role="alert">Your credits didn’t load.</p><button id="recount" className="ghost" onClick={() => void count()}>Try again</button></> : <><h2 id="pot-h"><b>{pot.balance}</b> {pot.balance === 1 ? "credit" : "credits"}</h2><Plates have={pot.balance} /><p>{pot.balance ? BOOKING.sessions.map((s) => `${s.minutes} minutes uses ${credits(s.credits)}`).join(", ") + "." : "Dre adds credits once you’ve paid him."}</p>{pot.lines.length > 0 && <details><summary>Credit history</summary><History lines={pot.lines} /></details>}</>}</section>
        <a className="cta" href="/book">Book a session</a>{next && next !== "wait" && <a className="ghost" href="/book#mine">See your sessions</a>}{oops}<button id="signout" className="ghost" disabled={busy} onClick={() => void out()}>Sign out</button></>}
      {at === "off" && <><h1>Your locker</h1><p className="lead">Client accounts aren’t switched on in this copy of the site.</p><a className="cta" href="/book">See the calendar</a></>}
      {at === "down" && <><h1>Your locker</h1><p className="lead" role="alert">This didn’t load. Check your signal, then try again.</p><button id="retry" className="cta" onClick={() => location.reload()}>Try again</button></>}
    </div><div className={`cl-room${busy ? " busy" : ""}`} aria-hidden="true"><Locker big name={at === "invited" || at === "in" ? name : undefined} open={at === "in"} /></div></main></div>;
}
