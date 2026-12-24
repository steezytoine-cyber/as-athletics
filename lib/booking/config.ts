// Everything Dre or Canvas Training still has to confirm lives here. These are practice values, not real ones.
export const BOOKING = {
  provider: "sandbox" as const,
  timeZone: "America/Chicago", // to confirm: the gym's time zone
  sessions: [{ minutes: 30, credits: 1 }, { minutes: 60, credits: 2 }], // to confirm
  step: 30, // the calendar is built from half hours
  leadHours: 12, // earliest a session can be booked before it starts
  daysAhead: 60,
  practiceCredits: 6,
};
export type Minutes = number;
export const creditsFor = (minutes: number) => BOOKING.sessions.find((s) => s.minutes === minutes)?.credits;
