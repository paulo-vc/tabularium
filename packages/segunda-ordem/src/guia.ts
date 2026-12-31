/* O passo a passo de criação. Para mudar um texto do guia, é só mexer aqui. */
import { MAXA, MAXP, PATN, pat, vidaDe } from './base';
import { bonV, habsV, nomesV, ocks, vocD } from './dados-meuvo';
import { aprim, ehAp, habP, poeH, uid, type Modo, type S } from './tipos';
export interface Ps {
  a: string;
  t: string;
  x: string;
  d: string;
}
export interface Md {
  k: string;
  n: string;
  x: string;
  modo: Modo;
  nv: number;
  l: 1 | 2 | 3 | 6;
  c: string;
  at: number;
  pe: string;
}
/** Os modelos. at é quantos passos de atributo, pe quantos de perícia, contados nas fichas prontas. */
export const MODELOS: Md[] = [
  {
    k: 'ato1',
    n: 'Ídolo de Pedra, Ato I',
    x: 'Nível 2, gente comum. Folha preta com etiqueta rasgada.',
    modo: 'playtest',
    nv: 2,
    l: 1,
    c: '#b83417',
    at: 2,
    pe: '8',
  },
  {
    k: 'ato2',
    n: 'Ídolo de Pedra, Ato II',
    x: 'Nível 6, agente da Ordo Realitas. A mesma folha preta.',
    modo: 'playtest',
    nv: 6,
    l: 1,
    c: '#3f76c0',
    at: 3,
    pe: '18 a 24',
  },
  {
    k: 'kra',
    n: 'A Noite do Krampus',
    x: 'O playtest novo. Perfil, vocação e ocupação, com quatro patamares de nível.',
    modo: 'krampus',
    nv: 1,
    l: 2,
    c: '#c08b4f',
    at: 2,
    pe: '',
  },
  {
    k: 'vig',
    n: 'A Vigília',
    x: 'Medieval, nível 3. Pedra, trança celta e outras perícias.',
    modo: 'vigilia',
    nv: 3,
    l: 3,
    c: '#4f8a86',
    at: 2,
    pe: '12 a 15',
  },
  {
    k: 'hig',
    n: 'Higan',
    x: 'A campanha em Kawamukai. Nível 2, terror japonês, com as regras do guia de criação.',
    modo: 'higan',
    nv: 2,
    l: 6,
    c: '#c8102e',
    at: 2,
    pe: '10 a 12',
  },
  {
    k: 'livre',
    n: 'Ficha Personalizada',
    x: 'Sem limite. Crie perícias, troque nomes, monte do seu jeito.',
    modo: 'livre',
    nv: 1,
    l: 1,
    c: '#7a4fd0',
    at: 0,
    pe: '',
  },
];
const MK = (k: string) => MODELOS.find((q) => q.k === k)!;
export const modDe = (modo: Modo, nv: number) =>
  MK(
    modo === 'livre'
      ? 'livre'
      : modo === 'vigilia'
        ? 'vig'
        : modo === 'krampus'
          ? 'kra'
          : modo === 'higan'
            ? 'hig'
            : nv >= 6
              ? 'ato2'
              : 'ato1',
  );
