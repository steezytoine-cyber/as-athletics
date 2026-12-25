import { after } from "next/server";
import { z } from "zod";
import { sendSoon } from "@/lib/alerts/alerts";
import { db } from "@/lib/booking/store";
import { MOST, moveCredits, readCredits } from "@/lib/clients/credits";
import { seal } from "@/lib/coach/auth";
import { coachOnly, give, isId, oneLine, read, say } from "@/lib/clients/http";
type P = { params: Promise<{ id: string }> };
const GONE = () => say("That client isn’t here any more. Reload the page.", 404);
export async function GET(req: Request, { params }: P) { const no = coachOnly(req, false); if (no) return no; const { id } = await params; return isId(id) ? give(await readCredits(db, id)) : GONE(); }
export async function POST(req: Request, { params }: P) {
  const no = coachOnly(req); if (no) return no; const { id } = await params; if (!isId(id)) return GONE();
  const p = await read(req, z.object({ key: z.uuid(), amount: z.int("Use whole credits.").min(-MOST, `${MOST} at a time is the most.`).max(MOST, `${MOST} at a time is the most.`).refine((n) => n !== 0, "Pick at least 1 credit."), reason: oneLine(120, "a reason") })); if (p.no) return p.no;
  const r = await moveCredits(db, "coach", id, p.data); if (r.ok) after(() => sendSoon(db, seal())); return r.ok ? give({ balance: r.balance }) : say(r.message, r.code === "gone" ? 404 : 409, r.code);
}
