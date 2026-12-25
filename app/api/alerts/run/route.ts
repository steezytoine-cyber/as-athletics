import { tick } from "@/lib/alerts/alerts";
import { db } from "@/lib/booking/store";
import { coachReady, seal } from "@/lib/coach/auth";
export const maxDuration = 60;
/** The timer (vercel.json) runs this every 15 minutes. Vercel keeps it private: it has no public address. Running it an extra time changes nothing. */
export async function POST() { if (!coachReady()) return Response.json({ off: true }); const n = await tick(db, seal()); console.log("alerts", JSON.stringify(n)); return Response.json(n); }
