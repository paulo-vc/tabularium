import { useEffect, useState, type CSSProperties } from 'react';

/** As cores de uma área de monstros: o fundo, os painéis, as linhas, o texto e o destaque. */
export interface Theme {
  id: string;
  name: string;
  bg: string;
  panel: string;
  panel2: string;
  line: string;
  ink: string;
  dim: string;
  accent: string;
  /** O texto sobre o destaque. */
  onAccent: string;
  /** Fundo claro: a textura escurece em vez de clarear. */
  light?: boolean;
}
/** As cores que a pessoa muda no tema personalizado. */
export const THEME_COLORS = [
  ['bg', 'Fundo'],
  ['panel', 'Painel'],
  ['panel2', 'Painel de cima'],
  ['line', 'Linhas'],
  ['ink', 'Texto'],
  ['dim', 'Texto apagado'],
  ['accent', 'Destaque'],
  ['onAccent', 'Texto no destaque'],
] as const satisfies readonly (readonly [keyof Theme, string])[];
export const CUSTOM = 'personalizado';

const theme = (id: string, name: string, colors: string, light = false): Theme => {
  const [bg, panel, panel2, line, ink, dim, accent, onAccent] = colors.split(' ') as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  return { id, name, bg, panel, panel2, line, ink, dim, accent, onAccent, ...(light && { light }) };
};
/** Os temas da Eclipse, a ficha de onde esta interface veio. */
export const ECLIPSE_THEMES: readonly Theme[] = [
  theme('eclipse', 'Eclipse', '#0e1218 #151c25 #1b232e #2a3441 #e7e3da #8b96a5 #e0a641 #17110a'),
  theme('guilda', 'Guilda', '#101613 #18201c #212b26 #38453d #ddd7c6 #9fa694 #d2ab5c #1a1408'),
  theme(
    'guilda-dia',
    'Guilda de dia',
    '#a89e87 #cfc6b0 #bfb59d #9c9077 #1b1e18 #4b4e40 #144c37 #f8f4e6',
    true,
  ),
  theme('lua', 'Lua', '#0b1120 #121b30 #182342 #26365c #dde6f5 #8496b5 #a9c8f0 #0a1020'),
  theme('sol', 'Sol', '#1a1206 #251905 #312008 #4a340c #f6ead4 #b39a6b #f5a524 #1a1206'),
  theme('abismo', 'Abismo', '#0a0612 #130c22 #1a1230 #2e2050 #e6dcf7 #8f7cb0 #b57bf0 #0a0612'),
  theme('sangue', 'Sangue', '#120809 #1b0e10 #241417 #3d1f23 #f2dede #a67f83 #e04a4a #120809'),
  theme('floresta', 'Floresta', '#08120e #0f1d17 #142620 #24453a #e0ece5 #82a395 #5fc98d #06120c'),
  theme('gelo', 'Gelo', '#a5a7aa #cccccc #b8bec4 #909ba5 #0f1820 #384652 #145079 #f2f6fa', true),
  theme('magma', 'Magma', '#150b06 #1f1008 #29160c #452213 #f7e3d5 #ad8471 #ff7a2f #150b06'),
  theme('espirito', 'Espírito', '#041413 #0a201d #0f2a26 #1d4741 #dcf2ee #7fa8a2 #4fd8c4 #041413'),
  theme(
    'pergaminho',
    'Pergaminho',
    '#a39d92 #c6c1b6 #bbb3a3 #918771 #1d1711 #4c4235 #652218 #fdf6e8',
    true,
  ),
  theme('real', 'Real', '#100a18 #1a1026 #221633 #3a2450 #f0e2f5 #a389b5 #e5a3d0 #100a18'),
  theme('vazio', 'Vazio', '#000000 #0a0a0a #141414 #2e2e2e #f2f2f2 #8a8a8a #ffffff #000000'),
];
/** As cores do espaço, para o Vácuo. */
/** Os temas do faroeste, tirados das paisagens da ficha de Sacramento. */
export const WESTERN_THEMES: readonly Theme[] = [
  theme('saloon', 'Saloon', '#140d08 #1e140d #2a1d13 #4a3524 #f0e2c4 #b39c78 #d9a04a #1a1006'),
  theme('poeira', 'Poeira', '#1a110a #261a10 #342417 #573f28 #f3e6cd #bda37c #e0803c #1a0d05'),
  theme(
    'sangue-seco',
    'Sangue seco',
    '#130a08 #1d100d #291814 #4c2a23 #f1dfd2 #b08d80 #d2553c #160603',
  ),
  theme('cova', 'Cova rasa', '#0d0f0d #151915 #1e241e #363f35 #e3e6d8 #98a08d #b9c26a #10130a'),
  theme(
    'noite',
    'Noite no sertão',
    '#0b0f17 #121824 #1a2333 #2f3d54 #e2e6ee #8f9bb0 #e3b45c #171006',
  ),
  theme(
    'cartaz',
    'Cartaz de procurado',
    '#b59a6b #dcc79b #cbb383 #9a7f52 #20150c #5a452c #7c1f16 #f8ecd2',
    true,
  ),
];
export const SPACE_THEMES: readonly Theme[] = [
  theme('fosforo', 'Fósforo', '#060f0c #0b1814 #112520 #234038 #dcf0ea #86a79d #8fe0cf #05120e'),
  theme('nave', 'Nave-mãe', '#0b0d0f #14181b #1d2327 #363f45 #e4eaec #94a0a6 #f2b84b #171006'),
  theme('colonia', 'Colônia', '#140e06 #1f170c #2a2013 #493923 #f4e8d5 #b19c7c #ffbd73 #1a1005'),
  theme('casulo', 'Casulo', '#0b0f05 #141a0a #1d2610 #37461d #e8eeda #98a47c #b8e04a #0d1204'),
  theme('sirene', 'Sirene', '#140607 #1f0c0d #2b1314 #502325 #f6e0dc #b28983 #ff7f6b #1a0605'),
  theme(
    'criogenia',
    'Criogenia',
    '#070d14 #0e1822 #152431 #29405a #e0ebf5 #8aa0b5 #7cc9ff #05101a',
  ),
  theme('neon', 'Neon', '#10060f #1b0d1a #271426 #4a2646 #f8e2f2 #b388a9 #ff9fce #1a0714'),
  theme('sonda', 'Sonda', '#0a0713 #130f20 #1c172f #352c56 #eae5f8 #978db5 #cdb9ff #0c0817'),
  theme(
    'laboratorio',
    'Laboratório',
    '#a9b0b2 #d3d7d8 #c0c6c8 #929b9e #11181a #3d484b #0f5c5c #f1f8f8',
    true,
  ),
  theme('vacuo', 'Vácuo', '#000000 #0a0a0a #141414 #2e2e2e #f2f2f2 #8a8a8a #ffffff #000000'),
];

