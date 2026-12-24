// Fixed rules only. Everything Dre can change (hours, private links, time off, spot, notice) lives in settings.ts and is edited at /coach.
export const BOOKING = {
  sessions: [{ minutes: 30, credits: 1 }, { minutes: 60, credits: 2 }], // confirmed by Dre, 2026-12-24
  step: 30, // the calendar is built from half hours
  practiceCredits: 6,
};
export const creditsFor = (minutes: number) => BOOKING.sessions.find((s) => s.minutes === minutes)?.credits;
