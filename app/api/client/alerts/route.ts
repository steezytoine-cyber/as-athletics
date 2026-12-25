import { z } from "zod";
import { addClientDevice, chooseAlerts, clientDevices, dropClientDevice, testClientDevice } from "@/lib/alerts/alerts";
import { DEVICE } from "@/lib/alerts/device";
import { forReal } from "@/lib/alerts/push";
import { db, hasDatabase } from "@/lib/booking/store";
import { tooFast } from "@/lib/clients/clients";
import { give, read, say, visitor } from "@/lib/clients/http";
import { CLIENT_COOKIE, me, readCookie } from "@/lib/clients/session";
import { hashOf } from "@/lib/clients/tokens";
// A client's own phones and what they want to hear about. Whose they are comes from the sign-in cookie alone.
const OUT = () => say("Sign in first.", 401), who = async (req: Request) => hasDatabase() ? me(db, readCookie(req, CLIENT_COOKIE)) : null;
export async function GET(req: Request) { const m = await who(req); return m ? give({ ...await clientDevices(db, m.id), real: forReal() }) : OUT(); }
export async function POST(req: Request) {
  const no = visitor(req); if (no) return no; const m = await who(req); if (!m) return OUT(); const p = await read(req, DEVICE); if (p.no) return p.no;
  const id = await addClientDevice(db, m.id, hashOf(readCookie(req, CLIENT_COOKIE)!), { ...p.data, origin: new URL(req.headers.get("origin")!).origin }); return id ? give({ id }) : say("This browser’s alerts aren’t supported. Try Safari on an iPhone, or Chrome.", 400);
}
/** Rings one of their phones. */
export async function PUT(req: Request) {
  const no = visitor(req); if (no) return no; const m = await who(req); if (!m) return OUT(); const p = await read(req, z.object({ id: z.uuid() })); if (p.no) return p.no;
  if (await tooFast(db, "alert-test", m.id, 10, 300, 60)) return say("That’s a lot of tests. Try again in an hour.", 429); const r = await testClientDevice(db, m.id, p.data.id);
  return r === "ok" ? give({ real: forReal() }) : r === "gone" ? say("That device turned its alerts off. Turn them on again there.", 410, "gone") : say("It didn’t go through. Try again in a minute.", 502);
}
export async function PATCH(req: Request) { const no = visitor(req); if (no) return no; const m = await who(req); if (!m) return OUT(); const p = await read(req, z.object({ changes: z.boolean(), reminders: z.boolean(), credits: z.boolean() })); if (p.no) return p.no; await chooseAlerts(db, m.id, p.data); return give({ ok: true }); }
export async function DELETE(req: Request) { const no = visitor(req); if (no) return no; const m = await who(req); if (!m) return OUT(); const p = await read(req, z.object({ id: z.uuid() })); if (p.no) return p.no; await dropClientDevice(db, m.id, p.data.id); return give({ ok: true }); }
