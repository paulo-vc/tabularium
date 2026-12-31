/* O tema da página, fora das fichas, e o fundo em volta da ficha aberta. */
import { loja } from './loja';
import { useSyncExternalStore } from 'react';
import { CENAS, cenaDe } from './cenas';
import { mini } from './mini';
import type { F } from './tipos';
import { Mod, Tg, cvar, useApp } from './ui';
/** chave, nome, o que é, cor e cenário */
export const TEM: [string, string, string, string, string][] = [
  ['ordem', 'Segunda Ordem', 'O de sempre, preto e vermelho', '#b83417', ''],
  ['higan', 'Higan', 'Santuário e sol vermelho', '#d0142f', 'santuario'],
  ['vila', 'Kawamukai', 'Vilarejo à noite', '#d98a3a', 'vilarejo'],
  ['bambu', 'Mata de bambu', 'Névoa e lua', '#5a9e6a', 'mata'],
  ['vigilia', 'A Vigília', 'Círculo de pedras', '#4f8a86', 'pedras'],
  ['krampus', 'A Noite do Krampus', 'Cabana na nevasca', '#c08b4f', 'neve'],
  ['caso', 'Quadro de pistas', 'Fotos e linha vermelha', '#c23a2c', 'quadro'],
  ['cidade', 'Rua na chuva', 'Neon e reflexo', '#b061e0', 'rua'],
  ['arquivo', 'Arquivo', 'Corredor de estantes', '#b8935a', 'arquivo'],
  ['exec', 'Executor', 'Carne e ferrugem', '#c4161c', 'sangue'],
  ['anal', 'Analista', 'O olho e os sigilos', '#4379c6', 'conhecimento'],
  ['vigi', 'Vigilante', 'Raios', '#5fa83e', 'energia'],
  ['mar', 'Fundo do mar', 'Talasso', '#2f8fd0', 'talasso'],
  ['medo', 'Névoa', 'Vultos ao longe', '#9aa0ad', 'medo'],
  ['cristal', 'Cristal', 'Catáclise', '#8b6fe0', 'cataclise'],
  ['poco', 'Poço', 'Visto do fundo', '#7a9a9e', 'poco'],
];
const K = 'op2:tema',
  B = { t: 'ordem', f: true },
  le = (): typeof B => {
    try {
      const o = JSON.parse(loja.getItem(K) ?? '{}') as Partial<typeof B>;
      return { t: TEM.some((q) => q[0] === o.t) ? o.t! : 'ordem', f: o.f !== false };
    } catch {
      return B;
    }
  };
let v: typeof B & { s?: string } = le();
const ouve = new Set<() => void>(),
  poe = (o: Partial<typeof B>) => {
    v = { ...v, ...o };
    try {
      loja.setItem(K, JSON.stringify({ t: v.t, f: v.f }));
    } catch {
      /**/
    }
    ouve.forEach((g) => g());
  };
/** Gira a cor do cenário, para combinar com o perfil. */
export const GIRA: Record<string, string> = {
  anal: 'hue-rotate(172deg)',
  vigi: 'hue-rotate(-160deg)',
};
/** Enquanto uma campanha está aberta, a página usa o tema dela. */
export const porSobre = (s: string) => {
  if ((v.s ?? '') !== s) {
    v = { ...v, s };
    ouve.forEach((g) => g());
  }
};
export const useTema = () => {
  const x = useSyncExternalStore(
    (g) => {
      ouve.add(g);
      return () => {
        ouve.delete(g);
      };
    },
    () => v,
  );
  return { ...x, q: (TEM.find((q) => q[0] === x.s) ?? TEM.find((q) => q[0] === x.t))! };
};
/** Fica atrás de tudo. Com ficha aberta, usa o cenário dela. */
export function Fundo({ f }: { f: F | null }) {
  const x = useTema();
  if (f) {
    if (!x.f) return null;
    const c = cenaDe(f),
      u = f.vis.bg || f.vis.fi || (c ? CENAS[c][2] : mini(`k-${f.vis.l}`));
    return u ? (
      <div className="fnd fic" aria-hidden="true">
        <i style={{ backgroundImage: `url(${u})` }} />
      </div>
    ) : null;
  }
  return x.q[4] ? (
    <div className="fnd" aria-hidden="true">
      <i style={{ backgroundImage: `url(${CENAS[x.q[4]][2]})`, filter: GIRA[x.q[0]] }} />
    </div>
  ) : null;
}
export function EscolheTema() {
  const x = useTema(),
    { close } = useApp();
  return (
    <Mod
      t="Tema da página"
      w={900}
      foot={
        <button className="b p gr" onClick={close}>
          Pronto
        </button>
      }
    >
      <div className="grid gap-4">
        <p className="di">
          Muda a página fora das fichas. As fichas continuam com o visual de cada uma.
        </p>
        <div className="tmg">
          {TEM.map(([k, n, d, c, z]) => (
            <button
              key={k}
              type="button"
              className={x.t === k ? 'on' : ''}
              aria-pressed={x.t === k}
              style={cvar(c)}
              onClick={() => poe({ t: k })}
            >
              <i
                aria-hidden="true"
                style={z ? { backgroundImage: `url(${CENAS[z][2]})`, filter: GIRA[k] } : undefined}
              />
              <span>
                <b>{n}</b>
                <small>{d}</small>
              </span>
            </button>
          ))}
        </div>
        <Tg
          l="Fundo em volta da ficha combina com ela"
          x="Usa o cenário da ficha aberta, desfocado"
          v={x.f}
          on={(z) => poe({ f: z })}
        />
      </div>
    </Mod>
  );
}