/** Vida da vocação: Resoluto dá PD e Robusto dá PV. */
export const vidaK = (s: Pick<S, 'nat' | 'nv' | 'at' | 'voc' | 'nlv'>): [number, number] => {
  const [a, b] = vidaDe(s.nat, s.nv, s.at.f, s.at.e, s.nlv),
    [c, d] = bonV(s.voc, pat(s.nv));
  return [a + c, b + d];
};
/** Itens do começo, um por linha, sem repetir. */
const poeIt = (l: S['it'], t = ''): S['it'] => [
  ...l,
  ...t
    .split('\n')
    .map((q) => q.trim())
    .filter((q) => q && !l.some((z) => z.n === q))
    .map((n) => ({ id: uid(), n: n.slice(0, 80), e: 1, x: '' })),
];
/** Põe os números da ocupação: atributos, perícias, áreas de aptidão e vida. */
export const poeOcup = (s: S, n: string): S => {
  const o = ocks().find((q) => q.n === n);
  if (!o) return { ...s, ocup: n };
  const per = Object.fromEntries(
      Object.keys(s.per).map((k) => [
        k,
        o.per.includes(k) || (k === 'apt' && o.apt.length > 0) ? 6 : 4,
      ]),
    ) as S['per'],
    z: S = {
      ...s,
      ocup: n,
      at: { f: o.at[0], m: o.at[1], e: o.at[2] },
      per,
      apt: o.apt[0] ?? '',
      px: [
        ...s.px.filter((q) => !/^Aptidão/.test(q.n)),
        ...o.apt
          .slice(1)
          .map((a) => ({ id: uid(), n: `Aptidão (${a})`, a: 'm' as const, d: 6 as const })),
      ],
      oc: s.oc.filter((k) => !o.per.includes(k)),
      nat: o.nat,
      cap: o.at[0],
      it: poeIt(s.it, o.it),
    },
    [pv, pd] = vidaK(z);
  return { ...z, pv, pvM: pv, pd, pdM: pd };
};
/** Troca a vocação e a habilidade que vem com ela. */
export const poeVoc = (s: S, n: string): S => {
  const p = pat(s.nv),
    ns = nomesV(),
    sai = s.hab.filter((q) => q.vz || (s.modo === 'krampus' && ns.has(q.n))),
    v = habsV(n, p, s.liv)
      .map(poeH)
      .map((q) =>
        aprim(
          q,
          sai.some((z) => z.n === q.n && ehAp(z)),
        ),
      ),
    h = s.hab.filter((q) => !sai.includes(q)),
    z: S = {
      ...s,
      voc: n,
      hab: v.length ? [...h.slice(0, 1), ...v, ...h.slice(1)] : h,
      it: poeIt(
        s.voc === n
          ? s.it
          : s.it.filter(
              (q) => q.x || q.e !== 1 || !(vocD(s.voc)?.it ?? '').split('\n').includes(q.n),
            ),
        vocD(n)?.it,
      ),
    },
    [a, b] = sai.length ? bonV(s.voc, p) : [0, 0],
    [c, d] = bonV(n, p);
  return somaV(z, c - a, d - b);
};
const somaV = (z: S, pv: number, pd: number): S =>
  pv || pd
    ? {
        ...z,
        pvM: Math.max(1, z.pvM + pv),
        pv: Math.max(1, z.pv + pv),
        pdM: Math.max(0, z.pdM + pd),
        pd: Math.max(0, z.pd + pd),
      }
    : z;