const isHex = (text: unknown): text is string =>
  typeof text === 'string' && /^#[0-9a-f]{6}$/i.test(text);
const brightness = (hex: string) =>
  [1, 3, 5].reduce(
    (sum, at, index) =>
      sum + parseInt(hex.slice(at, at + 2), 16) * ([0.299, 0.587, 0.114][index] ?? 0),
    0,
  );

/** O tema que o Mestre escolheu neste aparelho, e o que ele inventou. */
export function useTheme(system: string, themes: readonly Theme[]) {
  const key = `tabularium:monstros:${system}`;
  const [base] = themes as readonly [Theme];
  const [choice, setChoice] = useState<{ id: string; custom: Theme }>(() => {
    const custom = { ...base, id: CUSTOM, name: 'Personalizado' };
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}') as {
        id?: unknown;
        custom?: Partial<Record<keyof Theme, unknown>>;
      };
      for (const [color] of THEME_COLORS) {
        const value = saved.custom?.[color];
        if (isHex(value)) custom[color] = value;
      }
      return { id: typeof saved.id === 'string' ? saved.id : base.id, custom };
    } catch {
      return { id: base.id, custom };
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(choice));
    } catch {
      // Sem armazenamento, o tema vale só enquanto a página está aberta.
    }
  }, [key, choice]);
  const custom = { ...choice.custom, light: brightness(choice.custom.bg) > 120 };
  const current =
    choice.id === CUSTOM ? custom : (themes.find(({ id }) => id === choice.id) ?? base);
  return {
    current,
    all: [...themes, custom],
    pick: (id: string) => setChoice((now) => ({ ...now, id })),
    /** Abre o tema de agora para mudar as cores. */
    customize: () =>
      setChoice({ id: CUSTOM, custom: { ...current, id: CUSTOM, name: 'Personalizado' } }),
    paint: (color: (typeof THEME_COLORS)[number][0], value: string) =>
      setChoice((now) => ({ id: CUSTOM, custom: { ...now.custom, [color]: value } })),
  };
}

export const themeStyle = (one: Theme) =>
  ({
    '--bg': one.bg,
    '--bg2': one.panel2,
    '--pan': one.panel,
    '--pan2': one.panel2,
    '--ln': one.line,
    '--ln2': `color-mix(in srgb, ${one.accent} 45%, ${one.line})`,
    '--ink': one.ink,
    '--dim': one.dim,
    '--ac': one.accent,
    '--on': one.accent,
    '--onk': one.onAccent,
    colorScheme: one.light ? 'light' : 'dark',
  }) as CSSProperties;
