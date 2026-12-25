"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { AS_PATH, METHOD, METRICS, ONLINE, PACKAGES, PROGRAMS, STAGES } from "./content";
import { J, clamp, endOfJourney, measure, ss } from "./journey";
import { clink, setSound, tap } from "./sound";
const World = dynamic(() => import("./World"), { ssr: false });
const pic = (n: string) => `${(typeof window !== "undefined" && window.__AS_BASE) || "/"}stills/${n}.webp`;
const Mark = ({ w = 5 }: { w?: number }) => <svg viewBox="220 90 740 325" aria-hidden="true"><path d={AS_PATH} fill="none" stroke="currentColor" strokeWidth={w * 2.2} pathLength={1} /></svg>;
const NAV = [["Training", "training"], ["Prices", "prices"], ["The method", "method"], ["Results", "results"], ["About Dre", "dre"]] as const;

function Programs({ pickProgram, chosen }: { pickProgram: (i: number) => void; chosen: number }) {
  const p = PROGRAMS[chosen];
  return <section id="training" className="band programs"><div className="wrap">
    <h2>Pick your work</h2>
    <div className="pgrid">
      <div className="plist" role="group" aria-label="Programs">{PROGRAMS.map((q, i) => <button key={q.pic} id={`program-${q.pic}`} aria-pressed={i === chosen} onClick={() => pickProgram(i)}>{q.name}</button>)}</div>
      <figure className="pshow">{PROGRAMS.map((q, i) => <img key={q.pic} src={pic(q.pic)} alt="" loading="lazy" className={i === chosen ? "on" : ""} />)}
        <figcaption aria-live="polite"><p>{p.what}</p><ul>{p.parts.map((x) => <li key={x}>{x}</li>)}</ul><a className="cta" href={`/book?program=${p.pic}`}>Book this training</a></figcaption></figure>
    </div>
    <p className="note">Example programs. Dre’s confirmed services go here before launch.</p>
  </div></section>;
}
/** One plate on the bar for every session in the package. */
function Prices() {
  const [at, setAt] = useState(1), p = PACKAGES[at], most = PACKAGES[PACKAGES.length - 1].sessions;
  return <section id="prices" className="band prices"><div className="wrap">
    <h2>What it costs</h2><p className="lead">One-on-one with Dre, in person. Every session is 60 minutes.</p>
    <div className="load" aria-hidden="true">{Array.from({ length: most }, (_, i) => <i key={i} className={i < p.sessions ? "on" : ""} style={{ "--i": i } as React.CSSProperties} />)}</div>
    <div className="packs" role="group" aria-label="Packages">{PACKAGES.map((q, i) => <button key={q.id} id={`pack-${q.id}`} aria-pressed={i === at} onClick={() => setAt(i)}><span>{q.sessions} sessions</span><b>${q.price}</b><small>${q.price / q.sessions} a session</small></button>)}</div>
    <div className="go"><a className="cta" id="want" href={`/request?for=${p.id}`}>Ask for {p.sessions} sessions</a><p>You pay Dre, he adds the credits, and you book your own times.</p></div>
    <div className="online"><h3>Train online</h3><ul>{ONLINE.map((o) => <li key={o.id}><a href={`/request?for=${o.id}`}><span>{o.name}</span><b>${o.price}</b></a></li>)}</ul></div>
  </div></section>;
}
function Compare() {
  const [x, setX] = useState(50);
  return <div className="compare" style={{ "--x": `${x}%` } as React.CSSProperties}>
    <img src={pic("after")} alt="The same kettlebell restored, clean with a bright gold logo" loading="lazy" /><img className="before" src={pic("before")} alt="A rusted, neglected kettlebell" loading="lazy" />
    <span className="l">Day one</span><span className="r">After the work</span><i aria-hidden="true" />
    <input id="compare" type="range" min={0} max={100} value={x} aria-label="Slide between day one and after the work" onChange={(e) => setX(+e.target.value)} /></div>;
}
function Telemetry() {
  const [m, setM] = useState(0), [hov, setHov] = useState<number | null>(null), [n, u, d] = METRICS[m], lo = Math.min(...d), hi = Math.max(...d), sp = hi - lo || 1;
  const X = (i: number) => 24 + i * (952 / 7), Y = (v: number) => 292 - ((v - lo) / sp) * 236, line = d.map((v, i) => `${i ? "L" : "M"}${X(i)} ${Y(v)}`).join(""), at = hov ?? 7, f = (v: number) => v.toLocaleString("en-US") + (u === "%" ? "%" : ` ${u}`);
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); setHov(Math.round(clamp(((e.clientX - r.left) / r.width * 1000 - 24) / 952) * 7)); };
  return <section id="track" className="band track"><div className="wrap">
    <h2>Watch the bar move</h2><div className="tabs" role="group" aria-label="Metric">{METRICS.map((q, i) => <button key={q[0]} id={`metric-${i}`} aria-pressed={i === m} onClick={() => { setM(i); setHov(null); }}>{q[0]}</button>)}</div>
    <p className="read" aria-live="polite"><strong>{f(d[at])}</strong><span>{n}, week {at + 1}. Started at {f(d[0])}.</span></p>
    <svg className="chart" viewBox="0 0 1000 330" preserveAspectRatio="none" onPointerMove={move} onPointerLeave={() => setHov(null)} role="img" aria-label={`${n} over eight weeks, from ${f(d[0])} to ${f(d[7])}`}>
      <path d={`${line}L976 330L24 330Z`} className="area" /><path key={m} d={line} className="line" pathLength={1} vectorEffect="non-scaling-stroke" /><line x1={X(at)} x2={X(at)} y1={0} y2={330} vectorEffect="non-scaling-stroke" /></svg>
    <p className="note">Demo numbers, not a real client. Clients will see their own in a private portal.</p></div></section>;
}