/** Mudar o nível: a habilidade da vocação cresce. Os pontos de PV e PD ficam para a pessoa distribuir. */
export const mudaNv = (s: S, nv: number): S => cresceV(s, nv);
/** Só o nome da ocupação, e os itens que a pessoa pôs nela. */
export const nomeOcup = (s: S, n: string): S => ({
  ...s,
  ocup: n,
  it: poeIt(s.it, ocks().find((q) => q.n === n)?.it),
});
/** Fora do Krampus, quando o patamar muda, a habilidade da vocação cresce, se a pessoa não mexeu no texto. */
export const cresceV = (s: S, nv: number): S => {
  const a = pat(s.nv),
    b = pat(nv);
  if (a === b) return { ...s, nv };
  const v = habsV(s.voc, a, s.liv),
    w = habsV(s.voc, b, s.liv),
    [c, d] = bonV(s.voc, a),
    [e, f] = bonV(s.voc, b),
    tem = s.modo === 'krampus' || s.hab.some((h) => h.vz),
    pv = tem ? e - c : 0,
    pd = tem ? f - d : 0;
  return {
    ...s,
    nv,
    pvM: s.pvM + pv,
    pdM: s.pdM + pd,
    hab: s.hab.map((h) => {
      const i =
          h.vz || s.modo === 'krampus'
            ? v.findIndex((q) => q.n === h.n && q.x === aprim(h, false).x)
            : -1,
        n = w[i];
      return n ? aprim({ ...poeH(n), id: h.id }, ehAp(h)) : h;
    }),
  };
};
/** Sobe para d6 as perícias recomendadas que ainda estão em d4. */
export const treina = (s: S, l: string[], apt = ''): S => {
  const per = { ...s.per };
  l.forEach((k) => {
    if ((per[k] ?? 4) < 6) per[k] = 6;
  });
  return {
    ...s,
    per,
    oc: s.oc.filter((k) => !l.includes(k)),
    ...(l.includes('apt') && !s.apt && apt ? { apt } : {}),
  };
};
/** Troca o perfil e a habilidade que vem com ele. */
export const poePerf = (z: S, n: string): S => {
  const a = habP(z.perf, z.modo, z.nv),
    b = habP(n, z.modo, z.nv);
  if (!b) return { ...z, perf: n };
  const i = z.hab.findIndex((h) => h.n === a?.n),
    nv = poeH(b);
  return {
    ...z,
    perf: n,
    hab:
      i >= 0
        ? z.hab.map((h, j) => (j === i ? nv : h))
        : z.hab.some((h) => h.n === b.n)
          ? z.hab
          : [nv, ...z.hab],
  };
};
/** O que o nível dá além da vida. */
/** Passos de perícia a mais, pela Mente. */
export const maisP = (m: number) => (m >= 12 ? 3 : m >= 10 ? 2 : m >= 8 ? 1 : 0);
export const ganhos = (nv: number) => {
  const g = [2, 5, 8].filter((n) => nv >= n).length,
    e = [4, 7, 10].filter((n) => nv >= n).length;
  return [
    g && `*${g}* ${g > 1 ? 'poderes gerais' : 'poder geral'}`,
    e && `*${e}* ${e > 1 ? 'habilidades' : 'habilidade'} de especialização`,
  ]
    .filter(Boolean)
    .join(' e ');
};
const HIG = (nv: number): Partial<Record<string, [string, string]>> => ({
  id: [
    'O *nome* é a máscara que a pessoa veste diante do sobrenatural. O *perfil* diz como ela resolve problemas, e traz a habilidade base. A *vocação* é o talento dela, não a profissão: dá *uma habilidade ativa*, *uma passiva* e os itens do começo.',
    'Todo mundo começa no nível 2, colegial, sem poder nenhum.',
  ],
  num: [
    'Os três começam em [6]. Você tem *2 passos*:\n- *Equilibrado.* Dois atributos em [8] e um em [6].\n- *Focado.* Um em [10] e dois em [6].',
    'Mente decide quantos passos de perícia você tem. Físico e Emoção decidem PV e PD.',
  ],
  per: [
    `São 20, e todas começam em [4]. Você tem passos iguais ao dado de *Mente mais 4*: com [6] são *10*, com [8] são *12*. Um passo leva ao [6], dois ao [8]. No nível ${nv}, o limite é [${nv >= 8 ? 12 : nv >= 5 ? 10 : 8}].`,
    'Cada campo de Aptidão conta como uma perícia separada.',
  ],
  hab: [
    'A do *perfil* já está aí. Junte *uma ativa e uma passiva* da vocação e, no nível 2, *uma secundária* do seu perfil.',
    'O guia não traz a lista das secundárias. Combine com o mestre, ou crie a sua.',
  ],
  costas: [
    'A história da pessoa e as *relações*. Você tem *metade do dado de Emoção* em pontos para dividir, até 3 em cada pessoa. Vínculo *conquistado* na campanha não gasta ponto. *Família não gasta ponto*: marque na relação.',
    'Pai, mãe, irmão e quem criou a pessoa já começam com o valor que fizer sentido na história.',
  ],
  vida: [
    'O dado de *Físico* já entra no PV, e o de *Emoção* no PD. Além disso, *cada nível dá 6 pontos*: no nível 2 são *12* para dividir entre os dois.',
    'Exemplo: Físico d10 e Emoção d6 começam com PV 10 e PD 6, mais os 12 pontos.',
  ],
});
export const guia = (modo: Modo, nv: number): Ps[] =>
  modo === 'higan'
    ? guia0('playtest', nv).map((q) => {
        const h = HIG(nv)[q.a];
        return h ? { ...q, x: h[0], d: h[1] } : q;
      })
    : guia0(modo, nv);
