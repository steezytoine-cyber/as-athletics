import { z } from "zod";
import { db, tooManyTries, wrongTry } from "@/lib/booking/store";
import { coachReady, cookieOf, DAYS, fromUs, makeToken, passes, setCookie, validToken, whoIs } from "@/lib/coach/auth";
const NO = { "Cache-Control": "no-store" };
export async function GET(req: Request) { return Response.json({ ready: coachReady(), signedIn: validToken(cookieOf(req)) }, { headers: NO }); }
export async function POST(req: Request) {
  if (!coachReady() || !fromUs(req)) return Response.json({ message: "Signing in is not set up yet." }, { status: 403 });
  const p = z.object({ passcode: z.string().min(1).max(200) }).safeParse(await req.json().catch(() => null)), who = whoIs(req);
  if (await tooManyTries(db, who)) return Response.json({ message: "Too many tries. Wait 15 minutes, then try again." }, { status: 429 });
  if (!p.success || !passes(p.data.passcode)) { await wrongTry(db, who); return Response.json({ message: "That passcode isn’t right." }, { status: 401 }); }
  return Response.json({ signedIn: true }, { headers: { ...NO, "Set-Cookie": setCookie(makeToken(), DAYS * 86400) } });
}
export async function DELETE(req: Request) { return fromUs(req) ? Response.json({ signedIn: false }, { headers: { "Set-Cookie": setCookie("", 0) } }) : Response.json({}, { status: 403 }); }
