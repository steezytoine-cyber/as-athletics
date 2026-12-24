"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import History from "@/components/client/History";
import Locker from "@/components/client/Locker";
import Plates, { credits } from "@/components/client/Plates";
import Top from "@/components/client/Top";
import { clack, clink, tap, thud } from "@/components/site/sound";
import { ask, first } from "@/lib/clients/browser";
import type { Client, TrainRequest } from "@/lib/clients/clients";
import type { Credits } from "@/lib/clients/credits";
import Door, { COACH } from "./Door";
// Dre's clients as a wall of lockers. A gold lamp means they are set up. A steel bar across the door means paused.
type View = { is: "add"; request?: TrainRequest } | { is: "credits"; id: string } | { is: "one"; id: string } | { is: "edit"; id: string } | { is: "link"; name: string; contact: string; url: string };
const day = (s: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(s));
const mail = (c: string) => c.includes("@"), dial = (c: string) => c.replace(/[^\d+]/g, "");
export const state = (c: Client) => c.status === "paused" ? "Paused" : c.joined ? "Set up" : c.invite === "waiting" ? "Link sent" : "Link ran out";
const words = (url: string) => `Here is your private link to join A.S. Athletics. It works once and runs out in 7 days: ${url}`;

const WHY = { add: ["Paid Dre", "On the house"], off: ["Added by mistake", "Refunded"] };

/** Add or take off credits. The bar shows what the change does before it is saved. */
function Pot({ c, onDone, onOut, back }: { c: Client; onDone: () => Promise<void>; onOut: () => void; back: () => void }) {
  const [pot, setPot] = useState<Credits | null>(null), [way, setWay] = useState<"add" | "off">("add"), [n, setN] = useState(1), [why, setWhy] = useState(""), [key, setKey] = useState(() => crypto.randomUUID()), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [told, setTold] = useState("");
  const load = useCallback(async () => { const r = await ask<Credits>(`/api/coach/clients/${c.id}/credits`); if (r.ok) setPot(r); else if (r.status === 401) onOut(); else setErr(r.message); }, [c.id, onOut]);
  useEffect(() => { void load(); }, [load]);
  const have = pot?.balance ?? 0, most = way === "add" ? 100 : Math.min(100, have), pick = (x: number) => { setN(Math.max(1, Math.min(most || 1, Math.round(x) || 1))); setTold(""); clink(.6); tap(); };
  const turn = (w: "add" | "off") => { setWay(w); setN(1); setWhy(""); setErr(""); setTold(""); clack(); tap(); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(""); setTold(""); const r = await ask<{ balance: number }>(`/api/coach/clients/${c.id}/credits`, "POST", { key, amount: way === "add" ? n : -n, reason: why });
    if (r.ok) { setTold(`${way === "add" ? "Added" : "Took off"} ${credits(n)}. ${first(c.name)} now has ${r.balance}.`); setKey(crypto.randomUUID()); setWay("add"); setN(1); setWhy(""); thud(); clack(); tap([24, 30, 40]); await Promise.all([load(), onDone()]); }
    else if (r.status === 401) onOut(); else { setErr(r.message); if (r.status) { setKey(crypto.randomUUID()); await load(); } } // no answer at all: keep the key, so trying again can’t count twice
    setBusy(false);
  };
  return <><h2 id="dt">{first(c.name)}’s credits</h2>{!pot ? <p>{err || "Counting."}</p> : <><p className="have"><b>{have}</b> now, <em>{way === "add" ? have + n : Math.max(0, have - n)}</em> after this</p><Plates have={have} go={way === "off" && have ? n : 0} add={way === "add" ? n : 0} />
    <form className="slate" onSubmit={(e) => void save(e)}><div className="tabs" role="group" aria-label="Add or take off"><button type="button" id="way-add" aria-pressed={way === "add"} onClick={() => turn("add")}>Add</button><button type="button" id="way-off" aria-pressed={way === "off"} disabled={!have} onClick={() => turn("off")}>Take off</button></div>
      <div className="count"><button type="button" id="less" aria-label="One less" disabled={n <= 1} onClick={() => pick(n - 1)}>−</button><label htmlFor="howmany"><span className="sr">How many credits</span><input id="howmany" type="number" inputMode="numeric" min={1} max={most || 1} value={n} onChange={(e) => pick(+e.target.value)} /></label><button type="button" id="more" aria-label="One more" disabled={n >= most} onClick={() => pick(n + 1)}>+</button></div>
      <div><label htmlFor="why">Reason <small>{first(c.name)} sees this too</small><input id="why" value={why} maxLength={120} autoComplete="off" required onChange={(e) => setWhy(e.target.value)} /></label><div className="quick">{WHY[way].map((w) => <button key={w} type="button" className="ghost" onClick={() => { setWhy(w); tap(); }}>{w}</button>)}</div></div>
      {err && <p className="err" role="alert">{err}</p>}{told && <p role="status" className="told">{told}</p>}<div className="acts2"><button id="move" className="cta" disabled={busy}>{busy ? "Saving" : `${way === "add" ? "Add" : "Take off"} ${credits(n)}`}</button><button type="button" id="back" className="ghost" onClick={back}>Back</button></div></form>
    {pot.lines.length > 0 && <details><summary>History</summary><History lines={pot.lines} /></details>}</>}</>;
}