const guia0 = (modo: Modo, nv: number): Ps[] => {
  const m = modDe(modo, nv),
    v = modo === 'vigilia',
    l = modo === 'livre',
    k = modo === 'krampus',
    p = pat(nv),
    g = ganhos(nv);
  return [
    {
      a: 'id',
      t: 'Quem é',
      x: k
        ? 'O *perfil* diz como a pessoa age. A *vocação* é o talento dela: dá *uma habilidade ativa, uma passiva* e recomenda perícias.'
        : 'Dê um *nome*, escolha o *perfil* e a *vocação*. O perfil diz como a pessoa age, e já traz uma habilidade. A vocação é o talento dela: dá *uma ativa, uma passiva* e recomenda perícias.',
      d: v
        ? 'Pense na aldeia: quem sentiria falta dela, e quem não.'
        : 'Comece pelo trabalho dela. É mais fácil imaginar uma enfermeira do que uma Vigilante.',
    },
    {
      a: 'num',
      t: 'Atributos',
      x: k
        ? `Todos começam em [6]. Suba *dois passos*: um atributo em [10], ou dois em [8]. No nível ${nv}, um atributo vai até [${MAXA[p]}].`
        : `São três: *Físico*, *Mente* e *Emoção*. Todos começam em [6].${m.at ? ` Suba *${m.at} passos* no total. Um passo é do d6 para o d8.` : ' Suba quanto quiser.'}`,
      d: k
        ? 'Para mudar um pouco, desça um atributo um passo e suba outro.'
        : 'Dois atributos em d8 deixam a pessoa equilibrada. Um em d10 faz ela brilhar numa coisa só.',
    },
    {
      a: 'per',
      t: 'Perícias',
      x: k
        ? `Todas começam em [4]. Ponha *seis* em [6], e mais uma ou duas se a Mente for alta. As recomendadas têm uma estrela. No nível ${nv} (${PATN[p].toLowerCase()}), uma perícia vai até [${MAXP[p]}].${p ? ` Cada patamar dá *6 passos*, e a Mente soma mais: 1 com d8, 2 com d10 e 3 com d12.` : ''}`
        : `Todas começam em [4].${m.pe ? ` As fichas prontas desse nível sobem de *${m.pe} passos* no total. A conta aparece em cima da lista.` : ' Suba quanto quiser, esconda as que não usa e crie as suas.'}`,
      d: 'O teste soma o dado da perícia com o do atributo. Suba primeiro as do atributo mais alto.',
    },
    {
      a: 'hab',
      t: 'Habilidades',
      x: k
        ? `A do *perfil* já está aí, e a da *vocação* entra quando você escolhe uma.${g ? ` No nível ${nv} você também tem ${g}.` : ''}`
        : `A do *perfil* já está aí. Junte ${l ? 'quantas quiser' : 'as *duas da vocação*, no passo Vocação'}. Dá para escolher pronta ou *criar a sua*.`,
      d: 'Quando a habilidade gasta PD ou soma dado, ela aparece sozinha na hora de rolar.',
    },
    {
      a: 'vida',
      t: 'PV e PD',
      x: '*PV* é o corpo e *PD* é a cabeça. O dado de *Físico* já entra no PV, e o de *Emoção* no PD. Além disso, *cada nível dá 6 pontos* para você dividir entre os dois.',
      d: 'No nível 1 são 6 pontos. Quem apanha põe mais em PV, e quem usa muita habilidade põe em PD.',
    },
    {
      a: 'itens',
      t: 'Itens',
      x: `O que a pessoa carrega.${v ? ' Na Vigília, os itens também aparecem na frente da ficha.' : ''} Até o número do dado de *Físico*, ela anda normal. Até o dobro, fica lenta. Arma com *RA+3* na descrição ganha um botão de atacar.`,
      d: 'Um item inútil e querido vale mais que o terceiro item de combate.',
    },
    {
      a: 'costas',
      t: 'História',
      x: 'A história da pessoa e as *relações*. Você tem *metade do dado de Emoção* em pontos para dividir, até 3 em cada pessoa. Vínculo *conquistado* na campanha não gasta ponto.',
      d: k
        ? 'Neste playtest cada agente tem um pecado: algo que fez, se arrepende e esconde. Escreva na Parte especial.'
        : 'Responda três coisas: o que ela perdeu, o que ela quer e em quem ela confia.',
    },
    {
      a: 'img',
      t: 'Imagem',
      x: 'Ponha uma imagem. *PNG sem fundo* fica igual às fichas do playtest. Se tiver fundo liso, a ficha tenta tirar.',
      d: 'Pode pular. Fica um vulto no lugar.',
    },
    {
      a: 'vis',
      t: 'Aparência',
      x: 'Escolha o *modelo da folha*, um *tema* e mude as cores que quiser.',
      d: 'Qualquer modelo serve para qualquer personagem. Dá para usar a folha do Krampus num agente do Ato II.',
    },
  ];
};
/** Média das fichas prontas para o nível e o dado. */
export function media(nv: number, f: number, e: number): [number, number] {
  const i = Math.max(0, (f - 6) / 2),
    j = Math.max(0, (e - 6) / 2),
    b = nv >= 5 ? [21, 5, 23, 5] : nv >= 3 ? [14, 4, 13, 4] : [11, 3, 12, 3];
  return [Math.round(b[0] + i * b[1] + (nv >= 3 ? 0 : i > 1 ? 1 : 0)), Math.round(b[2] + j * b[3])];
}
