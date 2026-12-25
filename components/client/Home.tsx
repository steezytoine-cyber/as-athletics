"use client";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { PROGRAMS } from "@/components/site/content";
import { clack, clink, tap, thud } from "@/components/site/sound";
import { BOOKING } from "@/lib/booking/config";
import type { Home as Data, Session } from "@/lib/booking/sessions";
import { addDays, clock, longDate, toInstant } from "@/lib/booking/time";
import { ask } from "@/lib/clients/browser";
import Alerts from "./Alerts";
import History from "./History";
import { ended, plural, span, sureText, uses } from "./mine";
import Plates, { credits } from "./Plates";
// A client's home: what hangs in the locker, and the floor below it. Everything drawn here is theirs and real.
const say = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(new Date(`${d}T00:00:00Z`));
const short = (d: string) => say(d, { month: "short", day: "numeric" }), dayShort = (d: string) => say(d, { weekday: "short", month: "short", day: "numeric" });
const training = (s: Session) => PROGRAMS.find((p) => p.pic === s.program)?.name ?? "Training", at = (n: number) => ({ "--i": n, "--n": n }) as CSSProperties;
const away = (d: string, today: string) => { const n = Math.round((Date.parse(d) - Date.parse(today)) / 864e5); return n <= 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`; };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches, go = (id: string) => { clink(.6); tap(); document.getElementById(id)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }); };
const SEEN = "as-seen-dropped", seen = (): string[] => { try { const x = JSON.parse(localStorage.getItem(SEEN) || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };
export type HomeState = ReturnType<typeof useHome>;
export function useHome(on: boolean, onOut: () => void) {
  const [data, setData] = useState<Data | null>(null), [bad, setBad] = useState(false), [one, setOne] = useState<Session | null>(null), last = useRef(0);
  const load = useCallback(async () => { last.current = Date.now(); setBad(false); const r = await ask<Data>("/api/client/home"); if (r.ok) setData(r); else if (r.status === 401) { setData(null); onOut(); } else setBad(true); }, [onOut]);
  useEffect(() => { if (on) void load(); else { setData(null); setOne(null); } }, [on, load]);
  // a phone tab can sit open for days, so it catches up when they come back to it
  useEffect(() => { if (!on) return; const back = () => { if (document.visibilityState === "visible" && Date.now() - last.current > 60000) void load(); }; document.addEventListener("visibilitychange", back); return () => document.removeEventListener("visibilitychange", back); }, [on, load]);
  const coming = data?.sessions.filter((s) => (s.state === "booked" || s.state === "asked") && Date.parse(s.endsAt) > Date.now()) ?? [];
  return { data, bad, load, one, setOne, coming, next: coming[0] as Session | undefined };
}
/** Hanging in the locker: the next session on the shelf, their credits on the rod. Shortcuts for a finger or a mouse; the same things are in the page as text and buttons. */
export function Kept({ h }: { h: HomeState }) {
  const { data, next } = h; if (!data) return null; const n = Math.min(data.balance, 10);
  return <span className="kept">
    {next ? <button key={next.id} type="button" tabIndex={-1} className="tile day on" onClick={() => { h.setOne(next); thud(); tap(20); }}><i className="sb" /><i className="sl" /><i className="sr" /><span className="face"><small>{say(next.date, { weekday: "short" })}</small><b>{+next.date.slice(8)}</b><small>{clock(next.start)}</small></span></button>
      : <a tabIndex={-1} className="tile day" href="/book"><i className="sb" /><i className="sl" /><i className="sr" /><span className="face f1"><b>+</b><small>Book one</small></span></a>}
    <button type="button" tabIndex={-1} className="hung" onClick={() => go("credits")}>{Array.from({ length: n }, (_, i) => <i key={i} style={at(i)} />)}<em><b>{data.balance}</b></em></button></span>;
}
/** The card riveted inside the door. One stamp for each of the last twelve sessions they trained. */
export function Card({ data, name }: { data: Data | null; name: string }) {
  return <button type="button" tabIndex={-1} className="tcard" onClick={() => go("work")}><b className="tc-h">Training card</b><span className="tc-n">{name}</span>
    <span className="tc-g">{Array.from({ length: 12 }, (_, i) => { const d = data?.last[i]; return <span key={i} style={at(i)}>{d && <i className={`s${i % 5}`}><small>{say(d, { month: "short" })}</small>{+d.slice(8)}</i>}</span>; })}</span>
    <span className="tc-f">{data ? data.total ? `${plural(data.total, "session")} done` : "First stamp goes here" : ""}</span></button>;
}
/** Beside the locker: what's next, and the two things people come here to do. */
export function Ahead({ h }: { h: HomeState }) {
  const { data, next } = h, [gone, setGone] = useState<string[]>([]), [here, setHere] = useState(""); useEffect(() => { setGone(seen()); setHere(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); }, []);
  if (!data) return h.bad ? <div className="nextup"><p className="err" role="alert">Your sessions and credits didn’t load.</p><button id="recount" className="cta" onClick={() => void h.load()}>Try again</button></div> : <div className="nextup"><p className="sub">Getting your things out.</p></div>;
  const lost = data.dropped.filter((s) => !gone.includes(s.id)), back = lost.reduce((n, s) => n + (s.back ? s.credits : 0), 0), did = lost.every((s) => s.state === "cancelled") ? "Dre cancelled" : "Dre can’t make", running = !!next && Date.parse(next.startsAt) <= Date.now();
  const local = next && here && toInstant(next.date, next.start, data.timeZone).toLocaleTimeString("en-US") !== toInstant(next.date, next.start, here).toLocaleTimeString("en-US") ? new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }).format(new Date(next.startsAt)) : "";
  return <>
    {lost.length > 0 && <div className="tell dropped" role="status"><p><b>{lost.length === 1 ? `${did} ${dayShort(lost[0].date)}, ${clock(lost[0].start)}.` : `${did} ${lost.length} of your sessions: ${lost.slice(0, 4).map((s) => short(s.date)).join(", ")}${lost.length > 4 ? ` and ${lost.length - 4} more` : ""}.`}</b>{back > 0 && ` Your ${credits(back)} ${back === 1 ? "is" : "are"} back.`}</p><button id="gotit" onClick={() => { const all = [...new Set([...data.dropped.map((s) => s.id), ...gone])].slice(0, 100); setGone(all); try { localStorage.setItem(SEEN, JSON.stringify(all)); } catch { /* storage is off, it just shows again */ } clink(.6); tap(); }}>Got it</button></div>}
    <section className="nextup" aria-label="Next session">{next ? <><p className="when">{running ? "On now" : away(next.date, data.today)}{next.state === "asked" && <em>Waiting on Dre</em>}</p><h2>{longDate(next.date)}</h2><p><b>{span(next.start, next.minutes)}</b>{local && ` (${local} where you are)`}</p><p>{training(next)}. {data.place || "Dre will confirm the spot with you."}</p>
      <div className="sure"><a id="next-ics" href={`/api/client/sessions/${next.id}/calendar`}>Add to calendar</a>{!running && <button id="next-more" onClick={() => { h.setOne(next); clink(.6); tap(); }}>Can’t make it?</button>}<button id="remind" onClick={() => go("alerts")}>Remind me</button></div></>
      : <><h2>Nothing booked</h2><p>{data.balance ? "Your credits are on the bar. Pick a time and put them to work." : "Get your credits from Dre, then pick a time."}</p></>}</section>
    <div className="cl-go"><a id="book" className="cta" href="/book">Book a session</a><a id="have" href="#credits" onClick={(e) => { e.preventDefault(); go("credits"); }}><b>{data.balance}</b> {data.balance === 1 ? "credit" : "credits"} left</a></div></>;
}
/** Below the locker: everything coming up, the credits, and the work put in. */
export function Floor({ h, busyOut, onSignOut, oops }: { h: HomeState; busyOut: boolean; onSignOut: () => void; oops: React.ReactNode }) {
  const { data, coming, one, setOne } = h, [all, setAll] = useState(false), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [told, setTold] = useState(""), dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (one && d && !d.open) { setSure(false); setErr(""); setTold(""); d.showModal(); } }, [one]);
  const [wide] = useState(() => typeof innerWidth !== "undefined" && innerWidth > 900);
  if (!data) return null;
  const past = data.sessions.filter((s) => !coming.some((x) => x.id === s.id)).reverse(), held = coming.reduce((n, s) => n + s.credits, 0), hours = Math.floor(data.balance / 2), show = all ? coming : coming.slice(0, 6), live = !!one && Date.parse(one.startsAt) > Date.now(), used = !!one && uses(one);
  const cancel = async () => { if (!one) return; setBusy(true); setErr(""); const r = await ask<{ session: Session; balance: number }>(`/api/client/sessions/${one.id}`, "DELETE", { expect: used ? "used" : "back" }); setBusy(false);
    if (!r.ok) { setErr(r.message); if (r.status === 401) { dlg.current?.close(); void h.load(); } else if (r.status) void h.load(); return; }
    setOne(r.session); setSure(false); setTold(`Cancelled.${r.session.credits ? r.session.back ? ` ${credits(r.session.credits)} back on your bar.` : ` ${credits(r.session.credits)} used.` : ""}`); clack(); tap(20); void h.load(); };
  const free = one && one.cancelHours > 0 ? new Date(Date.parse(one.startsAt) - one.cancelHours * 36e5) : null, most = Math.max(1, ...data.weeks.map((w) => w.n)), twelve = data.weeks.reduce((n, w) => n + w.n, 0);
  return <><div className="bk-floor cl-floor">
    <section className="tower" id="coming" aria-labelledby="coming-h"><h2 id="coming-h">Coming up</h2><p className="sub">{coming.length ? `${plural(coming.length, "session")} on the stack. Tap one to change it.` : "Your booked sessions stack up here."}</p>
      <div className={`rig${coming.length ? "" : " idle"}`}><i className="rod a" /><i className="rod b" /><ol>{!coming.length ? Array.from({ length: 4 }, (_, i) => <li key={i} className="slab blank" />) : show.map((s, i) => { const m = s.date.slice(0, 7), head = (!i || show[i - 1].date.slice(0, 7) !== m) && say(s.date, { month: "long" }); return <li key={s.id} className={i ? "" : "on"} style={at(i)}>{head && <h3>{head}</h3>}<button id={`s-${s.ref}`} className="slab" onClick={() => { setOne(s); clack(); clink(.6); tap([12, 30, 26]); }}><b>{dayShort(s.date)}</b><span>{clock(s.start)}, {s.minutes} min{s.state === "asked" && <em> Waiting on Dre</em>}</span>{!i && <i className="peg" />}</button></li>; })}</ol></div>
      {(coming.length > 6 || coming.length > 1) && <div className="sure more">{coming.length > 6 && <button id="every" aria-expanded={all} onClick={() => { setAll(!all); clink(.6); tap(); }}>{all ? "Show fewer" : `Show all ${coming.length}`}</button>}<a id="ics-all" href="/api/client/sessions/calendar">Add them all to my calendar</a></div>}</section>
    <section className="pot" id="credits" aria-labelledby="pot-h"><h2 id="pot-h"><b>{data.balance}</b> {data.balance === 1 ? "credit" : "credits"}</h2><Plates have={data.balance} />
      <p className="does">{!data.balance ? "Dre adds credits once you’ve paid him." : data.balance === 1 ? "Enough for one 30 minute session." : `Enough for ${plural(hours, "session")} of 60 minutes${data.balance % 2 ? ", and one of 30" : ""}.`}</p>{held > 0 && <p>{plural(held, "more credit")} {held === 1 ? "is" : "are"} already on the {coming.length === 1 ? "session" : "sessions"} you booked.</p>}
      <p className="note">{BOOKING.sessions.map((s) => `${s.minutes} minutes uses ${credits(s.credits)}`).join(", ")}.</p>{data.lines.length > 0 && <details open={wide}><summary>Credit history</summary><History lines={data.lines} /></details>}</section></div>
    <section className="work" id="work" aria-labelledby="work-h"><div className="put"><h2 id="work-h"><b>{data.total}</b> {data.total === 1 ? "session" : "sessions"} done</h2><p>{data.total ? twelve ? `${twelve === data.total ? data.total === 1 ? "It was" : "All of them" : `${twelve} of them`} in the last 12 weeks.` : "None in the last 12 weeks. Get back in here." : "Your first one goes on the board as soon as it’s done."}</p>
        {past.length > 0 && <details open={wide}><summary>Past sessions</summary><ol>{past.map((s) => <li key={s.id}><span>{dayShort(s.date)}, {clock(s.start)}<small>{training(s)}, {s.minutes} minutes</small></span><b>{ended(s)}</b></li>)}</ol></details>}</div>
      <div className="weeks"><div className="scene"><div className="lean"><ol className="board">{data.weeks.map((w, i) => { const now = i === data.weeks.length - 1; return <li key={w.from} className={`day${w.n ? now ? " on" : "" : " off"}`} style={{ "--d": `${w.n ? 10 + 34 * w.n / most : 0}px`, "--n": i } as CSSProperties}>{w.n > 0 && <><i className="sb" /><i className="sl" /><i className="sr" /></>}<span className={`face f${(i * 5) % 3}`}><b><span className="sr">{`Week of ${longDate(w.from)}, `}</span>{w.n}</b><small>{now ? "Now" : short(w.from)}</small></span></li>; })}</ol></div></div><p className="key">Each block is a week. The taller it is, the more you trained.</p></div></section>
    <Alerts />
    <footer className="cl-out">{oops}<button id="signout" className="ghost" disabled={busyOut} onClick={onSignOut}>Sign out</button></footer>
    <dialog ref={dlg} aria-labelledby="one-h" onClose={() => { setOne(null); }} onClick={(e) => { if (e.target === dlg.current && !busy) dlg.current?.close(); }}>{one && <div className="card"><h2 id="one-h">{dayShort(one.date)}</h2>
      <dl><div><dt>When</dt><dd>{longDate(one.date)}<br />{span(one.start, one.minutes)}</dd></div><div><dt>Training</dt><dd>{training(one)}, {one.minutes} minutes</dd></div><div><dt>Where</dt><dd>{data.place || "Dre will confirm the spot with you"}</dd></div><div><dt>Credits</dt><dd>{one.credits ? credits(one.credits) : "None used"}</dd></div>{!told && live && <div><dt>Cancelling</dt><dd>{one.state === "asked" || !free || !one.lateUses || !one.credits ? "Free any time before it starts" : used ? "Your credits won’t come back now" : `Free until ${new Intl.DateTimeFormat("en-US", { timeZone: data.timeZone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(free)}`}</dd></div>}<div><dt>Status</dt><dd>{one.state === "asked" ? "Waiting on Dre" : one.state === "booked" ? "Booked" : ended(one)}<small>{one.ref}</small></dd></div></dl>
      {told ? <p className="told" role="status">{told}</p> : !live && <p>This one already started. Message Dre if something came up.</p>}{err && <p className="err" role="alert">{err}</p>}
      {sure && live ? <div className="ask2"><p>{sureText(one, used)}</p><div className="acts2"><button id="yes" className="cta" disabled={busy} onClick={() => void cancel()}>{busy ? "Cancelling" : "Yes, cancel"}</button><button id="keep" className="ghost" disabled={busy} onClick={() => setSure(false)}>Keep it</button></div></div>
        : <div className="acts2"><button id="close" className="cta" onClick={() => dlg.current?.close()}>Done</button>{!told && <a id="one-ics" className="ghost" href={`/api/client/sessions/${one.id}/calendar`}>Add to calendar</a>}{!told && live && <button id="cancel" className="ghost" onClick={() => { setSure(true); clink(.6); tap(); }}>Cancel it</button>}</div>}</div>}</dialog></>;
}
