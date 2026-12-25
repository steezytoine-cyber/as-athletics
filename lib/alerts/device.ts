import { z } from "zod";
const b64 = (min: number, max: number) => z.string().min(min).max(max).regex(/^[A-Za-z0-9_-]+=*$/);
/** What a phone sends when it signs up for alerts. */
export const DEVICE = z.object({ endpoint: z.url().max(1000), p256dh: b64(80, 100), auth: b64(20, 30), name: z.string().trim().min(1).max(40), zone: z.string().max(60).refine((t) => { try { new Intl.DateTimeFormat("en-US", { timeZone: t }); return true; } catch { return false; } }) });
