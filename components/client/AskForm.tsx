"use client";
import { useEffect, useState } from "react";
import { wanted } from "@/components/site/content";
import { clack, tap, thud } from "@/components/site/sound";
import { ask } from "@/lib/clients/browser";
import Top from "./Top";
export default function AskForm() {
  const [name, setName] = useState(""), [contact, setContact] = useState(""), [note, setNote] = useState(""), [site, setSite] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(false), [id] = useState(() => crypto.randomUUID());
  useEffect(() => { const w = wanted(new URLSearchParams(location.search).get("for")); if (w) setNote((n) => n || w); }, []);
  const send = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); const r = await ask("/api/request", "POST", { id, name, contact, note, site }); setBusy(false); if (r.ok) { setDone(true); thud(); clack(); tap([24, 30, 40]); scrollTo(0, 0); } else setErr(r.message); };
  return <div className="as bk-page cl-page"><Top links={[["Your locker", "/locker"], ["The gym", "/"]]} />
    <main className="bk-main cl-main ask">{done ? <div className="cl-say" role="status"><h1>Sent to Dre</h1><p className="lead">He’ll reach out at {contact.trim()}. If he has a spot for you, he’ll send your own private link.</p><a className="cta" href="/">Back to the gym</a></div>
      : <div className="cl-say"><h1>Ask for a spot</h1><p className="lead">Dre trains one person at a time, so he picks up new clients himself. Tell him who you are and he’ll get back to you.</p></div>}
      {!done && <form className="slate" onSubmit={(e) => void send(e)}>
        <label htmlFor="rn">Your name<input id="rn" value={name} maxLength={60} autoComplete="name" required onChange={(e) => setName(e.target.value)} /></label>
        <label htmlFor="rc">Phone number or email<input id="rc" value={contact} maxLength={120} autoComplete="tel" required onChange={(e) => setContact(e.target.value)} /></label>
        <label htmlFor="rt">What are you after? <small>optional</small><textarea id="rt" rows={3} value={note} maxLength={500} aria-describedby="rt-h" onChange={(e) => setNote(e.target.value)} /></label><p className="note" id="rt-h">A goal, or days that suit you. Please leave out health details. You can tell Dre those in person.</p>
        <label className="trap" aria-hidden="true">Leave this empty<input tabIndex={-1} autoComplete="off" value={site} onChange={(e) => setSite(e.target.value)} /></label>
        {err && <p className="err" role="alert">{err}</p>}<button id="send" className="cta" disabled={busy}>{busy ? "Sending" : "Send to Dre"}</button><p className="note">Only Dre sees this.</p></form>}
    </main></div>;
}
