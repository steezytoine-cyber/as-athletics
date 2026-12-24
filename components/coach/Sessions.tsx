"use client";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { credits } from "@/components/client/Plates";
import Top from "@/components/client/Top";
import { PROGRAMS } from "@/components/site/content";
import { clack, clink, tap, thud } from "@/components/site/sound";
import { BOOKING } from "@/lib/booking/config";
import type { Act, CoachSession as S, Week } from "@/lib/booking/sessions";
import { addDays, clock, longDate, nowIn, weekday } from "@/lib/booking/time";
import { ask, first } from "@/lib/clients/browser";
import BookFor, { type Start } from "./BookFor";
import Door, { COACH } from "./Door";
import { dial, mail, message } from "./reach";
// Dre's day and week. Seven iron blocks, taller for a fuller day, and the day itself as a stack: a 60 is a thicker plate than a 30.
const short = (d: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(`${d}T00:00:00Z`)), wd = (d: string) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekday(d)];
const span = (a: number, m: number) => `${clock(a)} to ${clock(a + m)}`, training = (s: S) => PROGRAMS.find((p) => p.pic === s.program)?.name ?? "Training", holds = (s: S) => s.state === "booked" || s.state === "asked" || s.state === "noshow";
const day = (n: string, today: string) => n === today ? "Today" : n === addDays(today, 1) ? "Tomorrow" : longDate(n);
const NEWS: Partial<Record<Act, (s: S) => string>> = {
  approve: (s) => `You’re booked with Dre: ${longDate(s.date)}, ${span(s.start, s.minutes)}.`,
  decline: (s) => `Dre can’t make ${longDate(s.date)} at ${clock(s.start)}.${s.credits ? " Your credits are back." : ""} Pick another time on the calendar.`,
  cancel: (s) => `Dre had to cancel ${longDate(s.date)} at ${clock(s.start)}.${s.credits ? " Your credits are back." : ""} Pick another time on the calendar.`,
};
const SAID: Record<Act, (s: S) => string> = { approve: () => "Booked.", decline: (s) => `Turned down.${s.credits ? ` ${credits(s.credits)} went back.` : ""}`, cancel: (s) => `Cancelled.${s.credits ? ` ${credits(s.credits)} went back.` : ""}`, noshow: (s) => `Marked as a no-show.${s.credits ? s.back ? ` ${credits(s.credits)} went back.` : ` ${credits(s.credits)} stay used.` : ""}`, came: () => "Changed back. They came.", giveback: (s) => `${credits(s.credits)} went back to ${first(s.name)}.` };

