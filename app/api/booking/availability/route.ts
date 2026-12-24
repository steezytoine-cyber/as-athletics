import { z } from "zod";
import { feed, frame } from "@/lib/booking/engine";
import { current, LINK } from "@/lib/booking/server";
import { taken } from "@/lib/booking/sessions";
import { db } from "@/lib/booking/store";
const date = z.iso.date(), Q = z.object({ from: date, to: date });
export async function GET(req: Request) {
  const p = Q.safeParse(Object.fromEntries(new URL(req.url).searchParams)); if (!p.success) return Response.json({ error: "Send from and to as YYYY-MM-DD." }, { status: 400 });
  const { shared, settings: s } = await current(), w = frame(s), booked = shared && !s.sample ? await taken(db, s.timeZone, w.first, w.last) : []; // only times leave here, never whose they are
  return Response.json({ shared, ...feed(s, req.headers.get(LINK), booked, p.data.from, p.data.to, s.sample ? "sample" : "dre") }, { headers: { "Cache-Control": "no-store" } });
}
