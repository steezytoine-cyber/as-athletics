"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AS_PATH, PROGRAMS } from "@/components/site/content";
import { clack, clink, setSound, tap, thud } from "@/components/site/sound";
import { BOOKING, creditsFor } from "@/lib/booking/config";
import { type Entry, balance, post } from "@/lib/booking/ledger";
import { linkFromUrl, loadFeed, reserve, type Result } from "@/lib/booking/client";
import { canCancel, type Day, type Feed, fits as canStart } from "@/lib/booking/engine";
import { addDays, clock, iso, longDate, toInstant, weekday, zoneName } from "@/lib/booking/time";

type Booked = { ref: string; program: number; date: string; start: number; minutes: number; credits: number; startsAt: string; endsAt: string; cancelHours?: number; cancelled?: boolean };
type Saved = { ledger: Entry[]; booked: Booked[] };
const KEY = "as-practice-booking-1", STEP = BOOKING.step, WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fresh = (): Saved => ({ ledger: post([], { type: "issue", credits: BOOKING.practiceCredits, why: "Practice credits" }), booked: [] });
const load = (): Saved => { try { const s = JSON.parse(localStorage.getItem(KEY) || "") as Saved; if (Array.isArray(s.ledger) && Array.isArray(s.booked) && s.ledger.length) return s; } catch { /* first visit, or storage is off */ } return fresh(); };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const short = (d: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(`${d}T00:00:00Z`));
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const span = (a: number, m: number) => `${clock(a)} to ${clock(a + m)}`;
const Mark = () => <svg viewBox="220 90 740 325" aria-hidden="true"><path d={AS_PATH} fill="none" stroke="currentColor" strokeWidth={11} /></svg>;

/** Credits as plates on a bar. The ones this session uses slide off and light up. */
function Bar({ have, need }: { have: number; need: number }) {
  const n = Math.min(have, 10), left = have - need;
  return <div className="barbell"><div className="bar" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} className={need && i >= n - need ? "go" : ""} style={{ "--i": i } as React.CSSProperties} />)}</div>
    <p>{!need ? <><b>{have}</b> practice {have === 1 ? "credit" : "credits"}</> : left < 0 ? <>Needs <b>{need}</b>, you have <b>{have}</b></> : <>Uses <b>{need}</b> of {have}, leaves <b>{left}</b></>}</p></div>;
}

