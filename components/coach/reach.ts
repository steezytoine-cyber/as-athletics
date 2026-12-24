/** Opens Dre's own texts or email with the words already written. The site itself never sends anything. */
export const mail = (c: string) => c.includes("@"), dial = (c: string) => c.replace(/[^\d+]/g, "");
export const message = (to: string, words: string, subject: string) => mail(to) ? `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(words)}` : `sms:${dial(to)}?&body=${encodeURIComponent(words)}`;
