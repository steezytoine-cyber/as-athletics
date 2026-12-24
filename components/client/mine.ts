// What a client's own session is called and what cancelling it does. The calendar and the locker say it the same way.
import type { Session } from "@/lib/booking/sessions";
import { canCancel } from "@/lib/booking/engine";
import { clock } from "@/lib/booking/time";
type S = Pick<Session, "credits" | "startsAt"> & Partial<Pick<Session, "state" | "back" | "lateUses" | "cancelHours">>;
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const span = (a: number, m: number) => `${clock(a)} to ${clock(a + m)}`;
/** Cancelling it now would use up its credits. */
export const uses = (s: S) => s.state === "booked" && !!s.lateUses && s.credits > 0 && !canCancel(s.startsAt, s.cancelHours ?? 24);
export const ended = (s: S) => s.state === "cancelled" ? "Cancelled" : s.state === "late" ? `Cancelled late${s.credits ? s.back ? ", credits back" : `, ${plural(s.credits, "credit")} used` : ""}` : s.state === "noshow" ? `Missed${s.credits && s.back ? ", credits back" : ""}` : s.state === "declined" ? "Dre couldn’t make it, credits back" : "Done";
export const sureText = (s: S, used: boolean) => used ? `It’s under ${s.cancelHours} hours away, so your ${plural(s.credits, "credit")} won’t come back. Cancel anyway?` : s.credits ? `Cancel it? Your ${plural(s.credits, "credit")} will come back.` : "Cancel it?";
