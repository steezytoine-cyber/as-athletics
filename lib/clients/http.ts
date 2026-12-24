// Shared by the client and coach routes: checks at the door, and answers nobody may keep a copy of.
import { z } from "zod";
import { hasDatabase } from "@/lib/booking/store";
import { cookieOf, fromUs, validToken } from "@/lib/coach/auth";
export const NO = { "Cache-Control": "no-store" };
export const say = (message: string, status: number, code?: string) => Response.json({ message, code }, { status, headers: NO });
export const give = (body: object, cookies: string[] = []) => { const h = new Headers(NO); for (const c of cookies) h.append("Set-Cookie", c); return Response.json(body, { headers: h }); };
export const oneLine = (max: number, what: string) => z.string().trim().min(1, `Add ${what}.`).max(max, `That ${what.replace(/^an? /, "")} is too long.`).transform((s) => s.replace(/\s+/g, " "));
export const NAME = oneLine(60, "a name"), CONTACT = oneLine(120, "a phone number or email");
export const read = async <T>(req: Request, shape: z.ZodType<T>) => { const p = shape.safeParse(await req.json().catch(() => null)); return p.success ? { data: p.data } : { no: say(p.error.issues[0]?.message ?? "Something in there isn’t right.", 400) }; };
/** Null means go ahead. */
export const coachOnly = (req: Request, change = true) => (!validToken(cookieOf(req)) || (change && !fromUs(req)) ? say("Sign in first.", 401) : null);
export const visitor = (req: Request) => (!hasDatabase() ? say("Client accounts aren’t switched on here.", 503, "off") : !fromUs(req) ? say("Open this from the A.S. Athletics site.", 403) : null);
export const isId = (s: string) => z.uuid().safeParse(s).success;
