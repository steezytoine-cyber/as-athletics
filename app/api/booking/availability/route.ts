import { z } from "zod";
import { feed } from "@/lib/booking/engine";
import { current, LINK } from "@/lib/booking/server";
const date = z.iso.date(), Q = z.object({ from: date, to: date });
export async function GET(req: Request) {
  const p = Q.safeParse(Object.fromEntries(new URL(req.url).searchParams)); if (!p.success) return Response.json({ error: "Send from and to as YYYY-MM-DD." }, { status: 400 });
  const { shared, settings } = await current(); // bookings are practice only, so there are none to subtract until accounts exist
  return Response.json({ shared, ...feed(settings, req.headers.get(LINK), [], p.data.from, p.data.to, settings.sample ? "sample" : "dre") }, { headers: { "Cache-Control": "no-store" } });
}
