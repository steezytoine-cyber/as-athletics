// Gym sounds made in code. Silent until the visitor turns them on.
let ac: AudioContext | null = null, bus: GainNode, hum: GainNode, wind: GainNode, on = false;
const noise = (s: number) => { const b = ac!.createBuffer(1, ac!.sampleRate * s, ac!.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
export function setSound(v: boolean) {
  on = v;
  try {
    if (v && !ac) {
      ac = new AudioContext(); bus = ac.createGain(); bus.gain.value = 0;
      const comp = ac.createDynamicsCompressor(); bus.connect(comp).connect(ac.destination);
      hum = ac.createGain(); hum.gain.value = 0.05; hum.connect(bus);
      for (const f of [49, 98.4, 147]) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; const l = ac.createBiquadFilter(); l.frequency.value = 160; o.connect(l).connect(hum); o.start(); }
      const n = ac.createBufferSource(); n.buffer = noise(3); n.loop = true; const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 420; bp.Q.value = 0.7;
      wind = ac.createGain(); wind.gain.value = 0; n.connect(bp).connect(wind).connect(bus); n.start();
    }
    if (ac) { void ac.resume(); bus.gain.setTargetAtTime(v ? 0.9 : 0, ac.currentTime, 0.12); }
  } catch { /* sound is optional */ }
}
/** The whoosh, as loud as the scroll is fast. Each call also books its own fade-out, which the next call pushes back. So when the scene stops drawing (scrolled past, another app, a slow phone) it dies away instead of getting stuck. */
export const rush = (v: number) => { if (!on || !ac) return; const g = wind.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(Math.min(0.32, v), t, 0.08); g.setTargetAtTime(0, t + 0.2, 0.12); };
const ring = (f: number, d: number, g: number, type: OscillatorType = "sine") => { const o = ac!.createOscillator(), a = ac!.createGain(), t = ac!.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(bus); o.start(); o.stop(t + d); };
const hit = (len: number, freq: number, g: number) => { const n = ac!.createBufferSource(), l = ac!.createBiquadFilter(), a = ac!.createGain(), t = ac!.currentTime; n.buffer = noise(len); l.frequency.value = freq; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len); n.connect(l).connect(a).connect(bus); n.start(); };
export const clink = (g = 1) => { if (!on || !ac) return; const k = 0.95 + Math.random() * 0.1; [1870, 2743, 4132, 5870].forEach((f, i) => ring(f * k, 0.5 - i * 0.09, 0.05 * g)); hit(0.03, 6000, 0.12 * g); };
export const clack = () => { if (!on || !ac) return; ring(210, 0.16, 0.25, "triangle"); [990, 1530, 2380].forEach((f, i) => ring(f, 0.4 - i * 0.08, 0.06)); hit(0.06, 2600, 0.35); };
export const thud = () => { if (!on || !ac) return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.28); a.gain.setValueAtTime(0.9, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); o.connect(a).connect(bus); o.start(); o.stop(t + 0.6); hit(0.22, 700, 0.7); };
export const tap = (ms: number | number[] = 12) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };
