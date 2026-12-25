import { type Phone, thisOne } from "@/lib/alerts/browser";
/** Turning alerts on or off for the device in their hand. Dre and clients see the same thing; only the words differ. `id` keeps the buttons apart. */
export default function PhoneAlerts({ p, id, app, back, pitch }: { p: Phone; id: string; app: string; back: string; pitch: string }) {
  const { list, here, can, busy, say } = p;
  return <div className="phone">{list === null ? <p>{say ? say[0] : "Checking this device."}</p>
    : here ? <><p className="on"><b>On for this {thisOne()}.</b></p><div className="acts2"><button id={`${id}-test`} className="cta" disabled={busy} onClick={p.test}>Send a test</button><button id={`${id}-off`} className="ghost" disabled={busy} onClick={() => p.off(here)}>Turn off here</button></div></>
    : can === "install" ? <><p><b>On an iPhone or iPad, alerts work from the Home Screen icon.</b> It takes a minute, once:</p><ol><li>In Safari, tap the Share button, then “Add to Home Screen”.</li><li>Open the new {app} icon and sign in there.</li><li>{back}</li></ol></>
    : can === "blocked" ? <p><b>Alerts are blocked for this site on this device.</b> Open the device’s notification settings, find {app} or this site, allow it, then reload this page.</p>
    : can === "no" ? <p>This browser can’t show alerts. Use your phone, or Chrome on a computer.</p>
    : <><p>{pitch}</p><button id={`${id}-on`} className="cta" disabled={busy || !p.ready} onClick={() => void p.on()}>{busy ? "Turning on" : "Turn on alerts here"}</button></>}
    {list !== null && say && <p role="status" className={say[1] ? "err" : "told"}>{say[0]}</p>}{!p.real && !say && list !== null && <p className="note">Test copy: alerts only ring from the live site.</p>}
    {p.others.length > 0 && <ul className="list">{p.others.map((d) => <li key={d.id}><span><b>{d.name}</b> also gets alerts</span><button className="x" aria-label={`Stop alerts on ${d.name}`} disabled={busy} onClick={() => p.off(d.id)}>×</button></li>)}</ul>}</div>;
}
