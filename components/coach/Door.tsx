"use client";
import { useState } from "react";
import type { Go } from "@/components/client/Top";
import { ask } from "@/lib/clients/browser";
export const COACH: Go[] = [["Sessions", "/coach/sessions"], ["Hours", "/coach"], ["Clients", "/coach/clients"], ["Calendar", "/book"]];
/** The passcode box in front of every coach page. */
export default function Door({ onIn }: { onIn: () => Promise<void> }) {
  const [pass, setPass] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); const r = await ask("/api/coach/session", "POST", { passcode: pass }); if (r.ok) { setPass(""); await onIn(); } else setErr(r.message); setBusy(false); };
  return <form className="login" onSubmit={(e) => void go(e)}><label htmlFor="pass">Coach passcode</label><input id="pass" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} required />{err && <p className="err" role="alert">{err}</p>}<button className="cta" id="signin" disabled={busy}>{busy ? "Checking" : "Sign in"}</button></form>;
}
