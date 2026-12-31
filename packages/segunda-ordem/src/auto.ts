/* O que combina com cada jeito de jogar, e a conta de quantos passos de perícia a ficha tem. */
import { DDC, PER, type Ak, type Dd } from './base';
import { ocks, quantasP } from './dados-meuvo';
import { tetoP } from './dados-nivel';
import { maisP, modDe } from './guia';
import { atrP, vidaP } from './pontos';
import { passosP, usaP, type F, type S } from './tipos';
export interface Foco {
  k: string;
  n: string;
  x: string;
  c: string;
  ic: string;
  /** Krampus */ oc: string;
  vo: string;
  at: [Ak, Ak];
  per: string;
  hab: [string, string];
  apt: [string, string, string];
  it: [string, string, string];
}
export const FOCOS: Foco[] = [
  {
    k: 'lut',
    n: 'Lutar',
    x: 'Aguenta pancada e resolve no braço ou na mira',
    c: '#c8402a',
    ic: 'luta',
    oc: 'Militar',
    vo: 'Marcial',
    at: ['f', 'e'],
    per: 'luta vig atle pont inti disc perc acro',
    hab: ['ult', 'par'],
    apt: ['Tática', 'Guerra', 'Guerra'],
    it: [
      'Pistola,Balas curtas,Bandagens',
      'Espada,Gibão de couro,Bandagens',
      'Bastão,Lanterna,Bandagens',
    ],
  },
  {
    k: 'inv',
    n: 'Investigar',
    x: 'Acha o que ninguém viu e liga os pontos',
    c: '#3f7fd0',
    ic: 'pesq',
    oc: 'Cientista',
    vo: 'Observador',
    at: ['m', 'e'],
    per: 'pesq perc intu med tec disc ocul crime',
    hab: ['fm1', 'olh'],
    apt: ['Exatas', 'Erudição', 'Erudição'],
    it: [
      'Lanterna,Câmera,Caderno e lápis',
      'Lupa,Caderno e lápis,Lampião a óleo',
      'Lanterna,Câmera,Caderno e lápis',
    ],
  },
  {
    k: 'fal',
    n: 'Falar',
    x: 'Convence, mente e arranca segredo',
    c: '#d08a2c',
    ic: 'pers',
    oc: 'Artista',
    vo: 'Cativante',
    at: ['e', 'm'],
    per: 'pers enga intu inti perc disc ocul furt',
    hab: ['fe1', 'fon'],
    apt: ['Atualidades', 'Nobreza', 'Sociedade'],
    it: [
      'Celular,Gravador,Caderno e lápis',
      'Vinho forte,Caderno e lápis,Manto encerado',
      'Gravador,Caderno e lápis,Lanterna',
    ],
  },
  {
    k: 'fur',
    n: 'Se esgueirar',
    x: 'Entra, pega e sai sem deixar rastro',
    c: '#7a5bd0',
    ic: 'furt',
    oc: 'Criminoso',
    vo: 'Perito',
    at: ['f', 'm'],
    per: 'furt crime acro perc enga atle maq intu',
    hab: ['ff1', 'mao'],
    apt: ['Ofício', 'Folclore', 'Folclore'],
    it: ['Gazuas,Lanterna,Canivete', 'Adaga,Corda,Manto encerado', 'Gazuas,Lanterna,Corda'],
  },
  {
    k: 'ocu',
    n: 'Entender o paranormal',
    x: 'Lê sigilo, sente presença e aguenta o susto',
    c: '#a5862e',
    ic: 'ocul',
    oc: 'Espiritualista',
    vo: 'Resoluto',
    at: ['e', 'm'],
    per: 'ocul disc intu perc pesq brux med pers',
    hab: ['jav', 'san'],
    apt: ['Humanas', 'Religião', 'Religião'],
    it: [
      'Sal grosso,Vela negra,Lanterna',
      'Sal grosso,Vela negra,Lampião a óleo',
      'Sal grosso,Vela negra,Lanterna',
    ],
  },
  {
    k: 'cui',
    n: 'Cuidar dos outros',
    x: 'Cura, protege e mantém o grupo de pé',
    c: '#4a9a6a',
    ic: 'med',
    oc: 'Médico',
    vo: 'Curandeiro',
    at: ['m', 'e'],
    per: 'med intu disc sobr perc pers vig anim',
    hab: ['soc', 'tem'],
    apt: ['Biológicas', 'Folclore', 'Folclore'],
    it: [
      'Kit de primeiros socorros,Lanterna,Calmante',
      'Emplastro,Ervas calmantes,Bandagens',
      'Kit de primeiros socorros,Lanterna,Bandagens',
    ],
  },
];
const DOP: Record<string, string> = {
  Executor: 'luta atle vig pont inti acro',
  Analista: 'pesq perc ocul med tec intu',
  Vigilante: 'perc intu furt disc sobr vig',
};
/** Quantos passos de perícia a ficha tem: usados, de quanto a quanto, e o limite do dado. */
export function orca(f: F): { u: number; a: number; b: number; teto: Dd; x: string } | null {
  if (f.t !== 'a' || f.modo === 'livre') return null;
  const u = passosP(f),
    teto = tetoP(f);
  if (f.modo === 'higan') {
    const T = f.at.m + 4 + Math.max(0, f.nv - 2) * 2;
    return { u, a: T, b: T, teto, x: `O dado de Mente mais 4${f.nv > 2 ? ', e 2 por nível' : ''}` };
  }
  if (f.modo === 'krampus') {
    const o = ocks().find((q) => q.n === f.ocup),
      B = o ? o.per.length + o.apt.length : quantasP(f.at.m),
      p = [3, 6, 9].filter((n) => f.nv >= n).length * (6 + maisP(f.at.m));
    return { u, a: B + p, b: B + p, teto, x: `${B} no nível 1${p ? ` e ${p} dos níveis` : ''}` };
  }
  const l = modDe(f.modo, f.nv).pe.match(/\d+/g)?.map(Number);
  return l
    ? { u, a: l[0], b: l[l.length - 1], teto, x: 'O que as fichas prontas desse nível têm' }
    : null;
}
const listaDe = (f: F, foco?: Foco): string[] => {
  const o = f.t === 'a' ? ocks().find((q) => q.n.toLowerCase() === f.ocup.toLowerCase()) : null,
    l = [
      ...(foco?.per.split(' ') ?? []),
      ...(o?.per ?? []),
      ...(f.t === 'a' ? (DOP[f.perf] ?? '').split(' ') : []),
    ];
  const at = (['f', 'm', 'e'] as Ak[]).sort((a, b) => f.at[b] - f.at[a]);
  for (const a of at) for (const p of PER) if (p[3] === a && p[0] !== 'apt') l.push(p[0]);
  return [...new Set(l)].filter((k) => k && usaP(f, k));
};
/** Gasta os passos que faltam, sem baixar nada que já subiu. */
export function completa(f: S, foco?: Foco): S {
  const o = orca(f),
    T = o ? Math.round((o.a + o.b) / 2) : f.modo === 'livre' ? 10 : 0;
  if (!T) return f;
  const l = listaDe(f, foco),
    t = DDC.indexOf(o?.teto ?? 12),
    q = l
      .flatMap((k, i) => Array.from({ length: t }, (_, j) => ({ k, j: j + 1, v: i + j * 4.5 })))
      .sort((a, b) => a.v - b.v || a.j - b.j),
    per = { ...f.per };
  let r = T - passosP(f);
  for (const z of q) {
    if (r <= 0) break;
    if (DDC.indexOf(per[z.k] ?? 4) < z.j) {
      per[z.k] = DDC[z.j];
      r--;
    }
  }
  return { ...f, per };
}
/** O que ainda falta para jogar. */
export const falta = (s: S): string[] => {
  const o = orca(s);
  const v = vidaP(s),
    a = atrP(s);
  return [
    !s.nome && 'nome',
    !s.voc && !s.ocup && 'vocação ou ocupação',
    o && o.u < o.a && `${o.a - o.u} ${o.a - o.u > 1 ? 'passos' : 'passo'} de perícia`,
    o && o.u > o.b && `tirar ${o.u - o.b} de perícia`,
    a && a.f > 0 && `${a.f} ${a.f > 1 ? 'passos' : 'passo'} de atributo`,
    v && v.f > 0 && `${v.f} ${v.f > 1 ? 'pontos' : 'ponto'} de PV e PD`,
    !s.hab.length && 'uma habilidade',
    !s.it.length && 'itens',
    !s.img.u && 'foto',
    !s.hist && 'história',
  ].filter((q): q is string => !!q);
};