export default function Booking() {
  const [feed, setFeed] = useState<Feed | null>(null), [bad, setBad] = useState(false), [saved, setSaved] = useState<Saved>({ ledger: [], booked: [] });
  const [program, setProgram] = useState(0), [minutes, setMinutes] = useState(60), [view, setView] = useState<"month" | "week">("month"), [cur, setCur] = useState(""), [date, setDate] = useState(""), [start, setStart] = useState<number | null>(null);
  const [stage, setStage] = useState<"" | "review" | "sending" | "done">(""), [err, setErr] = useState(""), [done, setDone] = useState<Booked | null>(null), [ask, setAsk] = useState(""), [sound, setS] = useState(false), [here, setHere] = useState("");
  const TZ = feed?.timeZone ?? "America/Chicago", link = useRef("");
  const board = useRef<HTMLDivElement>(null), scene = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null), stack = useRef<HTMLElement>(null), key = useRef(""), turning = useRef(false);

  const pull = useCallback(async () => {
    try { const f = await loadFeed(link.current); setFeed(f); setBad(false); return f; } catch { setBad(true); return null; }
  }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search), i = PROGRAMS.findIndex((p) => p.pic === q.get("program")), m = Number(q.get("minutes")); if (i >= 0) setProgram(i); if (creditsFor(m)) setMinutes(m);
    setSaved(load()); setHere(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); link.current = linkFromUrl(); void pull().then((f) => { if (f) setCur(f.first); });
  }, [pull]);
  useEffect(() => { if (saved.ledger.length) try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage is off, keep going */ } }, [saved]);

  // your own sessions sit on top of the feed, so you can never book over yourself
  const days = useMemo(() => { const m = new Map<string, Day>(); for (const d of feed?.days ?? []) { const mine = saved.booked.filter((b) => !b.cancelled && b.date === d.date); m.set(d.date, mine.length ? { ...d, halves: d.halves.map((h) => mine.some((b) => h.at >= b.start && h.at < b.start + b.minutes) ? { ...h, open: false } : h) } : d); } return m; }, [feed, saved.booked]);
  const open = useCallback((d: string, len = minutes) => { const h = days.get(d)?.halves ?? []; return h.filter((x) => canStart(h, x.at, len)).map((x) => x.at); }, [days, minutes]);
  const mineOn = (d: string) => saved.booked.filter((b) => !b.cancelled && b.date === d), bal = useMemo(() => balance(saved.ledger), [saved.ledger]), free = feed?.usesCredits === false, need = free ? 0 : creditsFor(minutes) ?? 0, empty = !!feed && (feed.paused || !feed.hoursSet);

  const cells = useMemo(() => { if (!cur) return []; if (view === "week") { const s = addDays(cur, -weekday(cur)); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); }
    const [y, m] = cur.split("-").map(Number), one = iso(y, m - 1, 1), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), pad = weekday(one); const all = [...Array<string>(pad).fill(""), ...Array.from({ length: n }, (_, i) => addDays(one, i))]; while (feed && all.length > 7 && (all[6] || "") < feed.first) all.splice(0, 7); /* weeks that are already over drop off the wall */ return all; }, [cur, view, feed]);
  const real = cells.filter(Boolean), canBack = !!feed && (view === "week" ? real[0] > feed.first : cur.slice(0, 7) > feed.first.slice(0, 7)), canNext = !!feed && real.at(-1)! < feed.last;
  const title = !cur ? "" : view === "month" ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${cur}T00:00:00Z`)) : `${short(real[0])} to ${short(real[6])}`;

  const turn = (dir: 1 | -1) => { if (turning.current || (dir > 0 ? !canNext : !canBack)) return; const [y, m] = cur.split("-").map(Number), next = view === "week" ? addDays(cur, 7 * dir) : iso(y, m - 1 + dir, 1), go = () => setCur(next < feed!.first ? feed!.first : next > feed!.last ? feed!.last : next), el = board.current; clack(); tap(18);
    if (!el || calm()) return go(); turning.current = true;
    void el.animate([{ transform: "rotateY(0) scale(1)" }, { transform: `rotateY(${-88 * dir}deg) scale(.92)` }], { duration: 210, easing: "cubic-bezier(.5,0,.9,.5)" }).finished.then(() => { go(); requestAnimationFrame(() => { el.animate([{ transform: `rotateY(${88 * dir}deg) scale(.92)` }, { transform: `rotateY(${-7 * dir}deg) scale(1)`, offset: .72 }, { transform: "rotateY(0) scale(1)" }], { duration: 460, easing: "cubic-bezier(.15,.75,.3,1)" }); turning.current = false; }); }); };
  const pickDay = (d: string) => { setDate(d); setStart(null); setErr(""); thud(); tap(22); if (innerWidth < 900) setTimeout(() => stack.current?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }), 160); };
  const pickLength = (n: number) => { setMinutes(n); clink(.8); tap(14); if (start !== null && !open(date, n).includes(start)) setStart(null); };
  const keys = (e: React.KeyboardEvent) => { const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!by) return; const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-d]")], at = all.indexOf(document.activeElement as HTMLButtonElement); if (at < 0) return; e.preventDefault(); let d = addDays(all[at].dataset.d!, by); for (let i = 0; i < 6; i++, d = addDays(d, by)) { const b = all.find((x) => x.dataset.d === d); if (b && !b.disabled) return b.focus(); } };

  // the wall leans with the mouse and a work light follows it
  useEffect(() => { const el = scene.current; if (!el || calm()) return; let f = 0; const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" || f) return; f = requestAnimationFrame(() => { f = 0; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; el.style.setProperty("--rx", `${17 - Math.max(-.2, Math.min(1.2, y)) * 9}deg`); el.style.setProperty("--ry", `${(Math.max(-.2, Math.min(1.2, x)) - .5) * 13}deg`); el.style.setProperty("--lx", `${x * 100}%`); el.style.setProperty("--ly", `${y * 100}%`); }); }; addEventListener("pointermove", move); return () => { removeEventListener("pointermove", move); cancelAnimationFrame(f); }; }, [feed]);

  const review = () => { if (start === null) return; key.current = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`; setErr(""); setStage("review"); clink(); tap(14); dlg.current?.showModal(); };
  const shut = () => { dlg.current?.close(); };
  const lock = async () => {
    if (start === null || stage !== "review" || bal.available < need) return; setStage("sending"); setErr(""); tap(16); const id = key.current; let l: Entry[] = saved.ledger;
    if (need) try { l = post(saved.ledger, { type: "reserve", credits: need, booking: id, why: "Held while the time is checked" }); } catch { setStage("review"); setErr("You don’t have enough credits for this one."); return; }
    setSaved((s) => ({ ...s, ledger: l })); let r: Result;
    try { r = await reserve(link.current, { program: PROGRAMS[program].pic, date, start, minutes, key: id }, feed?.hours ?? "sample", saved.booked.filter((b) => !b.cancelled)); } catch { r = { ok: false, code: "offline", message: "No connection, so nothing was booked. Try again." }; }
    if (!r.ok) { if (need) setSaved((s) => ({ ...s, ledger: post(l, { type: "release", credits: need, booking: id, why: "Not booked, credits returned" }) })); setErr(r.message); key.current = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`; setStage("review"); if (r.code !== "offline") void pull(); return; }
    const b: Booked = { ref: r.ref, program, date, start, minutes, credits: need, startsAt: r.startsAt, endsAt: r.endsAt, cancelHours: feed?.cancelHours };
    setSaved((s) => ({ ledger: !need ? l : post(l, { type: "use", credits: need, booking: id, why: `${minutes} minute session, ${r.ref}` }), booked: [...s.booked, { ...b, key: id } as Booked] })); setDone(b); setStage("done"); thud(); clack(); tap([30, 40, 60]);
  };
  const late = (b: Booked) => !canCancel(b.startsAt, b.cancelHours ?? feed?.cancelHours ?? 24), cancel = (b: Booked) => { if (late(b)) return setAsk(""); const id = (b as Booked & { key: string }).key; setSaved((s) => ({ ledger: !b.credits ? s.ledger : post(s.ledger, { type: "release", credits: b.credits, booking: id, why: `Cancelled ${b.ref}, credits returned` }), booked: s.booked.map((x) => x.ref === b.ref ? { ...x, cancelled: true } : x) })); setAsk(""); clack(); tap(20); };
  const ics = (b: Booked) => { const z = (s: string) => s.replace(/[-:]|\.\d{3}/g, ""), t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//A.S. Athletics//Practice//EN", "BEGIN:VEVENT", `UID:${b.ref}@as-athletics`, `DTSTAMP:${z(new Date().toISOString())}`, `DTSTART:${z(b.startsAt)}`, `DTEND:${z(b.endsAt)}`, `SUMMARY:PRACTICE ONLY: ${PROGRAMS[b.program].name} with Dre`, "DESCRIPTION:Test booking from the A.S. Athletics preview site. No real session is booked.", "END:VEVENT", "END:VCALENDAR"].join("\r\n"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/calendar" })); a.download = `${b.ref}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const local = (d: string, at: number) => !here || here === TZ ? "" : new Intl.DateTimeFormat("en-US", { timeZone: here, weekday: "short", hour: "numeric", minute: "2-digit" }).format(toInstant(d, at, TZ));

  // the weight stack: each open start is a slab, runs that cannot be picked fold into one thin plate
  const halves = days.get(date)?.halves ?? [], starts = open(date), rows: { at: number; to: number; kind: "open" | "taken" | "short" | "mine" }[] = [];
  for (const h of halves) { const kind = starts.includes(h.at) ? "open" : mineOn(date).some((b) => h.at >= b.start && h.at < b.start + b.minutes) ? "mine" : h.open ? "short" : "taken", last = rows.at(-1); if (kind !== "open" && last?.kind === kind && last.to === h.at) last.to += STEP; else rows.push({ at: h.at, to: h.at + STEP, kind }); }
  const chosen = start === null ? -1 : rows.findIndex((r) => r.at === start), part = (m: number) => m < 720 ? "Morning" : m < 1020 ? "Afternoon" : "Evening";
  const coming = saved.booked.filter((b) => !b.cancelled).sort((a, b) => a.startsAt.localeCompare(b.startsAt)), zone = feed ? zoneName(TZ, toInstant(date || feed.first, 720, TZ)) : "", P = PROGRAMS[program];

  return <div className="as bk-page">
    <header className="past"><a className="logo" href="/" aria-label="A.S. Athletics home"><Mark /></a><a className="back" href="/">Back to the gym</a></header>
    <main className="bk-main">
      <div className="bk-top"><h1>Pick your time</h1><p className="practice"><b>Practice calendar.</b> {feed?.hours === "device" ? "These are the hours saved on this device." : feed?.hours === "dre" ? "These are Dre’s hours, but booking isn’t switched on yet." : "These times are samples."} Nothing you pick here books a real session.</p></div>
      {feed?.badLink && <p className="tell" role="alert">That private link isn’t active any more, so ask Dre for a new one. Below are the hours open to everyone.</p>}{feed?.private && <p className="tell">You’re on your private link. These hours are only for you and the people Dre shared it with.</p>}
      <div className={`bk-set${free ? " free" : ""}`}>
        <label htmlFor="program"><span>Training</span><select id="program" value={program} onChange={(e) => { setProgram(+e.target.value); clink(.6); tap(); }}>{PROGRAMS.map((p, i) => <option key={p.pic} value={i}>{p.name}</option>)}</select></label>
        <div role="group" aria-label="Session length" className="lens">{BOOKING.sessions.map((s) => <button key={s.minutes} id={`len-${s.minutes}`} aria-pressed={minutes === s.minutes} onClick={() => pickLength(s.minutes)}><b>{s.minutes} min</b>{!free && <span>{plural(s.credits, "credit")}</span>}</button>)}</div>
        {!free && <Bar have={bal.available} need={start === null ? 0 : need} />}
      </div>
      <div className="bk-floor">
        <section className="wall" aria-label="Pick a day">
          <div className="wallbar"><button id="prev" aria-label={`Previous ${view}`} disabled={!canBack} onClick={() => turn(-1)}>‹</button><h2 aria-live="polite">{title || "Loading"}</h2><button id="next" aria-label={`Next ${view}`} disabled={!canNext} onClick={() => turn(1)}>›</button>
            <div className="views" role="group" aria-label="View">{(["month", "week"] as const).map((v) => <button key={v} id={`view-${v}`} aria-pressed={view === v} onClick={() => { if (v === view) return; if (date) setCur(date); setView(v); clink(.6); tap(); }}>{v === "month" ? "Month" : "Week"}</button>)}</div></div>
          {bad && !feed ? <div className="oops" role="alert"><p>The calendar didn’t load.</p><button id="retry" className="cta" onClick={() => void pull().then((f) => { if (f) setCur(f.first); })}>Try again</button></div> :
          <div className={`scene ${view}`} ref={scene} aria-busy={!feed}><div className="lean"><div className="board" ref={board} onKeyDown={keys}>
            {WEEK.map((w) => <span key={w} className="wd" aria-hidden="true">{w}</span>)}
            {!feed ? Array.from({ length: 35 }, (_, i) => <span key={i} className="day wait" />) : cells.map((d, i) => { if (!d) return <span key={`p${i}`} />; const day = days.get(d), n = open(d).length, on = d === date, mine = mineOn(d).length > 0, off = !day || !day.halves.length, past = d < feed.first || d > feed.last, full = !off && !n, lift = off ? 0 : full ? 5 : 14 + Math.min(n, 12) * 3.1;
              return <button key={d} data-d={d} id={`day-${d}`} className={`day${off ? " off" : ""}${full ? " full" : ""}${on ? " on" : ""}`} disabled={off || (full && !mine)} aria-pressed={on} aria-label={`${longDate(d)}, ${past ? "not open for booking" : off ? "no coaching" : n ? `${plural(n, "time")} open` : "fully booked"}${mine ? ", you have a session" : ""}`} onClick={() => pickDay(d)} style={{ "--d": `${lift}px`, "--n": i } as React.CSSProperties}>
                {!off && <><i className="sb" /><i className="sl" /><i className="sr" /></>}<span className={`face f${(i * 7 + (i >> 1)) % 3}`}><b>{+d.slice(8)}</b>{!off && <small>{n ? <>{n}<em> open</em></> : "Full"}</small>}{mine && <u aria-hidden="true" />}</span></button>; })}
          </div></div></div>}
          <p className="key">The taller the block, the more open times that day.</p>
        </section>
        <section className="tower" ref={stack} aria-label="Pick a time">
          <h2>{empty ? feed.paused ? "Taking a break" : "Hours coming soon" : date ? longDate(date) : "Pick a day"}</h2><p className="sub">{empty ? feed.paused ? "Dre isn’t taking bookings right now. Check back soon." : "Dre is still setting his schedule. His open times will load up here as soon as he posts them." : !date ? "Its open times load up here." : starts.length ? `${plural(starts.length, "time")} open for ${minutes} minutes. ${zone}.` : `No ${minutes} minute times left. Try another day${minutes > 30 ? " or a shorter session" : ""}.`}</p>
          <div className={`rig${date ? "" : " idle"}`}><i className="rod a" /><i className="rod b" />
            <ol key={date || "none"}>{!date ? Array.from({ length: 7 }, (_, i) => <li key={i} className="slab blank" />) : rows.map((r, i) => { const label = !i || part(rows[i - 1].at) !== part(r.at) ? part(r.at) : "", on = r.kind === "open" && start !== null && r.at >= start && r.at < start + minutes, up = chosen >= 0 && r.at < start! + minutes;
              return <li key={r.at} className={`${r.kind}${on ? " on" : ""}${up ? " up" : ""}`} style={{ "--n": i } as React.CSSProperties}>{label && <h3>{label}</h3>}
                {r.kind === "open" ? <button id={`t-${r.at}`} className="slab" aria-pressed={r.at === start} aria-label={span(r.at, minutes)} onClick={() => { setStart(r.at); setErr(""); clack(); clink(.6); tap([12, 30, 26]); }}><b>{clock(r.at)}</b><span>{on && r.at !== start ? "included" : `to ${clock(r.at + minutes)}`}</span>{r.at === start && <i className="peg" />}</button>
                  : <div className="slab thin"><span>{r.kind === "mine" ? `Yours, ${span(r.at, r.to - r.at)}` : r.kind === "short" ? `${clock(r.at)}, only ${r.to - r.at} minutes free` : `${span(r.at, r.to - r.at)}, taken`}</span></div>}</li>; })}</ol></div>
        </section>
      </div>
      <section className="mine"><h2>Your sessions</h2>{coming.length ? <ul>{coming.map((b) => <li key={b.ref}><div><b>{longDate(b.date)}, {span(b.start, b.minutes)}</b><span>{PROGRAMS[b.program].name}. {b.ref}</span></div>
          {ask === b.ref ? <div className="sure"><span>{b.credits ? `Cancel it? Your ${plural(b.credits, "credit")} will come back.` : "Cancel it?"}</span><button id={`yes-${b.ref}`} onClick={() => cancel(b)}>Yes, cancel</button><button id={`keep-${b.ref}`} onClick={() => setAsk("")}>Keep it</button></div> : <div className="sure"><button id={`ics-${b.ref}`} onClick={() => ics(b)}>Add to calendar</button>{late(b) ? <span>{Date.parse(b.startsAt) < Date.now() ? "Done" : `Under ${b.cancelHours ?? 24} hours away, so it can’t be cancelled`}</span> : <button id={`cancel-${b.ref}`} onClick={() => setAsk(b.ref)}>Cancel</button>}</div>}</li>)}</ul> : <p className="note">Practice sessions you lock in will show here. They stay on this device only.</p>}
        <details><summary>Credit history</summary><ol>{[...saved.ledger].reverse().map((e) => <li key={e.id}><span>{e.why}</span><b>{e.type === "issue" || e.type === "release" ? "+" : e.type === "reserve" ? "held " : "used "}{e.credits}</b></li>)}</ol><button id="reset" onClick={() => { setSaved(fresh()); setAsk(""); clack(); }}>Start the practice over</button></details></section>
    </main>
    <div className={`dock${start === null ? "" : " up"}`} inert={start === null}><p><b>{start === null ? "" : span(start, minutes)}</b><span>{date && longDate(date)}. {P.name}</span></p><button id="review" className="cta" onClick={review}>Review it</button></div>
    <dialog ref={dlg} className={stage} aria-labelledby="dlg-h" onClose={() => { if (stage === "done") { setStart(null); void pull(); } setStage(""); }} onClick={(e) => { if (e.target === dlg.current && stage !== "sending") shut(); }}>
      {stage === "done" && done ? <div className="card win"><div className="stamp" aria-hidden="true"><span>{longDate(done.date).split(", ")[1].split(" ")[0].slice(0, 3)}</span><b>{+done.date.slice(8)}</b><span>{clock(done.start)}</span></div><div><h2 id="dlg-h">Locked in</h2><p>{longDate(done.date)}, {span(done.start, done.minutes)}. {PROGRAMS[done.program].name} with Dre.</p><p className="ref">{done.ref}</p><p className="note">This was practice, so no real session is booked.</p>{!free && <Bar have={bal.available} need={0} />}
          <div className="acts2"><button id="again" className="cta" onClick={shut}>Done</button><button id="done-ics" className="ghost" onClick={() => ics(done)}>Add to calendar</button></div></div></div>
      : start !== null && <div className="card"><h2 id="dlg-h">Check it over</h2><dl><div><dt>Training</dt><dd>{P.name}, {minutes} minutes</dd></div><div><dt>Coach</dt><dd>Dre</dd></div><div><dt>When</dt><dd>{longDate(date)}<br />{span(start, minutes)}{local(date, start) && <small>{local(date, start)} where you are</small>}</dd></div><div><dt>Where</dt><dd>{feed?.place || "Dre will confirm the spot with you"}</dd></div><div><dt>Cancelling</dt><dd>{feed?.cancelHours ? `At least ${feed.cancelHours} hours before it starts` : "Any time before it starts"}{feed && !canCancel(toInstant(date, start, TZ).toISOString(), feed.cancelHours) && <small className="warn">This one starts sooner than that, so it can’t be cancelled once it’s locked in.</small>}</dd></div></dl>
          {!free && <Bar have={stage === "sending" ? bal.available + need : bal.available} need={need} />}{stage !== "sending" && bal.available < need && <p className="err">You’re short on credits. On the live site you’d get more from Dre. To keep testing, open Credit history and start the practice over.</p>}{err && <p className="err" role="alert">{err}</p>}
          <div className="acts2"><button id="lock" className="cta" disabled={stage === "sending" || bal.available < need} onClick={() => void lock()}>{stage === "sending" ? "Checking" : "Lock it in"}</button><button id="change" className="ghost" disabled={stage === "sending"} onClick={shut}>Change something</button></div><p className="note">Practice only. No real session, no payment.</p></div>}
    </dialog>
    <button id="sound" aria-pressed={sound} aria-label={sound ? "Turn gym sounds off" : "Turn gym sounds on"} onClick={() => { const v = !sound; setS(v); setSound(v); tap(); if (v) setTimeout(() => clink(), 120); }}><i /><i /><i /><i /><span>{sound ? "Sound on" : "Sound off"}</span></button>
  </div>;
}
