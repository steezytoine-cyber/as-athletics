import { z } from "zod";
import { addDreDevice, dreDevices, dropDreDevice, testDreDevice } from "@/lib/alerts/alerts";
import { forReal } from "@/lib/alerts/push";
import { db } from "@/lib/booking/store";
import { coachOnly, give, read, say } from "@/lib/clients/http";
import { seal } from "@/lib/coach/auth";
/** Dre's phones and computers that get alerts. */
export async function GET(req: Request) { return coachOnly(req, false) ?? give({ ...await dreDevices(db, seal()), real: forReal() }); }
const b64 = (min: number, max: number) => z.string().min(min).max(max).regex(/^[A-Za-z0-9_-]+=*$/);
export async function POST(req: Request) {
  const no = coachOnly(req); if (no) return no;
  const p = await read(req, z.object({ endpoint: z.url().max(1000), p256dh: b64(80, 100), auth: b64(20, 30), name: z.string().trim().min(1).max(40) })); if (p.no) return p.no;
  const id = await addDreDevice(db, seal(), { ...p.data, origin: new URL(req.headers.get("origin")!).origin }); return id ? give({ id }) : say("This browser’s alerts aren’t supported. Try Safari on an iPhone, or Chrome.", 400);
}
/** Rings one device, so Dre knows it works before he relies on it. */
export async function PUT(req: Request) {
  const no = coachOnly(req); if (no) return no; const p = await read(req, z.object({ id: z.uuid() })); if (p.no) return p.no; const r = await testDreDevice(db, seal(), p.data.id);
  return r === "ok" ? give({ real: forReal() }) : r === "gone" ? say("That device turned its alerts off. Turn them on again there.", 410, "gone") : say("It didn’t go through. Try again in a minute.", 502);
}
export async function DELETE(req: Request) { const no = coachOnly(req); if (no) return no; const p = await read(req, z.object({ id: z.uuid() })); if (p.no) return p.no; await dropDreDevice(db, p.data.id); return give({ ok: true }); }
