/* Sons curtos, feitos na hora. Começam desligados. */
import { loja } from './loja';
let x: AudioContext | null = null,
  lig = false;
try {
  lig = loja.getItem('op2:som') === '1';
} catch {
  /* sem memória */
}
export const somLig = () => lig,
  trocaSom = () => {
    lig = !lig;
    try {
      loja.setItem('op2:som', lig ? '1' : '0');
    } catch {
      /**/
    }
    if (lig) som('ok');
    return lig;
  };
const S: Record<string, [number, number, number, OscillatorType][]> = {
  ok: [
    [392, 0, 0.09, 'triangle'],
    [523, 0.08, 0.14, 'triangle'],
  ],
  dado: Array.from(
    { length: 7 },
    (_, i) =>
      [140 + ((i * 97) % 160), i * 0.075, 0.035, 'triangle'] as [
        number,
        number,
        number,
        OscillatorType,
      ],
  ),
  as: [
    [70, 0, 1.3, 'sine'],
    [105, 0.15, 1.1, 'triangle'],
    [233, 0.5, 0.8, 'sine'],
  ],
  cl: [
    [392, 0, 0.3, 'sine'],
    [494, 0.14, 0.3, 'sine'],
    [587, 0.28, 0.6, 'sine'],
  ],
  ruim: [
    [180, 0, 0.12, 'sawtooth'],
    [110, 0.1, 0.3, 'sawtooth'],
  ],
};
export function som(k: string) {
  if (!lig || !S[k]) return;
  try {
    x ??= new AudioContext();
    void x.resume();
    const t = x.currentTime;
    for (const [f, a, d, w] of S[k]) {
      const o = x.createOscillator(),
        g = x.createGain();
      o.type = w;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.06, t + a);
      g.gain.exponentialRampToValueAtTime(0.0008, t + a + d);
      o.connect(g).connect(x.destination);
      o.start(t + a);
      o.stop(t + a + d + 0.02);
    }
  } catch {
    /* sem áudio */
  }
}
