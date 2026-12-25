import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { hasDatabase } from "@/lib/booking/store";
// One shared passcode until real accounts exist. Changing it in Vercel signs every device out.
export const COOKIE = "as_coach", DAYS = 30;
const code = () => process.env.COACH_PASSCODE ?? "";
export const coachReady = () => hasDatabase() && code().length >= 12;
const hash = (s: string) => createHash("sha256").update(s).digest(), same = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));
const sign = (exp: number) => createHmac("sha256", hash(`as-coach|${code()}`)).update(String(exp)).digest("base64url");
export const passes = (tried: string) => coachReady() && same(tried, code());
export const makeToken = (now = Date.now()) => { const exp = now + DAYS * 864e5; return `${exp}.${sign(exp)}`; };
export const validToken = (t: string | undefined, now = Date.now()) => { if (!t || !coachReady()) return false; const [exp, sig] = t.split("."); return !!sig && Number(exp) > now && same(sig, sign(Number(exp))); };
export const cookieOf = (req: Request) => req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
/** Changes whenever the passcode does. Dre’s phones carry it, so a new passcode also silences a lost one. */
export const seal = () => createHmac("sha256", hash(`as-coach|${code()}`)).update("alerts").digest("base64url");
/** Changes are only accepted from our own pages. */
export const fromUs = (req: Request) => { try { return new URL(req.headers.get("origin") ?? "").host === req.headers.get("host"); } catch { return false; } };
export const whoIs = (req: Request) => createHash("sha256").update(`as|${req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?"}`).digest("hex").slice(0, 24);
export const setCookie = (v: string, maxAge: number) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
