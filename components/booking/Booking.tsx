"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Plates from "@/components/client/Plates";
import Top from "@/components/client/Top";
import { PROGRAMS } from "@/components/site/content";
import { clack, clink, setSound, tap, thud } from "@/components/site/sound";
import { BOOKING, creditsFor } from "@/lib/booking/config";
import { type Entry, balance, post } from "@/lib/booking/ledger";
import { linkFromUrl, loadFeed, reserve, reserveReal, type Result } from "@/lib/booking/client";
import { calendar } from "@/lib/booking/ics";
import type { Session } from "@/lib/booking/sessions";
import { ask as call, signIn } from "@/lib/clients/browser";
import { canCancel, type Day, type Feed, fits as canStart } from "@/lib/booking/engine";
import { addDays, clock, iso, longDate, toInstant, weekday, zoneName } from "@/lib/booking/time";

type Booked = { ref: string; program: number; date: string; start: number; minutes: number; credits: number; startsAt: string; endsAt: string; cancelHours?: number; cancelled?: boolean; key?: string; state?: Session["state"]; back?: boolean; lateUses?: boolean };
type Account = { balance: number; sessions: Session[] };
const mineOf = (s: Session): Booked => ({ ...s, key: s.id, program: Math.max(0, PROGRAMS.findIndex((p) => p.pic === s.program)) });
const ended = (b: Booked) => b.state === "cancelled" ? "Cancelled" : b.state === "late" ? `Cancelled late${b.credits ? b.back ? ", credits back" : `, ${plural(b.credits, "credit")} used` : ""}` : b.state === "noshow" ? `Missed${b.credits && b.back ? ", credits back" : ""}` : b.state === "declined" ? "Dre couldn’t make it, credits back" : "Done";
type Saved = { ledger: Entry[]; booked: Booked[] };
const KEY = "as-practice-booking-1", STEP = BOOKING.step, WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fresh = (): Saved => ({ ledger: post([], { type: "issue", credits: BOOKING.practiceCredits, why: "Practice credits" }), booked: [] });
const load = (): Saved => { try { const s = JSON.parse(localStorage.getItem(KEY) || "") as Saved; if (Array.isArray(s.ledger) && Array.isArray(s.booked) && s.ledger.length) return s; } catch { /* first visit, or storage is off */ } return fresh(); };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const short = (d: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(`${d}T00:00:00Z`));
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const span = (a: number, m: number) => `${clock(a)} to ${clock(a + m)}`;

/** Credits as plates on a bar. The ones this session uses slide off and light up. */
function Bar({ have, need, real }: { have: number; need: number; real: boolean }) {
  const left = have - need;
  return <div className="barbell"><Plates have={have} go={need} />
    <p>{!need ? <><b>{have}</b> {real ? "" : "practice "}{have === 1 ? "credit" : "credits"}</> : left < 0 ? <>Needs <b>{need}</b>, you have <b>{have}</b></> : <>Uses <b>{need}</b> of {have}, leaves <b>{left}</b></>}</p></div>;
}

