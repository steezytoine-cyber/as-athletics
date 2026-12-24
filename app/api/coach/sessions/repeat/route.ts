import { z } from "zod";
import { planRun } from "@/lib/booking/sessions";
import { db } from "@/lib/booking/store";
import { coachOnly, give, say } from "@/lib/clients/http";
const Q = z.object({ date: z.iso.date(), start: z.coerce.number().int().min(0).max(1439), minutes: z.coerce.number().int().min(30).max(240) });
/** What a weekly run would look like, before Dre books it. */
export async function GET(req: Request) { const no = coachOnly(req, false); if (no) return no; const p = Q.safeParse(Object.fromEntries(new URL(req.url).searchParams)); return p.success ? give({ weeks: await planRun(db, p.data) }) : say("Pick a day and a time first.", 400); }
