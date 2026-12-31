/* Quem tem cada habilidade oficial, nas fichas prontas dos playtests. A do perfil fica de fora: todo mundo tem. */
import { arte } from './arte';
import { HAB, type Hb } from './base';
import { OFI } from './oficiais';
const EILEEN = arte('v-eileen');
const BRAN = arte('v-bran');
const MAEL = arte('v-mael');
const GWAYNE = arte('v-gwayne');
const ZURI = arte('v-zuri');
const FOTO: Record<string, string> = {
  Eileen: EILEEN,
  Bran: BRAN,
  Mael: MAEL,
  Gwayne: GWAYNE,
  Zuri: ZURI,
};
export interface Pes {
  /** nome curto */ n: string;
  /** nome inteiro */ nn: string;
  on: string;
  oc: string;
  hs: string[];
  u?: string;
}
const T: [string, string, string][] = [
  ['Ídolo de Pedra, Ato I', '0', 'Alan:fm1|Edgar:esf|Eloísa:fe1|Kênia:cot|Victor:men'],
  [
    'Ídolo de Pedra, Ato II',
    '1',
    'Amanda:fm2 olh|Antônio:amo men|Heitor:inc lin|Raven:est par|Val:tem var',
  ],
  [
    'A Vigília',
    '2',
    'Sorcha:gua isb|Irmão Cavan:crv mev|Rowan:esq lob|Muirenn:arh|Malik:imf|Sira:ant sor|Cormac:her pla|Rhiona:seg lei|Gwayne:fle ded esq:Vigilante, Dedicado|Zuri:hrb cur lei:Analista, Apotecária|Eileen:abe ded:Executora, Dedicada|Mael:cha rso:Executor, Resoluto|Bran:cas inq gua:Vigilante, Inquebrável',
  ],
];
const FI = (n: string, g: number) => OFI[g]?.l.find((f) => f.nome.startsWith(n));
export const PES: Pes[] = T.flatMap(([on, g, l]) =>
  l.split('|').map((q) => {
    const [n, hs, oc] = q.split(':'),
      f = FI(n, Number(g));
    return {
      n,
      nn: f?.nome ?? n,
      on,
      oc:
        oc ??
        ((f as { ocup?: string; voc?: string } | undefined)?.ocup ||
          (f as { voc?: string } | undefined)?.voc ||
          ''),
      hs: hs.split(' '),
      u: f ? (f.img.alt?.u ?? f.img.u) : FOTO[n],
    };
  }),
);
export const ONDES = T.map((q) => q[0]);
const OF = new Set(HAB.filter((h) => /^(Ato I|Ato II|Vigília)$/.test(h.g)).map((h) => h.k));
export const pesDe = (h: Hb): Pes[] => (OF.has(h.k) ? PES.filter((p) => p.hs.includes(h.k)) : []);
/** O nome que ela tem na ficha oficial, quando aqui é outro. */
export const naFicha = (h: Hb): string =>
  h.k === 'crv' ? 'Curandeiro' : h.k === 'cur' ? 'Curandeira' : '';
