/* Missões escritas pela pessoa. Mesma forma das prontas. */
import { loja } from './loja';
import { useSyncExternalStore } from 'react';
import { PER } from './base';
import { MIS, type Mis } from './prontos';
import { uid } from './tipos';
export interface MisP extends Mis {
  id: string;
}
const KY = 'op2:missoes',
  tx = (v: unknown, m: number) => (typeof v === 'string' ? v.slice(0, m) : ''),
  ob = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>,
  ar = (v: unknown, m: number): unknown[] => (Array.isArray(v) ? v.slice(0, m) : []),
  li = (v: unknown) => (Array.isArray(v) ? (v as unknown[]) : []);
export const lerMis = (v: unknown): MisP | null => {
  const o = ob(v),
    a = ar(o.a, 10).map((q): Mis['a'][0] => {
      const z = li(q),
        c = ar(z[3], 12)
          .map((w) => tx(w, 60))
          .filter(Boolean);
      return [tx(z[0], 80), tx(z[1], 2000), tx(z[2], 400), ...(c.length ? [c] : [])] as Mis['a'][0];
    }),
    c = tx(o.c, 7);
  return typeof o.n === 'string' && Array.isArray(o.a)
    ? {
        id: tx(o.id, 20) || uid(),
        n: tx(o.n, 80),
        c: /^#[0-9a-f]{6}$/i.test(c) ? c : '#b83417',
        x: tx(o.x, 900),
        o: tx(o.o, 600),
        v: tx(o.v, 6000),
        a: a.length ? a : [['', '', '']],
        l: ar(o.l, 40).map((q): Mis['l'][0] => {
          const z = li(q);
          return [
            tx(z[0], 100),
            tx(z[1], 900),
            ar(z[2], 30).map((w) => {
              const y = li(w),
                p = tx(y[0], 12),
                cd = tx(y[3], 160);
              return [
                PER.some((r) => r[0] === p) ? p : 'perc',
                Math.max(0, Math.min(40, Math.round(Number(y[1])) || 0)),
                tx(y[2], 900),
                ...(cd ? [cd] : []),
              ] as [string, number, string, string?];
            }),
            ar(z[3], 12).map((w) => {
              const y = li(w);
              return [tx(y[0], 60), tx(y[1], 600)] as [string, string];
            }),
            tx(z[4], 900),
            tx(z[5], 900),
          ];
        }),
        cr: [...new Set(a.flatMap((q) => q[3] ?? []))],
        f: ar(o.f, 12).map((q) => {
          const z = li(q);
          return [tx(z[0], 80), tx(z[1], 900)] as [string, string];
        }),
      }
    : null;
};
let v: MisP[] = (() => {
  try {
    const q = JSON.parse(loja.getItem(KY) ?? '[]');
    return Array.isArray(q)
      ? q
          .slice(0, 100)
          .map(lerMis)
          .filter((x): x is MisP => !!x)
      : [];
  } catch {
    return [];
  }
})();
const ou = new Set<() => void>(),
  poe = (q: MisP[]) => {
    v = q;
    let ok = true;
    try {
      loja.setItem(KY, JSON.stringify(q));
    } catch {
      ok = false;
    }
    ou.forEach((g) => g());
    return ok;
  };
export const useMis = () =>
  useSyncExternalStore(
    (g) => {
      ou.add(g);
      return () => {
        ou.delete(g);
      };
    },
    () => v,
  );
export const gravaM = (m: MisP) => {
  const z = lerMis(m);
  return z
    ? poe(v.some((q) => q.id === z.id) ? v.map((q) => (q.id === z.id ? z : q)) : [z, ...v])
    : false;
};
export const tiraM = (id: string) => poe(v.filter((q) => q.id !== id));
/** A missão que está valendo: pronta ou da pessoa. */
export const misDa = (m: { mis: number; mk?: string }): Mis | undefined =>
  m.mk ? v.find((q) => q.id === m.mk) : MIS[m.mis];
export const novaM = (o: Partial<Mis> = {}): MisP => ({
  n: '',
  c: '#b83417',
  x: '',
  o: '',
  v: '',
  a: [['', '', '']],
  l: [],
  cr: [],
  f: [],
  ...structuredClone(o),
  id: uid(),
});
/* ---------- ideias ---------- */
const s = (x: string) =>
    x
      .trim()
      .split('|')
      .map((q) => q.trim()),
  de = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];
