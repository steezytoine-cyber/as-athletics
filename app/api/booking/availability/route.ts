import { z } from "zod";
import { BOOKING } from "@/lib/booking/config";
import { availability, provider, window } from "@/lib/booking/provider";
const date = z.iso.date(), Q = z.object({ from: date, to: date });
export async function GET(req: Request) {
  const p = Q.safeParse(Object.fromEntries(new URL(req.url).searchParams)); if (!p.success) return Response.json({ error: "Send from and to as YYYY-MM-DD." }, { status: 400 });
  const w = window(); return Response.json({ mode: provider().mode, timeZone: BOOKING.timeZone, first: w.first, last: w.last, days: await availability(p.data.from, p.data.to) }, { headers: { "Cache-Control": "no-store" } });
}