export default function Site() {
  const [mode, setMode] = useState<"boot" | "live" | "still">("boot"), [menu, setMenu] = useState(false), [sound, setS] = useState(false), [chosen, setChosen] = useState(0), [mins, setMins] = useState(60), [why, setWhy] = useState<"" | "calm" | "nogl" | "failed">("");
  const pctRef = useRef<HTMLSpanElement>(null), bootRef = useRef<HTMLDivElement>(null), lenis = useRef<Lenis | null>(null);
  const onProgress = useCallback((p: number) => { J.load = p; bootRef.current?.style.setProperty("--p", String(p)); if (pctRef.current) pctRef.current.textContent = `${Math.round(p * 100)}%`; }, []);
  const onReady = useCallback(() => { setMode("live"); J.ready = true; }, []), onFail = useCallback(() => { setWhy("failed"); setMode("still"); }, []);
  useEffect(() => {
    let gl = false; try { gl = !!document.createElement("canvas").getContext("webgl2"); } catch { /* no webgl */ }
    if (!gl) { setWhy("nogl"); setMode("still"); } else if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setWhy("calm"); setMode("still"); }
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("lock", mode === "boot" || menu); if (mode === "boot" || menu) lenis.current?.stop(); else lenis.current?.start(); }, [mode, menu]);
  useEffect(() => {
    if (mode === "boot") return;
    gsap.registerPlugin(ScrollTrigger); const still = mode === "still"; const L = still ? null : new Lenis({ lerp: 0.11 }); lenis.current = L;
    const zones = [...document.querySelectorAll<HTMLElement>("[data-copy]")], rail = document.getElementById("rail"), flood = document.getElementById("flood"), cue = document.getElementById("herocopy"), head = document.querySelector("header");
    const tick = (t: number) => {
      L?.raf(t * 1000); if (still) return; head?.classList.toggle("past", scrollY > endOfJourney() - 70); const T = J.T;
      if (scrollY > endOfJourney() + 4) J.T = J.target = 8; for (const z of zones) { const i = +z.dataset.copy!, p = T - i, o = ss(0.26, 0.42, p) * (1 - ss(0.86, 0.99, p)); z.style.opacity = String(o); z.style.visibility = o < 0.01 ? "hidden" : "visible"; z.style.transform = `translate3d(0,${(1 - ss(0.2, 0.46, p)) * 60 - ss(0.84, 1, p) * 60}px,0)`; }
      if (cue) { cue.style.opacity = String(1 - ss(0.12, 0.5, T)); cue.style.visibility = T > 0.55 ? "hidden" : "visible"; }
      const past = scrollY > endOfJourney() + 4; if (flood) flood.style.opacity = past ? "0" : String(ss(7.8, 7.985, T)); if (rail) { rail.style.opacity = past ? "0" : String(ss(1.85, 2.1, T) * (1 - ss(7.0, 7.25, T))); rail.style.setProperty("--t", String(clamp((T - 2) / 4.9))); rail.dataset.i = String(clamp(Math.floor(T) - 2, 0, 4)); }
    };
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); L?.on("scroll", ScrollTrigger.update);
    const ptr = (e: PointerEvent) => { if (e.pointerType === "mouse") { J.px = e.clientX / innerWidth * 2 - 1; J.py = e.clientY / innerHeight * 2 - 1; } }; addEventListener("pointermove", ptr); measure(); addEventListener("resize", measure);
    const ro = new ResizeObserver(() => measure()); ro.observe(document.body);
    const cx = gsap.context(() => { if (still) return;
      gsap.fromTo(".quote .w", { opacity: 0.13 }, { opacity: 1, stagger: 0.12, ease: "none", scrollTrigger: { trigger: ".quote", start: "top 55%", end: "center 48%", scrub: 0.6 } });
      gsap.fromTo(".steps", { "--fill": 0 }, { "--fill": 1, ease: "none", scrollTrigger: { trigger: ".steps", start: "top 82%", end: "top 38%", scrub: 0.6 } });
      gsap.fromTo(".dre img", { yPercent: -7, scale: 1.14 }, { yPercent: 7, scale: 1.14, ease: "none", scrollTrigger: { trigger: ".dre", start: "top bottom", end: "bottom top", scrub: true } });
    });
    return () => { cx.revert(); gsap.ticker.remove(tick); L?.destroy(); lenis.current = null; removeEventListener("pointermove", ptr); removeEventListener("resize", measure); ro.disconnect(); };
  }, [mode]);
  const press = (e: React.MouseEvent) => { const b = (e.target as HTMLElement).closest<HTMLElement>("button, a"); if (!b) return; tap(12); if (b.id !== "sound") clink(0.7); if (!navigator.vibrate) b.animate?.([{ transform: "scale(1)" }, { transform: "scale(.955)" }, { transform: "scale(1)" }], { duration: 190, easing: "ease-out" });
    if (b.id === "turn3d") return; const h = b.getAttribute("href"); if (h?.startsWith("#")) { const el = document.querySelector<HTMLElement>(h); if (el) { e.preventDefault(); setMenu(false); requestAnimationFrame(() => { if (lenis.current) lenis.current.scrollTo(el, { duration: 1.6, force: true }); else el.scrollIntoView(); }); } } };
  return <div className={`as ${mode}`} onClick={press}>
    {mode !== "live" && mode !== "still" && <div className="boot" ref={bootRef} role="status"><Mark w={3} /><span ref={pctRef}>0%</span></div>}
    <header className={menu ? "open" : ""}><a className="logo" href="#top" aria-label="A.S. Athletics, back to top"><Mark /></a>
      <nav id="menu" aria-label="Main">{NAV.map(([n, h]) => <a key={h} href={`#${h}`}>{n}</a>)}<a href="/locker">Your locker</a></nav><a className="cta small" href="/book">Book training</a>
      <button id="burger" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>{menu ? "Close" : "Menu"}</button></header>
    <main id="top">
      <div id="journey">
        {mode !== "still" && <div className="stage" aria-hidden="true"><World onProgress={onProgress} onReady={onReady} onFail={onFail} /></div>}
        <section data-zone="hero" className="zone hero"><img className="poster" src={pic("hero")} alt="A black rubber dumbbell with a raised gold A.S. logo" /><h1>Always Striving</h1>
          <div id="herocopy"><p>One-on-one training with Dre. Built around your body, your goal and your schedule.</p><div className="acts"><a className="cta" href="/book">Book your training</a>{mode === "still" && why !== "nogl" ? <button id="turn3d" className="ghost" onClick={() => { scrollTo(0, 0); setMode("boot"); }}>{why === "calm" ? "Turn on the 3D version" : "Try the 3D again"}</button> : <a className="ghost" href="#foundation">Explore the experience</a>}{why === "nogl" && <span className="note">This browser has 3D graphics turned off.</span>}</div></div></section>
        <div data-zone="dive" className="zone dive" />
        {STAGES.map((s, i) => <section key={s.id} id={s.id} data-zone={s.id} className="zone station"><div className="pin"><div data-copy={i + 2}><h2>{s.name}</h2><p>{s.line}</p>{s.id === "evolution" && <p className="note">Artwork, not a client result.</p>}</div></div></section>)}
        <div data-zone="arrival" className="zone arrival" />
        <div id="rail" aria-hidden="true">{STAGES.map((s) => <b key={s.id}>{s.name}</b>)}<i /></div><div id="flood" aria-hidden="true" />
      </div>
      <section className="quote band"><blockquote>{"“We’ll never know our full potential unless we push ourselves to find it”".split(" ").map((w, i) => <span key={i}><span className="w">{w}</span> </span>)}</blockquote><Mark /></section>
      <Programs chosen={chosen} pickProgram={setChosen} />
      <Prices />
      <section id="method" className="band method"><div className="wrap"><h2>The A.S. method</h2><ol className="steps">{METHOD.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</ol></div></section>
      <section id="results" className="band results"><div className="wrap"><div><h2>Put in the work</h2><p>Drag it. This is how client transformations will show here, once each client signs off and Dre approves the photos.</p></div><Compare /></div></section>
      <Telemetry />
      <section id="dre" className="dre"><img src={pic("dre")} alt="An empty training floor lit by the gold A.S. sign" loading="lazy" /><div className="wrap"><h2>Meet Dre</h2><p>Your coach at A.S. Athletics. His portrait, story and credentials land here as soon as they are ready.</p></div></section>
      <section id="book" className="band book"><div className="wrap"><h2>Get to work</h2>
        <div className="bk"><label htmlFor="bk-program">Training</label><select id="bk-program" value={chosen} onChange={(e) => setChosen(+e.target.value)}>{PROGRAMS.map((p, i) => <option key={p.pic} value={i}>{p.name}</option>)}</select>
          <div className="len" role="group" aria-label="Session length">{[30, 60].map((n) => <button key={n} id={`len-${n}`} aria-pressed={mins === n} onClick={() => setMins(n)}>{n} minutes</button>)}</div>
          <a className="cta" href={`/book?program=${PROGRAMS[chosen].pic}&minutes=${mins}`}>Open the calendar</a><p className="spot">New here? <a href="/request">Ask Dre for a spot</a></p></div></div></section>
    </main>
    <footer className="band"><div className="wrap"><Mark /><p>A.S. Athletics. Always Striving.</p><p className="note">Preview build. Some words and pictures are placeholders.</p></div></footer>
    <button id="sound" aria-pressed={sound} aria-label={sound ? "Turn gym sounds off" : "Turn gym sounds on"} onClick={() => { const v = !sound; setS(v); setSound(v); if (v) setTimeout(() => clink(), 120); }}><i /><i /><i /><i /><span>{sound ? "Sound on" : "Sound off"}</span></button>
  </div>;
}