const LUG = s(
  `uma pensão com um quarto a mais do que na planta|um hospital fechado que ainda atende à noite|uma escola na semana de férias|uma represa que baixou e mostrou a cidade antiga|um cinema de rua que passa sempre o mesmo filme|um sítio sem sinal, com a luz da cozinha acesa|um prédio em que o elevador para no andar que não existe|uma igreja que mudou de lugar|um ônibus parado no acostamento, com os cintos fechados|um ferro-velho que compra coisas de quem morreu`,
);
const INC = s(
  `Três pessoas acordaram com a mesma lembrança, e ela não é de nenhuma das três|Alguém ligou pedindo ajuda, do telefone de quem já foi enterrado|Uma criança voltou depois de vinte anos, com a mesma idade|Todo mundo do lugar parou de falar um nome|Os vizinhos começaram a sonhar com a mesma porta|Um corpo apareceu, e a pessoa está viva|Uma gravação mostra o grupo lá, na semana que vem|As fotos do lugar perderam uma pessoa, e só uma mulher percebeu`,
);
const QUM = s(
  `alguém da família, para trazer uma pessoa de volta|um grupo que se acha escolhido|uma pessoa que só queria parar de sentir dor|quem chamou vocês|uma criança, sem saber o que estava fazendo|ninguém: a coisa sempre esteve lá, e só acordou`,
);
const VIR = s(
  `a vítima pediu para isso acontecer|o ritual ainda não acabou, e o grupo é a última parte|a criatura está protegendo o lugar de algo pior|quem parece culpado é o único que tentou impedir|tudo já aconteceu uma vez, e falhou por causa de uma pessoa do grupo|o preço de resolver é alguém ser esquecido`,
);
/** Um esqueleto pronto para mexer: três cenas, três lugares e dois finais. */
export const ideia = (): MisP => {
  const lg = de(LUG),
    i = de(INC),
    q = de(QUM),
    z = de(VIR),
    S = (t: string) => t[0].toUpperCase() + t.slice(1),
    T = lg
      .replace(/^(um|uma) /, '')
      .split(/[ ,]/)
      .slice(0, 1)[0];
  return novaM({
    n: `O caso ${/^um /.test(lg) ? 'do' : 'da'} ${T}`,
    x: `${i}. O rastro leva a ${lg}.`,
    o: 'Descobrir o que aconteceu e impedir que se repita.',
    v: `Quem começou foi ${q}. A virada: ${z}.`,
    a: [
      [
        'A chegada',
        `O grupo chega a ${lg}. Mostre uma coisa normal demais e uma coisa fora do lugar. Alguém de lá quer que vão embora.`,
        'Quando o grupo achar a primeira prova de que não foi acidente.',
      ],
      [
        'O que ninguém conta',
        `As pistas apontam para ${q}. Aqui o perigo aparece pela primeira vez, e machuca.`,
        'Quando o grupo entender a virada.',
      ],
      [
        'A escolha',
        `${S(z)}. O grupo decide o que fazer, e o tempo está acabando.`,
        'Quando alguém pagar o preço.',
      ],
    ],
    l: [
      [
        'A entrada',
        'O primeiro lugar que o grupo vê.',
        [
          ['perc', 7, 'Alguém passou por aqui há pouco, com pressa.'],
          ['intu', 9, 'Quem recebeu vocês está com medo de outra pessoa, não de vocês.'],
        ],
        [],
        '',
      ],
      [
        'Onde aconteceu',
        'O lugar do incidente.',
        [
          ['pesq', 8, 'Falta um objeto, e a marca dele na poeira é recente.'],
          ['ocul', 10, 'Foi um ritual, e ele parou no meio.', 'Só depois de achar o objeto'],
        ],
        [],
        '',
      ],
      [
        'O quarto trancado',
        'Onde está a verdade.',
        [
          ['crime', 9, 'A tranca foi posta por fora.'],
          ['med', 8, 'O sangue é de duas pessoas.'],
        ],
        [],
        '',
      ],
    ],
    f: [
      ['Impediram', 'O lugar volta ao normal, e uma pessoa fica devendo a vida ao grupo.'],
      ['Chegaram tarde', 'Acontece de novo, em outro lugar. Agora sabem o nome do grupo.'],
    ],
  });
};