export default function Clients() {
  const [mode, setMode] = useState<"" | "locked" | "live" | "off" | "down">(""), [list, setList] = useState<Client[]>([]), [reqs, setReqs] = useState<TrainRequest[]>([]), [view, setView] = useState<View | null>(null), [find, setFind] = useState("");
  const [name, setName] = useState(""), [contact, setContact] = useState(""), [newId, setNewId] = useState(""), [sure, setSure] = useState<"" | "link" | "pause">(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [told, setTold] = useState(""), box = useRef<HTMLDialogElement>(null);
  const load = useCallback(async () => { const r = await ask<{ clients: Client[]; requests: TrainRequest[] }>("/api/coach/clients"); if (!r.ok) return setMode(r.status === 401 ? "locked" : "down"); setList(r.clients); setReqs(r.requests); setMode("live"); }, []);
  useEffect(() => { void (async () => { const r = await ask<{ ready: boolean; signedIn: boolean }>("/api/coach/session"); if (!r.ok) setMode("down"); else if (!r.ready) setMode("off"); else if (r.signedIn) await load(); else setMode("locked"); })(); }, [load]);
  useEffect(() => { const d = box.current; if (view && d && !d.open) d.showModal(); if (!view && d?.open) d.close(); }, [view]);
  const show = (v: View | null) => { setView(v); setSure(""); setErr(""); setTold(""); };
  const add = (request?: TrainRequest) => { setName(request?.name ?? ""); setContact(request?.contact ?? ""); setNewId(crypto.randomUUID()); show({ is: "add", request }); clink(); tap(); };
  /** Runs one change, then reloads the wall so it always shows what is really saved. */
  const run = async <T,>(url: string, method: string, body?: object) => { setBusy(true); setErr(""); const r = await ask<T>(url, method, body); if (r.ok) await load(); else { if (r.status === 401) { show(null); setMode("locked"); } setErr(r.message); } setBusy(false); return r.ok ? r : null; };
  const link = (c: { name: string; contact: string }, token: string) => { show({ is: "link", name: c.name, contact: c.contact, url: `${location.origin}/join#${token}` }); thud(); clack(); tap([24, 30, 40]); };
  const save = async (e: React.FormEvent) => { e.preventDefault(); if (view?.is === "add") { const r = await run<{ token: string }>("/api/coach/clients", "POST", { id: newId, name, contact, request: view.request?.id }); if (r) link({ name: name.trim(), contact: contact.trim() }, r.token); } else if (view?.is === "edit" && await run(`/api/coach/clients/${view.id}`, "PATCH", { name, contact })) { show({ is: "one", id: view.id }); clack(); } };
  const invite = async (c: Client, lock: boolean) => { const r = await run<{ token: string }>(`/api/coach/clients/${c.id}/invite`, "POST", { lock }); if (r) link(c, r.token); };
  const pause = async (c: Client, status: Client["status"]) => { if (await run(`/api/coach/clients/${c.id}`, "PATCH", { status })) { setSure(""); setTold(status === "paused" ? "Paused. They’re signed out everywhere." : "Back on. They can sign in again."); thud(); tap([20, 30]); } };
  const copy = async (url: string) => { try { await navigator.clipboard.writeText(url); setTold("Link copied."); } catch { setTold("Couldn’t copy. Press and hold the link to copy it yourself."); } clink(); tap(); };
  const lockOut = useCallback(() => { setView(null); setMode("locked"); }, []);
  const c = view && "id" in view ? list.find((x) => x.id === view.id) : undefined, wall = list.filter((x) => `${x.name} ${x.contact}`.toLowerCase().includes(find.trim().toLowerCase())), set = list.filter((x) => x.joined && x.status === "active").length;

  return <div className="as bk-page co-page cl-page"><Top links={COACH} here="/coach/clients" /><main className="bk-main">
    <div className="bk-top"><h1>Your clients</h1>{mode === "live" && <button id="add" className="cta" onClick={() => add()}>Add a client</button>}</div>
    {mode === "" && <p className="tell">Loading your clients.</p>}{mode === "locked" && <Door onIn={load} />}
    {mode === "off" && <p className="tell">Client accounts aren’t switched on in this copy of the site. Use the live site to add real clients.</p>}
    {mode === "down" && <div className="oops" role="alert"><p>Your clients didn’t load.</p><button id="retry" className="cta" onClick={() => location.reload()}>Try again</button></div>}
    {mode === "live" && <>
      {reqs.length > 0 && <section className="co asks"><h2>{reqs.length === 1 ? "1 wants to train" : `${reqs.length} want to train`}</h2><ul>{reqs.map((r) => <li key={r.id}><div><b>{r.name}</b><a href={mail(r.contact) ? `mailto:${r.contact}` : `tel:${dial(r.contact)}`}>{r.contact}</a>{r.note && <p>{r.note}</p>}<small>Asked {day(r.at)}</small></div><div className="acts2"><button className="cta" id={`take-${r.id}`} onClick={() => add(r)}>Add them</button><button className="ghost" id={`pass-${r.id}`} disabled={busy} onClick={() => void run(`/api/coach/requests/${r.id}`, "DELETE").then((x) => { if (x) { clack(); tap(); } })}>Clear it</button></div></li>)}</ul>{err && !view && <p className="err" role="alert">{err}</p>}</section>}
      <section className="co"><div className="wallhead"><p className="sub">{list.length ? `${list.length} client${list.length === 1 ? "" : "s"}, ${set} set up. Tap a locker to open it.` : "Nobody in yet. Add your first client and you’ll get a private link to text them."}</p>{list.length > 12 && <label htmlFor="find">Find someone<input id="find" type="search" value={find} onChange={(e) => setFind(e.target.value)} /></label>}</div>
        <ul className="lockers">{wall.map((x, i) => <li key={x.id} style={{ "--n": Math.min(i, 20) } as React.CSSProperties}><button id={`c-${x.id}`} className={`unit ${x.status === "paused" ? "paused" : x.joined ? "set" : x.invite}`} aria-label={`${x.name}. ${state(x)}. ${credits(x.credits)}`} onClick={() => { show({ is: "one", id: x.id }); clack(); tap(); }}><Locker name={x.name} look={i % 3 === 1 ? "b" : "a"} open={c?.id === x.id}><i className="lamp" /><em>{state(x)}<small>{credits(x.credits)}</small></em>{x.status === "paused" && <i className="barred" />}</Locker></button></li>)}
          {!find && <li style={{ "--n": Math.min(wall.length, 20) } as React.CSSProperties}><button id="empty" className="unit empty" aria-label="Add a client" onClick={() => add()}><span className="locker"><span className="hollow" /><b>+</b></span></button></li>}</ul>
        {find && !wall.length && <p className="tell">Nobody matches “{find}”.</p>}</section></>}
  </main>
  <dialog ref={box} aria-labelledby="dt" onClose={() => show(null)} onClick={(e) => { if (e.target === e.currentTarget && view?.is !== "link") show(null); }}>{view && <div className="card">
    {(view.is === "add" || view.is === "edit") && <form className="slate" onSubmit={(e) => void save(e)}><h2 id="dt">{view.is === "add" ? "New client" : "Edit details"}</h2><label htmlFor="cn">Name<input id="cn" value={name} maxLength={60} autoComplete="off" required onChange={(e) => setName(e.target.value)} /></label><label htmlFor="cc">Phone number or email<input id="cc" value={contact} maxLength={120} autoComplete="off" required onChange={(e) => setContact(e.target.value)} /></label>{err && <p className="err" role="alert">{err}</p>}<div className="acts2"><button id="save" className="cta" disabled={busy}>{busy ? "Saving" : view.is === "add" ? "Add and get their link" : "Save"}</button><button type="button" className="ghost" id="cancel" onClick={() => show(view.is === "edit" ? { is: "one", id: view.id } : null)}>Cancel</button></div></form>}
    {view.is === "link" && <><h2 id="dt">{first(view.name)}’s link</h2><p>Send this to {first(view.name)}. It works once and runs out in 7 days.</p><code className="url">{view.url}</code><div className="acts2"><a className="cta" id="text" href={mail(view.contact) ? `mailto:${view.contact}?subject=${encodeURIComponent("Your A.S. Athletics link")}&body=${encodeURIComponent(words(view.url))}` : `sms:${dial(view.contact)}?&body=${encodeURIComponent(words(view.url))}`}>{mail(view.contact) ? "Email it" : "Text it"}</a><button id="copy" className="ghost" onClick={() => void copy(view.url)}>Copy link</button><button id="done" className="ghost" onClick={() => show(null)}>Done</button></div>{told && <p role="status" className="told">{told}</p>}<p className="note">For safety this link is only shown now. If it gets lost, open their locker and make a new one.</p></>}
    {view.is === "credits" && c && <Pot c={c} onDone={load} onOut={lockOut} back={() => show({ is: "one", id: c.id })} />}
    {view.is === "one" && c && <><h2 id="dt">{c.name}</h2><dl><div><dt>Contact</dt><dd><a href={mail(c.contact) ? `mailto:${c.contact}` : `tel:${dial(c.contact)}`}>{c.contact}</a></dd></div><div><dt>Account</dt><dd>{state(c)}<small>{c.status === "paused" ? "They can’t sign in until you unpause them." : c.invite === "waiting" && c.inviteEnds ? `${c.joined ? "A new link is out too. It" : "Waiting for them to open it. The link"} runs out ${day(c.inviteEnds)}.` : c.joined ? `Last signed in ${c.lastSeen ? day(c.lastSeen) : "a while ago"}.` : "They never used their link. Make a new one."}</small></dd></div><div><dt>Credits</dt><dd>{c.credits}</dd></div></dl>
      {sure === "link" ? <div className="ask2"><p><b>Is their old phone lost or stolen?</b> Locking it signs it out right away and it can’t get back in.</p><div className="acts2"><button id="lost" className="cta" disabled={busy} onClick={() => void invite(c, true)}>Yes, lock the old one</button><button id="another" className="ghost" disabled={busy} onClick={() => void invite(c, false)}>No, just adding a phone</button></div></div>
        : sure === "pause" ? <div className="ask2"><p><b>Pause {first(c.name)}?</b> They’ll be signed out and can’t sign in. Nothing is deleted, and you can undo it any time.</p><div className="acts2"><button id="pause-yes" className="cta" disabled={busy} onClick={() => void pause(c, "paused")}>Pause them</button><button id="pause-no" className="ghost" onClick={() => setSure("")}>Never mind</button></div></div>
          : <div className="acts2">{c.status === "paused" ? <button id="unpause" className="cta" disabled={busy} onClick={() => void pause(c, "active")}>Unpause</button> : <button id="credits" className="cta" onClick={() => { show({ is: "credits", id: c.id }); clink(); tap(); }}>Credits</button>}{c.status === "paused" ? <button id="credits" className="ghost" onClick={() => { show({ is: "credits", id: c.id }); clink(); tap(); }}>Credits</button> : <button id="relink" className="ghost" disabled={busy} onClick={() => { if (c.joined) { setSure("link"); setTold(""); tap(); } else void invite(c, false); }}>New link</button>}<button id="edit" className="ghost" onClick={() => { setName(c.name); setContact(c.contact); show({ is: "edit", id: c.id }); }}>Edit</button>{c.status === "active" && <button id="pause" className="ghost" onClick={() => { setSure("pause"); setTold(""); tap(); }}>Pause</button>}<button id="close" className="ghost" onClick={() => show(null)}>Close</button></div>}
      {err && <p className="err" role="alert">{err}</p>}{told && <p role="status" className="told">{told}</p>}</>}
  </div>}</dialog></div>;
}
