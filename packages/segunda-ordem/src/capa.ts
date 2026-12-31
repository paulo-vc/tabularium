/*
 * A capa do personagem na lista de fichas do app: a cor, a letra e o fundo da folha dele. Lê o texto
 * guardado sem carregar as folhas, que são grandes.
 */
import { arte } from './arte';
import { CENAS } from './cenas';
import './letras';
import { FU, NF, NO, VERDE, corL, corP } from './vestes';

export interface Capa {
  cor: string;
  /** O nome da letra e o peso. */
  letra: string;
  peso: number;
  fundo: string;
  /** O fundo é o da folha, e pega a cor do personagem. Um cenário fica com as cores dele. */
  tinge: boolean;
}
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
const txt = (v: unknown) => (typeof v === 'string' ? v : '');
const COR = /^#[0-9a-f]{6}$/i,
  IMAGEM = /^data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]+$/;

export function capaDe(texto: string): Capa {
  let f: Record<string, unknown> = {};
  try {
    f = obj(JSON.parse(texto));
  } catch {
    /* Ficha em branco: vale a capa comum. */
  }
  const v = obj(f.vis),
    l = typeof v.l === 'number' && v.l in FU ? v.l : 1,
    cor = txt(v.cor),
    cena = Object.hasOwn(CENAS, txt(v.cen)) ? CENAS[txt(v.cen)] : null,
    /* As fotos grandes ficam fora do texto; aí vale o fundo da folha. */
    foto = [v.bg, v.fi].map(txt).find((u) => IMAGEM.test(u)),
    fn = txt(v.fn),
    [letra, peso] = Object.hasOwn(NF, fn) ? NF[fn] : NF[NO[l]];
  return {
    cor: COR.test(cor) ? cor : (l === 3 ? VERDE : corL(l, txt(f.modo))) || corP(txt(f.perf)),
    letra,
    peso,
    fundo: foto ?? cena?.[2] ?? (arte(`k-${l}`) || arte('k-1')),
    /* Sem cor escolhida, um tema com cor dele fica como é. */
    tinge: !foto && !cena && (COR.test(cor) || !corL(l, txt(f.modo))),
  };
}
