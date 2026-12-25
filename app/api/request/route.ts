import { after } from "next/server";
import { z } from "zod";
import { sendSoon } from "@/lib/alerts/alerts";
import { db } from "@/lib/booking/store";
import { askToTrain, tooFast } from "@/lib/clients/clients";
import { CONTACT, give, NAME, read, say, visitor } from "@/lib/clients/http";
import { seal, whoIs } from "@/lib/coach/auth";
export async function POST(req: Request) {
  const no = visitor(req); if (no) return no;
  const p = await read(req, z.object({ id: z.uuid(), name: NAME, contact: CONTACT, note: z.string().trim().max(500, "Keep the note under 500 letters."), site: z.string().max(200).optional() })); if (p.no) return p.no;
  if (p.data.site) return give({ ok: true }); // a hidden box people never see. Only robots fill it in
  if (await tooFast(db, "request", whoIs(req), 5, 200, 60)) return say("That’s a lot of requests. Wait an hour, then try again.", 429);
  await askToTrain(db, p.data); after(() => sendSoon(db, seal())); return give({ ok: true });
}
