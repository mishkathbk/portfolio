// Tiny synthesised UI sounds — no audio files needed.
let ctx: AudioContext | null = null;
let enabled = false;

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (on) {
    try {
      ctx = ctx ?? new AudioContext();
      void ctx.resume();
    } catch {
      enabled = false;
    }
  }
}

const NOTES: Record<string, number[]> = {
  smile: [660, 880],
  wow: [440, 990],
  wink: [880, 660],
  hmm: [330, 300],
  laugh: [700, 900, 760, 980],
};

export function blip(kind: string) {
  if (!enabled || !ctx) return;
  const c = ctx;
  (NOTES[kind] ?? NOTES.smile).forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + i * 0.09;
    o.type = "sine";
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.08);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.18);
  });
}
