// One number, T, runs the whole 3D journey: 0 hero, 1 dive, 2..5 equipment, 6 the statue, 7 the sign, 8 end.
export const ZONES = ["hero", "dive", "foundation", "discipline", "strength", "performance", "evolution", "arrival"] as const;
export const J = { target: 0, T: 0, vel: 0, px: 0, py: 0, sx: 0, sy: 0, load: 0, ready: false, frames: 0, shake: 0, on: true };
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const local = (i: number) => clamp(J.T - i);
if (typeof window !== "undefined") (window as unknown as { __J: typeof J }).__J = J;
let tops: number[] = [];
export const endOfJourney = () => tops[tops.length - 1] + innerHeight;
export function measure() {
  tops = ZONES.map((z) => { const e = document.querySelector(`[data-zone=${z}]`); return e ? e.getBoundingClientRect().top + scrollY : 0; });
  const last = document.querySelector("[data-zone=arrival]"); if (last) tops.push(last.getBoundingClientRect().bottom + scrollY - innerHeight);
}
export function readScroll() {
  if (!tops.length) measure();
  if (scrollY < tops[tops.length - 1] && J.T >= 8) J.T = 7.99;
  let i = 0; while (i < ZONES.length - 1 && scrollY >= tops[i + 1]) i++;
  J.target = i + clamp((scrollY - tops[i]) / Math.max(1, tops[i + 1] - tops[i]));
}
