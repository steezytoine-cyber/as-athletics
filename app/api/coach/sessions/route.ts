import { after } from "next/server";
import { z } from "zod";
import { sendSoon } from "@/lib/alerts/alerts";
import { PROGRAMS } from "@/components/site/content";
import { MOST_WEEKS } from "@/lib/booking/engine";
import { bookFor, schedule } from "@/lib/booking/sessions";
import { db } from "@/lib/booking/store";
import { seal } from "@/lib/coach/auth";
import { coachOnly, give, read, say } from "@/lib/clients/http";
export async function GET(req: Request) { const no = coachOnly(req, false); if (no) return no; const p = z.iso.date().nullable().safeParse(new URL(req.url).searchParams.get("from")); return p.success ? give(await schedule(db, p.data, 7)) : say("That date isn’t right.", 400); }
const B = z.object({ client: z.uuid("Pick a client."), program: z.enum(PROGRAMS.map((p) => p.pic) as [string, ...string[]]), date: z.iso.date("Pick a day."), start: z.int("Pick a time.").min(0).max(1439), minutes: z.int(), key: z.uuid(), credits: z.boolean(), also: z.array(z.iso.date()).max(MOST_WEEKS - 1).default([]) });
/** Dre books a client in himself. `also` is the rest of the dates when it repeats. */
export async function POST(req: Request) {
  const no = coachOnly(req); if (no) return no; const p = await read(req, B); if (p.no) return p.no; const { client, ...r } = p.data;
  const x = await bookFor(db, "coach", client, r); if (x.ok) after(() => sendSoon(db, seal())); return x.ok ? give({ session: x.session, dates: x.dates, balance: x.balance }) : say(x.message, x.code === "gone" ? 404 : 409, x.code);
}
