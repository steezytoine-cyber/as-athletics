import { z } from "zod";
import { schedule } from "@/lib/booking/sessions";
import { db } from "@/lib/booking/store";
import { coachOnly, give, say } from "@/lib/clients/http";
export async function GET(req: Request) { const no = coachOnly(req, false); if (no) return no; const p = z.iso.date().nullable().safeParse(new URL(req.url).searchParams.get("from")); return p.success ? give(await schedule(db, p.data, 7)) : say("That date isn’t right.", 400); }
