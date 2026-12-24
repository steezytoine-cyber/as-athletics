import { z } from "zod";
import { PROGRAMS } from "@/components/site/content";
import { reserve } from "@/lib/booking/provider";
const B = z.object({ program: z.enum(PROGRAMS.map((p) => p.pic) as [string, ...string[]]), date: z.iso.date(), start: z.int().min(0).max(1439), minutes: z.int(), key: z.string().min(8).max(80) });
export async function POST(req: Request) {
  const p = B.safeParse(await req.json().catch(() => null)); if (!p.success) return Response.json({ ok: false, code: "bad-request", message: "Something was missing. Pick your time again." }, { status: 400 });
  const r = await reserve(p.data); return Response.json(r, { status: r.ok ? 200 : 409 });
}