export default function Booking() {
  const [feed, setFeed] = useState<Feed | null>(null), [bad, setBad] = useState(false), [saved, setSaved] = useState<Saved>({ ledger: [], booked: [] });
  const [program, setProgram] = useState(0), [minutes, setMinutes] = useState(60), [view, setView] = useState<"month" | "week">("month"), [cur, setCur] = useState(""), [date, setDate] = useState(""), [start, setStart] = useState<number | null>(null);
  const [stage, setStage] = useState<"" | "review" | "sending" | "done">(""), [err, setErr] = useState(""), [done, setDone] = useState<Booked | null>(null), [ask, setAsk] = useState(""), [sound, setS] = useState(false), [here, setHere] = useState("");
  const [acct, setAcct] = useState<Account | null>(null), [asked, setAsked] = useState(false), [busy, setBusy] = useState(false), [oops, setOops] = useState(""), [every, setEvery] = useState(false); // the signed-in client. asked: we know whether anyone is
  const real = feed?.hours === "dre";
  const TZ = feed?.timeZone ?? "America/Chicago", link = useRef("");
  const board = useRef<HTMLDivElement>(null), scene = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null), stack = useRef<HTMLElement>(null), key = useRef(""), turning = useRef(false);

  const pull = useCallback(async () => {
    try { const f = await loadFeed(link.current); setFeed(f); setBad(false); return f; } catch { setBad(true); return null; }
  }, []);
  const who = useCallback(async () => { const r = await call<Account>("/api/client/sessions"); if (r.ok) setAcct({ balance: r.balance, sessions: r.sessions }); else if (r.status === 401) setAcct(null); setAsked(true); return r.ok; }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search), i = PROGRAMS.findIndex((p) => p.pic === q.get("program")), m = Number(q.get("minutes")); if (i >= 0) setProgram(i); if (creditsFor(m)) setMinutes(m);
    setSaved(load()); setHere(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); link.current = linkFromUrl(); void pull().then((f) => { if (f) setCur(f.first); if (f?.hours === "dre") void who(); });
  }, [pull, who]);
  useEffect(() => { if (asked && location.hash === "#mine") document.getElementById("mine")?.scrollIntoView(); }, [asked]);
  useEffect(() => { if (saved.ledger.length) try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage is off, keep going */ } }, [saved]);

  // your own sessions sit on top of the feed, so you can never book over yourself
  const booked = useMemo(() => real ? (acct?.sessions ?? []).map(mineOf) : saved.booked, [real, acct, saved.booked]), on = useMemo(() => booked.filter((b) => real ? b.state === "booked" || b.state === "asked" : !b.cancelled), [real, booked]);
  const days = useMemo(() => { const m = new Map<string, Day>(); for (const d of feed?.days ?? []) { const mine = on.filter((b) => b.date === d.date); m.set(d.date, mine.length ? { ...d, halves: d.halves.map((h) => mine.some((b) => h.at >= b.start && h.at < b.start + b.minutes) ? { ...h, open: false } : h) } : d); } return m; }, [feed, on]);
  const open = useCallback((d: string, len = minutes) => { const h = days.get(d)?.halves ?? []; return h.filter((x) => canStart(h, x.at, len)).map((x) => x.at); }, [days, minutes]);
  const mineOn = (d: string) => on.filter((b) => b.date === d), bal = useMemo(() => balance(saved.ledger), [saved.ledger]), free = feed?.usesCredits === false, need = free ? 0 : creditsFor(minutes) ?? 0, have = real ? acct?.balance ?? 0 : bal.available, out = real && !acct, empty = !!feed && (feed.paused || !feed.hoursSet);

  const cells = useMemo(() => { if (!cur) return []; if (view === "week") { const s = addDays(cur, -weekday(cur)); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); }
    const [y, m] = cur.split("-").map(Number), one = iso(y, m - 1, 1), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), pad = weekday(one); const all = [...Array<string>(pad).fill(""), ...Array.from({ length: n }, (_, i) => addDays(one, i))]; while (feed && all.length > 7 && (all[6] || "") < feed.first) all.splice(0, 7); /* weeks that are already over drop off the wall */ return all; }, [cur, view, feed]);
  const shown = cells.filter(Boolean), canBack = !!feed && (view === "week" ? shown[0] > feed.first : cur.slice(0, 7) > feed.first.slice(0, 7)), canNext = !!feed && shown.at(-1)! < feed.last;
  const title = !cur ? "" : view === "month" ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${cur}T00:00:00Z`)) : `${short(shown[0])} to ${short(shown[6])}`;

  const turn = (dir: 1 | -1) => { if (turning.current || (dir > 0 ? !canNext : !canBack)) return; const [y, m] = cur.split("-").map(Number), next = view === "week" ? addDays(cur, 7 * dir) : iso(y, m - 1 + dir, 1), go = () => setCur(next < feed!.first ? feed!.first : next > feed!.last ? feed!.last : next), el = board.current; clack(); tap(18);
    if (!el || calm()) return go(); turning.current = true;
    void el.animate([{ transform: "rotateY(0) scale(1)" }, { transform: `rotateY(${-88 * dir}deg) scale(.92)` }], { duration: 210, easing: "cubic-bezier(.5,0,.9,.5)" }).finished.then(() => { go(); requestAnimationFrame(() => { el.animate([{ transform: `rotateY(${88 * dir}deg) scale(.92)` }, { transform: `rotateY(${-7 * dir}deg) scale(1)`, offset: .72 }, { transform: "rotateY(0) scale(1)" }], { duration: 460, easing: "cubic-bezier(.15,.75,.3,1)" }); turning.current = false; }); }); };
  const pickDay = (d: string) => { setDate(d); setStart(null); setErr(""); thud(); tap(22); if (innerWidth < 900) setTimeout(() => stack.current?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }), 160); };
  const pickLength = (n: number) => { setMinutes(n); clink(.8); tap(14); if (start !== null && !open(date, n).includes(start)) setStart(null); };
  const keys = (e: React.KeyboardEvent) => { const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!by) return; const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-d]")], at = all.indexOf(document.activeElement as HTMLButtonElement); if (at < 0) return; e.preventDefault(); let d = addDays(all[at].dataset.d!, by); for (let i = 0; i < 6; i++, d = addDays(d, by)) { const b = all.find((x) => x.dataset.d === d); if (b && !b.disabled) return b.focus(); } };

  // the wall leans with the mouse and a work light follows it
  useEffect(() => { const el = scene.current; if (!el || calm()) return; let f = 0; const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" || f) return; f = requestAnimationFrame(() => { f = 0; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; el.style.setProperty("--rx", `${17 - Math.max(-.2, Math.min(1.2, y)) * 9}deg`); el.style.setProperty("--ry", `${(Math.max(-.2, Math.min(1.2, x)) - .5) * 13}deg`); el.style.setProperty("--lx", `${x * 100}%`); el.style.setProperty("--ly", `${y * 100}%`); }); }; addEventListener("pointermove", move); return () => { removeEventListener("pointermove", move); cancelAnimationFrame(f); }; }, [feed]);

  const review = () => { if (start === null) return; key.current = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`; setErr(""); setStage("review"); if (real) void who(); clink(); tap(14); dlg.current?.showModal(); };
  const shut = () => { dlg.current?.close(); };
  const enter = async () => { setBusy(true); setErr(""); setOops(""); clink(.6); tap(); const r = await signIn(); if (r.ok) { await who(); clack(); tap([20, 30]); } else (stage ? setErr : setOops)(r.message); setBusy(false); };
  const lockReal = async () => {
    setStage("sending"); setErr(""); tap(16); let r: Awaited<ReturnType<typeof reserveReal>>;
    // no answer: keep the same key, so trying again can never book twice
    try { r = await reserveReal(link.current, { program: PROGRAMS[program].pic, date, start: start!, minutes, key: key.current }); } catch { setErr("No answer, so it may or may not have gone through. Tap it again: it can’t book twice."); setStage("review"); return; }
    if (!r.ok) { setErr(r.message); key.current = crypto.randomUUID(); setStage("review"); if (r.code === "signin") setAcct(null); else void who(); void pull(); return; }
    const x = r.session; setAcct((a) => ({ balance: r.balance, sessions: [...(a?.sessions ?? []).filter((s) => s.id !== x.id), x].sort((p, q) => p.startsAt.localeCompare(q.startsAt)) })); setDone(mineOf(x)); setStage("done"); thud(); clack(); tap([30, 40, 60]);
  };
  const cancelReal = async (b: Booked, used: boolean) => { setBusy(true); setOops(""); const r = await call<{ session: Session; balance: number }>(`/api/client/sessions/${b.key}`, "DELETE", { expect: used ? "used" : "back" }); setBusy(false); if (!r.ok) { setOops(r.message); if (r.status === 401) setAcct(null); else if (r.status) { void who(); void pull(); } return; } setAsk(""); setAcct((a) => a && { balance: r.balance, sessions: a.sessions.map((s) => s.id === r.session.id ? r.session : s) }); clack(); tap(20); void pull(); };
  const lock = async () => {
    if (start === null || stage !== "review" || have < need) return; if (real) return lockReal(); setStage("sending"); setErr(""); tap(16); const id = key.current; let l: Entry[] = saved.ledger;
    if (need) try { l = post(saved.ledger, { type: "reserve", credits: need, booking: id, why: "Held while the time is checked" }); } catch { setStage("review"); setErr("You don’t have enough credits for this one."); return; }
    setSaved((s) => ({ ...s, ledger: l })); let r: Result;
    try { r = await reserve(link.current, { program: PROGRAMS[program].pic, date, start, minutes, key: id }, feed?.hours ?? "sample", saved.booked.filter((b) => !b.cancelled)); } catch { r = { ok: false, code: "offline", message: "No connection, so nothing was booked. Try again." }; }
    if (!r.ok) { if (need) setSaved((s) => ({ ...s, ledger: post(l, { type: "release", credits: need, booking: id, why: "Not booked, credits returned" }) })); setErr(r.message); key.current = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`; setStage("review"); if (r.code !== "offline") void pull(); return; }
    const b: Booked = { ref: r.ref, program, date, start, minutes, credits: need, startsAt: r.startsAt, endsAt: r.endsAt, cancelHours: feed?.cancelHours };
    setSaved((s) => ({ ledger: !need ? l : post(l, { type: "use", credits: need, booking: id, why: `${minutes} minute session, ${r.ref}` }), booked: [...s.booked, { ...b, key: id } as Booked] })); setDone(b); setStage("done"); thud(); clack(); tap([30, 40, 60]);
  };
  const uses = (b: Booked) => b.state === "booked" && !!b.lateUses && b.credits > 0 && !canCancel(b.startsAt, b.cancelHours ?? 24);
  const late = (b: Booked) => !canCancel(b.startsAt, b.cancelHours ?? feed?.cancelHours ?? 24), cancel = (b: Booked) => { if (late(b)) return setAsk(""); const id = (b as Booked & { key: string }).key; setSaved((s) => ({ ledger: !b.credits ? s.ledger : post(s.ledger, { type: "release", credits: b.credits, booking: id, why: `Cancelled ${b.ref}, credits returned` }), booked: s.booked.map((x) => x.ref === b.ref ? { ...x, cancelled: true } : x) })); setAsk(""); clack(); tap(20); };
  const ics = (b: Booked) => { if (real) { location.href = `/api/client/sessions/${b.key}/calendar`; return; } const t = calendar([{ ...b, id: b.ref, title: `PRACTICE ONLY: ${PROGRAMS[b.program].name} with Dre`, note: "Test booking from the A.S. Athletics preview site. No real session is booked." }]), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/calendar" })); a.download = `${b.ref}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const local = (d: string, at: number) => !here || here === TZ ? "" : new Intl.DateTimeFormat("en-US", { timeZone: here, weekday: "short", hour: "numeric", minute: "2-digit" }).format(toInstant(d, at, TZ));

  // the weight stack: each open start is a slab, runs that cannot be picked fold into one thin plate
  const halves = days.get(date)?.halves ?? [], starts = open(date), rows: { at: number; to: number; kind: "open" | "taken" | "short" | "mine" }[] = [];
  for (const h of halves) { const kind = starts.includes(h.at) ? "open" : mineOn(date).some((b) => h.at >= b.start && h.at < b.start + b.minutes) ? "mine" : h.open ? "short" : "taken", last = rows.at(-1); if (kind !== "open" && last?.kind === kind && last.to === h.at) last.to += STEP; else rows.push({ at: h.at, to: h.at + STEP, kind }); }
  const chosen = start === null ? -1 : rows.findIndex((r) => r.at === start), part = (m: number) => m < 720 ? "Morning" : m < 1020 ? "Afternoon" : "Evening";
  const sorted = [...on].sort((a, b) => a.startsAt.localeCompare(b.startsAt)), over = (b: Booked) => real && Date.parse(b.endsAt) <= Date.now(), coming = sorted.filter((b) => !over(b)), past = real ? booked.filter((b) => over(b) || !on.includes(b)).reverse() : [], zone = feed ? zoneName(TZ, toInstant(date || feed.first, 720, TZ)) : "", P = PROGRAMS[program];

  return <div className="as bk-page">
    <Top links={[["Your locker", "/locker"], ["The gym", "/"]]} />
    <main className="bk-main">
      <div className="bk-top"><h1>Pick your time</h1>{feed && !real && <p className="practice"><b>Practice calendar.</b> {feed.hours === "device" ? "These are the hours saved on this device." : "These times are samples."} Nothing you pick here books a real session.</p>}{real && feed.approve && <p className="practice"><b>Dre okays each one.</b> Pick a time and it’s held for you until he answers.</p>}</div>
      {feed?.badLink && <p className="tell" role="alert">That private link isn’t active any more, so ask Dre for a new one. Below are the hours open to everyone.</p>}{feed?.private && <p className="tell">You’re on your private link. These hours are only for you and the people Dre shared it with.</p>}
      <div className={`bk-set${free ? " free" : ""}`}>
        <label htmlFor="program"><span>Training</span><select id="program" value={program} onChange={(e) => { setProgram(+e.target.value); clink(.6); tap(); }}>{PROGRAMS.map((p, i) => <option key={p.pic} value={i}>{p.name}</option>)}</select></label>
        <div role="group" aria-label="Session length" className="lens">{BOOKING.sessions.map((s) => <button key={s.minutes} id={`len-${s.minutes}`} aria-pressed={minutes === s.minutes} onClick={() => pickLength(s.minutes)}><b>{s.minutes} min</b>{!free && <span>{plural(s.credits, "credit")}</span>}</button>)}</div>
        {!feed || (real && !acct) ? <div className="enter">{feed && asked && <><p>Training with Dre? Sign in to book.</p><button id="enter" className="cta" disabled={busy} onClick={() => void enter()}>{busy ? "Waiting for your phone" : "Sign in"}</button><a href="/request">New here? Ask for a spot</a>{oops && <p className="err" role="alert">{oops}</p>}</>}</div> : !free && <Bar real={real} have={have} need={start === null ? 0 : need} />}
      </div>
      <div className="bk-floor">
        <section className="wall" aria-label="Pick a day">
          <div className="wallbar"><button id="prev" aria-label={`Previous ${view}`} disabled={!canBack} onClick={() => turn(-1)}>‹</button><h2 aria-live="polite">{title || "Loading"}</h2><button id="next" aria-label={`Next ${view}`} disabled={!canNext} onClick={() => turn(1)}>›</button>
            <div className="views" role="group" aria-label="View">{(["month", "week"] as const).map((v) => <button key={v} id={`view-${v}`} aria-pressed={view === v} onClick={() => { if (v === view) return; if (date) setCur(date); setView(v); clink(.6); tap(); }}>{v === "month" ? "Month" : "Week"}</button>)}</div></div>
          {bad && !feed ? <div className="oops" role="alert"><p>The calendar didn’t load.</p><button id="retry" className="cta" onClick={() => void pull().then((f) => { if (f) setCur(f.first); })}>Try again</button></div> :
          <div className={`scene ${view}`} ref={scene} aria-busy={!feed}><div className="lean"><div className="board" ref={board} onKeyDown={keys}>
            {WEEK.map((w) => <span key={w} className="wd" aria-hidden="true">{w}</span>)}
            {!feed ? Array.from({ length: 35 }, (_, i) => <span key={i} className="day wait" />) : cells.map((d, i) => { if (!d) return <span key={`p${i}`} />; const day = days.get(d), n = open(d).length, lit = d === date, mine = mineOn(d).length > 0, off = !day || !day.halves.length, past = d < feed.first || d > feed.last, full = !off && !n, lift = off ? 0 : full ? 5 : 14 + Math.min(n, 12) * 3.1;
              return <button key={d} data-d={d} id={`day-${d}`} className={`day${off ? " off" : ""}${full ? " full" : ""}${lit ? " on" : ""}`} disabled={off || (full && !mine)} aria-pressed={lit} aria-label={`${longDate(d)}, ${past ? "not open for booking" : off ? "no coaching" : n ? `${plural(n, "time")} open` : "fully booked"}${mine ? ", you have a session" : ""}`} onClick={() => pickDay(d)} style={{ "--d": `${lift}px`, "--n": i } as React.CSSProperties}>
                {!off && <><i className="sb" /><i className="sl" /><i className="sr" /></>}<span className={`face f${(i * 7 + (i >> 1)) % 3}`}><b>{+d.slice(8)}</b>{!off && <small>{n ? <>{n}<em> open</em></> : "Full"}</small>}{mine && <u aria-hidden="true" />}</span></button>; })}
          </div></div></div>}
          <p className="key">The taller the block, the more open times that day.</p>
        </section>
        <section className="tower" ref={stack} aria-label="Pick a time">
          <h2>{empty ? feed.paused ? "Taking a break" : "Hours coming soon" : date ? longDate(date) : "Pick a day"}</h2><p className="sub">{empty ? feed.paused ? "Dre isn’t taking bookings right now. Check back soon." : "Dre is still setting his schedule. His open times will load up here as soon as he posts them." : !date ? "Its open times load up here." : starts.length ? `${plural(starts.length, "time")} open for ${minutes} minutes. ${zone}.` : `No ${minutes} minute times left. Try another day${minutes > 30 ? " or a shorter session" : ""}.`}</p>
          <div className={`rig${date ? "" : " idle"}`}><i className="rod a" /><i className="rod b" />
            <ol key={date || "none"}>{!date ? Array.from({ length: 7 }, (_, i) => <li key={i} className="slab blank" />) : rows.map((r, i) => { const label = !i || part(rows[i - 1].at) !== part(r.at) ? part(r.at) : "", lit = r.kind === "open" && start !== null && r.at >= start && r.at < start + minutes, up = chosen >= 0 && r.at < start! + minutes;
              return <li key={r.at} className={`${r.kind}${lit ? " on" : ""}${up ? " up" : ""}`} style={{ "--n": i } as React.CSSProperties}>{label && <h3>{label}</h3>}
                {r.kind === "open" ? <button id={`t-${r.at}`} className="slab" aria-pressed={r.at === start} aria-label={span(r.at, minutes)} onClick={() => { setStart(r.at); setErr(""); clack(); clink(.6); tap([12, 30, 26]); }}><b>{clock(r.at)}</b><span>{lit && r.at !== start ? "included" : `to ${clock(r.at + minutes)}`}</span>{r.at === start && <i className="peg" />}</button>
                  : <div className="slab thin"><span>{r.kind === "mine" ? `Yours, ${span(r.at, r.to - r.at)}` : r.kind === "short" ? `${clock(r.at)}, only ${r.to - r.at} minutes free` : `${span(r.at, r.to - r.at)}, taken`}</span></div>}</li>; })}</ol></div>
        </section>
      </div>
      {!out && <section className="mine" id="mine"><h2>Your sessions</h2>{oops && <p className="err" role="alert">{oops}</p>}{coming.length ? <><ul>{(every ? coming : coming.slice(0, 6)).map((b) => <li key={b.ref}><div><b>{longDate(b.date)}, {span(b.start, b.minutes)}</b><span>{PROGRAMS[b.program].name}. {b.ref}{b.state === "asked" && ". Waiting on Dre"}</span></div>
          {ask === b.ref ? <div className="sure"><span>{real && uses(b) ? `It’s under ${b.cancelHours} hours away, so your ${plural(b.credits, "credit")} won’t come back. Cancel anyway?` : b.credits ? `Cancel it? Your ${plural(b.credits, "credit")} will come back.` : "Cancel it?"}</span><button id={`yes-${b.ref}`} disabled={busy} onClick={() => real ? void cancelReal(b, uses(b)) : cancel(b)}>Yes, cancel</button><button id={`keep-${b.ref}`} onClick={() => setAsk("")}>Keep it</button></div> : <div className="sure"><button id={`ics-${b.ref}`} onClick={() => ics(b)}>Add to calendar</button>{real && Date.parse(b.startsAt) <= Date.now() ? <span>On now</span> : !real && late(b) ? <span>{Date.parse(b.startsAt) < Date.now() ? "Done" : `Under ${b.cancelHours ?? 24} hours away, so it can’t be cancelled`}</span> : <button id={`cancel-${b.ref}`} onClick={() => { setAsk(b.ref); setOops(""); }}>Cancel</button>}</div>}</li>)}</ul>{(coming.length > 6 || (real && coming.length > 1)) && <div className="sure more">{coming.length > 6 && <button id="every" aria-expanded={every} onClick={() => { setEvery(!every); clink(.6); tap(); }}>{every ? "Show fewer" : `Show all ${coming.length}`}</button>}{real && coming.length > 1 && <a id="ics-all" href="/api/client/sessions/calendar">Add them all to my calendar</a>}</div>}</> : <p className="note">{real ? "Nothing booked yet. Pick a day above and lock one in." : "Practice sessions you lock in will show here. They stay on this device only."}</p>}
        {real ? <>{past.length > 0 && <details><summary>Past sessions</summary><ol>{past.map((b) => <li key={b.ref}><span>{longDate(b.date)}, {clock(b.start)}. {PROGRAMS[b.program].name}</span><b>{ended(b)}</b></li>)}</ol></details>}<p className="note"><a href="/locker">Your credits and their history are in your locker</a></p></> : <details><summary>Credit history</summary><ol>{[...saved.ledger].reverse().map((e) => <li key={e.id}><span>{e.why}</span><b>{e.type === "issue" || e.type === "release" ? "+" : e.type === "reserve" ? "held " : "used "}{e.credits}</b></li>)}</ol><button id="reset" onClick={() => { setSaved(fresh()); setAsk(""); clack(); }}>Start the practice over</button></details>}</section>}
    </main>
    <div className={`dock${start === null ? "" : " up"}`} inert={start === null}><p><b>{start === null ? "" : span(start, minutes)}</b><span>{date && longDate(date)}. {P.name}</span></p><button id="review" className="cta" onClick={review}>Review it</button></div>
    <dialog ref={dlg} className={stage} aria-labelledby="dlg-h" onClose={() => { if (stage === "done") { setStart(null); void pull(); if (real) void who(); } setStage(""); }} onClick={(e) => { if (e.target === dlg.current && stage !== "sending") shut(); }}>
      {stage === "done" && done ? <div className="card win"><div className="stamp" aria-hidden="true"><span>{longDate(done.date).split(", ")[1].split(" ")[0].slice(0, 3)}</span><b>{+done.date.slice(8)}</b><span>{clock(done.start)}</span></div><div><h2 id="dlg-h">{done.state === "asked" ? "Sent to Dre" : "Locked in"}</h2><p>{longDate(done.date)}, {span(done.start, done.minutes)}. {PROGRAMS[done.program].name} with Dre.</p><p className="ref">{done.ref}</p><p className="note">{!real ? "This was practice, so no real session is booked." : `${done.state === "asked" ? "The time is held for you. Check back here to see when he says yes. " : ""}${feed?.place ? `Where: ${feed.place}` : "Dre will confirm the spot with you."}`}</p>{!free && <Bar real={real} have={have} need={0} />}
          <div className="acts2"><button id="again" className="cta" onClick={shut}>Done</button><button id="done-ics" className="ghost" onClick={() => ics(done)}>Add to calendar</button></div></div></div>
      : start !== null && <div className="card"><h2 id="dlg-h">Check it over</h2><dl><div><dt>Training</dt><dd>{P.name}, {minutes} minutes</dd></div><div><dt>Coach</dt><dd>Dre</dd></div><div><dt>When</dt><dd>{longDate(date)}<br />{span(start, minutes)}{local(date, start) && <small>{local(date, start)} where you are</small>}</dd></div><div><dt>Where</dt><dd>{feed?.place || "Dre will confirm the spot with you"}</dd></div><div><dt>Cancelling</dt><dd>{feed?.cancelHours ? real ? `Free until ${feed.cancelHours} hours before it starts` : `At least ${feed.cancelHours} hours before it starts` : "Any time before it starts"}{real && need > 0 && feed.cancelHours > 0 && feed.lateUses && <small>Later than that, or if you miss it, the credits are used</small>}{feed && !canCancel(toInstant(date, start, TZ).toISOString(), feed.cancelHours) && (!real || (need > 0 && feed.lateUses)) && <small className="warn">{real ? "This one starts sooner than that, so the credits won’t come back if you cancel." : "This one starts sooner than that, so it can’t be cancelled once it’s locked in."}</small>}</dd></div></dl>
          {!free && !out && <Bar real={real} have={!real && stage === "sending" ? have + need : have} need={need} />}{!out && stage !== "sending" && have < need && <p className="err">{real ? "You’re short on credits for this one. Message Dre and he’ll add more once you’ve paid him." : "You’re short on credits. On the live site you’d get more from Dre. To keep testing, open Credit history and start the practice over."}</p>}{err && <p className="err" role="alert">{err}</p>}
          <div className="acts2">{out ? <button id="enter2" className="cta" disabled={busy} onClick={() => void enter()}>{busy ? "Waiting for your phone" : "Sign in to book"}</button> : <button id="lock" className="cta" disabled={stage === "sending" || have < need} onClick={() => void lock()}>{stage === "sending" ? "Checking" : feed?.approve && real ? "Ask for this time" : "Lock it in"}</button>}<button id="change" className="ghost" disabled={stage === "sending"} onClick={shut}>Change something</button></div>{!real ? <p className="note">Practice only. No real session, no payment.</p> : out && <p className="note">Not training with Dre yet? <a href="/request">Ask for a spot</a></p>}</div>}
    </dialog>
    <button id="sound" aria-pressed={sound} aria-label={sound ? "Turn gym sounds off" : "Turn gym sounds on"} onClick={() => { const v = !sound; setS(v); setSound(v); tap(); if (v) setTimeout(() => clink(), 120); }}><i /><i /><i /><i /><span>{sound ? "Sound on" : "Sound off"}</span></button>
  </div>;
}