export default function Sessions() {
  const [mode, setMode] = useState<"" | "locked" | "off" | "down" | "in">(""), [w, setW] = useState<Week | null>(null), [date, setDate] = useState(""), [view, setView] = useState<"day" | "week">("day"), [one, setOne] = useState<S | null>(null), [sure, setSure] = useState<Act | "">(""), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [told, setTold] = useState<{ say: string; send?: string } | null>(null), [now, setNow] = useState(0), [adding, setAdding] = useState<Start | null>(null);
  const dlg = useRef<HTMLDialogElement>(null), stack = useRef<HTMLElement>(null), from = useRef("");
  const load = useCallback(async (start = from.current) => {
    const r = await ask<Week>(`/api/coach/sessions${start ? `?from=${start}` : ""}`); setNow(Date.now());
    if (!r.ok) { if (r.status === 401) { setMode("locked"); dlg.current?.close(); } else setMode((m) => m === "in" ? m : "down"); return false; }
    from.current = start; setW(r); setDate((d) => r.days.some((x) => x.date === d) ? d : r.days[0].date); setMode("in"); return true;
  }, []);
  useEffect(() => { void (async () => { const r = await ask<{ ready: boolean; signedIn: boolean }>("/api/coach/session"); if (!r.ok) setMode("down"); else if (!r.ready) setMode("off"); else if (r.signedIn) await load(); else setMode("locked"); })(); }, [load]);
  // fresh whenever Dre comes back to the page, without asking the database all day
  useEffect(() => { const f = () => { if (document.visibilityState === "visible" && mode === "in") void load(); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [mode, load]);
  // "Book them" on a client's locker lands here with their id after the #, so it never reaches a server log
  useEffect(() => { const m = /^#book=([0-9a-f-]{36})$/.exec(location.hash); if (mode !== "in" || !w || !m) return; history.replaceState(null, "", location.pathname); setAdding({ date: w.today, client: m[1] }); }, [mode, w]);
  const start = (x: Start) => { setAdding(x); clink(.6); tap(); };
  const lockOut = useCallback(() => { setAdding(null); setMode("locked"); }, []);
  const booked = async (s: S, left: number) => { setAdding(null); setDate(s.date); setView("day"); setOne(s); setSure(""); setErr(""); setTold({ say: `Booked.${s.credits ? ` ${credits(s.credits)} used, ${first(s.name)} has ${left} left.` : " No credits used."}`, send: NEWS.approve?.(s) }); dlg.current?.showModal(); if (!w?.days.some((d) => d.date === s.date)) from.current = s.date; await load(); };
  const turn = async (n: number) => { if (!w) return; const next = addDays(w.days[0].date, 7 * n); clack(); tap(18); await load(next === w.today ? "" : next); };
  const pick = (d: string) => { setDate(d); setView("day"); thud(); tap(22); if (innerWidth < 900) setTimeout(() => stack.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }), 160); };
  const show = (s: S) => { setOne(s); setSure(""); setErr(""); setTold(null); clink(.6); tap(); dlg.current?.showModal(); };
  const act = async (s: S, what: Act) => {
    setBusy(s.id); setErr(""); const r = await ask<{ session: S }>(`/api/coach/sessions/${s.id}`, "POST", { do: what }); setBusy(""); setSure("");
    if (!r.ok) { if (r.status === 401) { dlg.current?.close(); return setMode("locked"); } setErr(r.message); if (r.status) void load(); if (!dlg.current?.open) { setOne(s); setTold(null); dlg.current?.showModal(); } return; }
    setOne(r.session); setTold({ say: SAID[what](r.session), send: NEWS[what]?.(r.session) }); clack(); thud(); tap([24, 30, 40]); if (!dlg.current?.open) dlg.current?.showModal(); await load();
  };
  const tag = (s: S) => s.state === "asked" ? "Wants this time" : s.state === "noshow" ? "No-show" : s.state === "late" ? "Cancelled late" : s.state === "cancelled" ? "Cancelled" : s.state === "declined" ? "Turned down" : Date.parse(s.endsAt) <= now ? "Done" : Date.parse(s.startsAt) <= now ? "On now" : "";
  const seat = (s: S, i: number) => { const t = tag(s); return <li key={s.id} style={{ "--n": i } as CSSProperties}><button id={`s-${s.ref}`} className={`slab seat ${s.state}${s.minutes > 30 ? " full" : ""}${t === "On now" ? " live" : ""}${t === "Done" ? " done" : ""}`} onClick={() => show(s)} aria-label={`${s.name}, ${longDate(s.date)}, ${span(s.start, s.minutes)}${t && `. ${t}`}`}><b>{clock(s.start)}</b><span><strong>{s.name}</strong><small>{s.minutes} min{t && <em>{t}</em>}{s.outside && Date.parse(s.startsAt) > now && holds(s) && <em>Outside your hours</em>}</small></span></button></li>; };
  const on = (d: string) => (w?.sessions ?? []).filter((s) => s.date === d && s.state !== "cancelled"), count = (d: string) => on(d).filter(holds).length;
  const rows = (d: string) => { // sessions, with the free time between them folded into thin plates
    const mine = on(d), free = d < w!.today ? [] : (w!.days.find((x) => x.date === d)?.hours ?? []).filter((h) => (d > w!.today || h >= nowIn(w!.timeZone, now).min) && !mine.some((s) => holds(s) && h >= s.start && h < s.start + s.minutes)), gaps: [number, number][] = [];
    for (const h of free) { const l = gaps.at(-1); if (l && l[1] === h && !mine.some((s) => s.start === h)) l[1] += BOOKING.step; else gaps.push([h, h + BOOKING.step]); }
    return [...w!.sessions.filter((s) => s.date === d && s.state === "cancelled").map((s) => ({ at: s.start, el: s as S | [number, number] })), ...mine.map((s) => ({ at: s.start, el: s as S | [number, number] })), ...gaps.map((g) => ({ at: g[0], el: g as S | [number, number] }))].sort((a, b) => a.at - b.at);
  };
  const next = w?.next, begun = !!one && Date.parse(one.startsAt) <= now, n = w ? count(date) : 0, hrs = w ? on(date).filter(holds).reduce((a, s) => a + s.minutes, 0) / 60 : 0;

  return <div className="as bk-page co-page se-page"><Top links={COACH} here="/coach/sessions" />
    <main className="bk-main"><div className="bk-top"><h1>Your sessions</h1>{mode === "in" && w && <div className="topacts"><button id="book-one" className="cta" onClick={() => start({ date: date >= w.today ? date : w.today })}>Book someone</button>{next && <button id="next-up" className="nextup" onClick={() => show(next)}><span>{Date.parse(next.startsAt) <= now ? "On now" : "Next up"}</span><b>{first(next.name)}, {clock(next.start)}</b><span>{day(next.date, w!.today)}</span></button>}</div>}</div>
      {mode === "" && <p className="tell">Loading your sessions.</p>}{mode === "locked" && <Door onIn={async () => { await load(); }} />}
      {mode === "off" && <p className="tell">Real booking isn’t switched on in this copy of the site.</p>}
      {mode === "down" && <div className="oops" role="alert"><p>Your sessions didn’t load.</p><button id="retry" className="cta" onClick={() => location.reload()}>Try again</button></div>}
      {mode === "in" && w && <>
        {w.asked.length > 0 && <section className="co asks"><h2>{w.asked.length} waiting on you</h2><ul>{w.asked.map((s) => <li key={s.id}><div><b>{s.name}</b><span>{day(s.date, w.today)}, {span(s.start, s.minutes)}</span><small>{training(s)}{s.outside && ". Outside your hours now"}</small></div><div className="acts2"><button className="cta" disabled={busy === s.id} onClick={() => void act(s, "approve")}>Yes, book it</button><button className="ghost" disabled={busy === s.id} onClick={() => void act(s, "decline")}>Can’t make it</button></div></li>)}</ul></section>}
        {w.clashes.length > 0 && <div className="tell clash"><p><b>{w.clashes.length === 1 ? "1 session is" : `${w.clashes.length} sessions are`} outside your hours now.</b> Still on until you say otherwise.</p><ul>{w.clashes.slice(0, 8).map((s) => <li key={s.id}><button onClick={() => show(s)}>{s.name}, {short(s.date)}, {clock(s.start)}</button></li>)}</ul></div>}
        <div className="bk-floor"><section className="wall" aria-label="Pick a day">
          <div className="wallbar"><button id="prev" aria-label="Previous 7 days" onClick={() => void turn(-1)}>‹</button><h2 aria-live="polite">{short(w.days[0].date)} to {short(w.days[6].date)}</h2><button id="nextw" aria-label="Next 7 days" onClick={() => void turn(1)}>›</button>
            <div className="views" role="group" aria-label="View">{(["day", "week"] as const).map((v) => <button key={v} id={`view-${v}`} aria-pressed={view === v} onClick={() => { setView(v); clink(.6); tap(); }}>{v === "day" ? "Day" : "Week"}</button>)}</div></div>
          <div className="scene week"><div className="lean"><div className="board" key={w.days[0].date}>{w.days.map((d) => <span key={d.date} className="wd" aria-hidden="true">{wd(d.date)}</span>)}
            {w.days.map((d, i) => { const k = count(d.date), off = !k && !d.hours.length, lit = view === "day" && d.date === date; return <button key={d.date} id={`day-${d.date}`} className={`day${off ? " off" : ""}${lit ? " on" : ""}`} aria-pressed={lit} aria-label={`${longDate(d.date)}, ${k ? `${k} session${k > 1 ? "s" : ""}` : off ? "not coaching" : "nothing booked"}`} onClick={() => pick(d.date)} style={{ "--d": `${off ? 0 : k ? 14 + Math.min(k, 8) * 5 : 6}px`, "--n": i } as CSSProperties}>
              {!off && <><i className="sb" /><i className="sl" /><i className="sr" /></>}<span className={`face f${(i * 7 + (i >> 1)) % 3}`}><b>{+d.date.slice(8)}</b>{!off && <small>{k || "Free"}{k > 0 && <em> booked</em>}</small>}</span>{on(d.date).some((s) => s.state === "asked") && <u aria-hidden="true" />}</button>; })}</div></div></div>
          <p className="key">The taller the block, the fuller the day.</p>{w.sessions.some((s) => s.state === "booked") && <a id="ics" className="ghost" href={`/api/coach/sessions/calendar?from=${w.days[0].date}`}>Put these 7 days in my phone’s calendar</a>}</section>
          <section className="tower" ref={stack} aria-label={view === "day" ? "The day" : "The week"}>{view === "day" ? <><h2>{day(date, w.today)}</h2><p className="sub">{n ? `${n} session${n > 1 ? "s" : ""}, ${hrs} hour${hrs === 1 ? "" : "s"} on the floor.` : w.days.find((d) => d.date === date)?.hours.length ? "Nothing booked yet." : "You’re not coaching this day."}</p>
              <div className={`rig${rows(date).length ? "" : " idle"}`}><i className="rod a" /><i className="rod b" /><ol key={date}>{rows(date).length ? rows(date).map((r, i) => Array.isArray(r.el) ? <li key={`f${r.at}`} style={{ "--n": i } as CSSProperties}><button className="slab thin free" onClick={() => { const [a, b] = r.el as [number, number]; start({ date, start: a, minutes: b - a >= 60 ? 60 : 30 }); }}><span>Free, {span(r.el[0], r.el[1] - r.el[0])}</span><b aria-hidden="true">+</b><span className="sr">. Book someone</span></button></li> : r.el.state === "cancelled" ? <li key={r.el.id} style={{ "--n": i } as CSSProperties}><div className="slab thin"><span>{r.el.name} cancelled, {clock(r.at)}</span></div></li> : seat(r.el, i)) : Array.from({ length: 4 }, (_, i) => <li key={i} className="slab blank" />)}</ol></div></>
            : <><h2>All 7 days</h2><div className="rig"><i className="rod a" /><i className="rod b" />{w.days.map((d) => <div key={d.date} className="wk"><h3>{day(d.date, w.today)}</h3>{on(d.date).length ? <ol>{on(d.date).map(seat)}</ol> : <p>{d.hours.length ? "Nothing booked" : "Not coaching"}</p>}</div>)}</div></>}</section></div>
      </>}</main>
    {adding && w && <BookFor from={adding} today={w.today} timeZone={w.timeZone} onDone={(s, left) => void booked(s, left)} onClose={() => setAdding(null)} onOut={lockOut} />}
    <dialog ref={dlg} aria-labelledby="dt" onClose={() => { setOne(null); setSure(""); }} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }}>{one && w && <div className="card"><h2 id="dt">{one.name}</h2>
      <dl><div><dt>When</dt><dd>{day(one.date, w.today)}<br />{span(one.start, one.minutes)}{one.outside && holds(one) && !begun && <small className="warn">Outside the hours you have set now</small>}</dd></div><div><dt>Training</dt><dd>{training(one)}, {one.minutes} minutes</dd></div><div><dt>Contact</dt><dd><a href={mail(one.contact) ? `mailto:${one.contact}` : `tel:${dial(one.contact)}`}>{one.contact}</a>{one.link && <small>Booked with your “{one.link}” link</small>}</dd></div>
        <div><dt>Credits</dt><dd>{one.credits ? credits(one.credits) : "None"}{one.credits > 0 && <small>{one.back ? "Given back" : one.state === "asked" ? "Held until you answer" : one.state === "late" || one.state === "noshow" ? "Used" : "Already taken"}</small>}</dd></div><div><dt>Status</dt><dd>{tag(one) || "Booked"}<small>{one.ref}</small></dd></div></dl>
      {err && <p className="err" role="alert">{err}</p>}{told && <p role="status" className="told">{told.say}{told.send && ` Let ${first(one.name)} know: the site doesn’t message them for you.`}</p>}
      {sure ? <div className="ask2"><p>{sure === "cancel" ? <><b>Cancel this session?</b> {one.credits ? `${first(one.name)}’s ${credits(one.credits)} will go back.` : "No credits were used."}</> : sure === "decline" ? <><b>Turn this one down?</b> {one.credits ? `${first(one.name)}’s ${credits(one.credits)} will go back.` : "The time opens up again."}</> : <><b>Mark {first(one.name)} as a no-show?</b> {one.credits ? one.lateUses ? `The ${credits(one.credits)} stay used. You can give them back after.` : `The ${credits(one.credits)} will go back.` : "No credits were used."}</>}</p><div className="acts2"><button id="sure-yes" className="cta" disabled={!!busy} onClick={() => void act(one, sure)}>{sure === "cancel" ? "Yes, cancel it" : sure === "decline" ? "Turn it down" : "Yes, no-show"}</button><button id="sure-no" className="ghost" onClick={() => setSure("")}>Never mind</button></div></div>
      : <div className="acts2">{told?.send ? <a id="tellthem" className="cta" href={message(one.contact, told.send, "Your session with Dre")}>{mail(one.contact) ? "Email" : "Text"} {first(one.name)}</a> : one.state === "asked" ? <><button id="yes" className="cta" disabled={!!busy} onClick={() => void act(one, "approve")}>Yes, book it</button><button id="nope" className="ghost" onClick={() => setSure("decline")}>Can’t make it</button></>
          : one.state === "booked" && !begun ? <><a id="say" className="cta" href={message(one.contact, `About ${longDate(one.date)} at ${clock(one.start)}: `, "Your session with Dre")}>{mail(one.contact) ? "Email" : "Text"} {first(one.name)}</a><a id="one-ics" className="ghost" href={`/api/coach/sessions/calendar?from=${one.date}&id=${one.id}`}>Add to calendar</a><button id="cancel" className="ghost" onClick={() => { setSure("cancel"); tap(); }}>Cancel it</button></>
          : one.state === "booked" ? <button id="noshow" className="ghost" onClick={() => { setSure("noshow"); tap(); }}>They didn’t show</button>
          : (one.state === "late" || one.state === "noshow") && <>{one.credits > 0 && !one.back && <button id="giveback" className="cta" disabled={!!busy} onClick={() => void act(one, "giveback")}>Give {credits(one.credits)} back</button>}{one.state === "noshow" && !one.back && <button id="came" className="ghost" disabled={!!busy} onClick={() => void act(one, "came")}>They did come</button>}</>}
        <button id="close" className="ghost" onClick={() => dlg.current?.close()}>Close</button></div>}</div>}</dialog>
  </div>;
}
