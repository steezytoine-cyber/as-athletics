import { z } from "zod";
import { clashes } from "@/lib/booking/sessions";
import { Settings } from "@/lib/booking/settings";
import { db, readSettings, writeSettings } from "@/lib/booking/store";
import { cookieOf, fromUs, validToken } from "@/lib/coach/auth";
const NO = { "Cache-Control": "no-store" }, out = () => Response.json({ message: "Sign in first." }, { status: 401, headers: NO });
export async function GET(req: Request) { return validToken(cookieOf(req)) ? Response.json(await readSettings(db), { headers: NO }) : out(); }
export async function PUT(req: Request) {
  if (!validToken(cookieOf(req)) || !fromUs(req)) return out();
  const p = z.object({ version: z.int().min(0), settings: Settings }).safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ message: p.error.issues[0]?.message ?? "Something in there isn’t right." }, { status: 400 });
  const version = await writeSettings(db, p.data.version, p.data.settings);
  return version ? Response.json({ version, settings: { ...p.data.settings, sample: false }, clashes: (await clashes(db)).length }, { headers: NO }) : Response.json({ message: "These hours were changed on another device. Reload to see them, then make your change again." }, { status: 409 });
}
