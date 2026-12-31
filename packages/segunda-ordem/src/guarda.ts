/*
 * Como a ficha é guardada: em texto, com as imagens no lugar certo. A do personagem vira o retrato
 * do app; a de um pacote vira o nome dela; as grandes (fundo próprio) ficam só neste aparelho.
 */
import { arte, nomeDaArte } from './arte';
import { junta, usados } from './dados-elem';
import { acha, guarda } from './fundos';
import { lerF, type F } from './tipos';

/** Fotos de item e de relação vão junto da ficha até este tamanho. */
export const FOTO_MAX = 14_000;
const RETRATO = 'retrato:';

/** Sem a arte, vale o retrato; ao guardar, volta o nome dela. */
const emprestado = new Map<string, string>();
const empresta = (retrato: string, nome: string) => {
  if (retrato) emprestado.set(retrato, nome);
  return retrato;
};

const anda = (v: unknown, troca: (texto: string) => string): unknown =>
  typeof v === 'string'
    ? troca(v)
    : Array.isArray(v)
      ? v.map((q) => anda(q, troca))
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, anda(q, troca)]))
        : v;

const curta = (u: string) => {
  if (!u.startsWith('data:image/')) return u;
  const nome = nomeDaArte(u);
  return nome ? `arte:${nome}` : u.length > FOTO_MAX ? guarda(u) : u;
};
const inteira = (u: string) =>
  u.startsWith('arte:') ? arte(u.slice(5)) : u.startsWith('ref:') ? String(acha(u)) : u;

/** Só as artes do pacote viram nome; o resto fica como está. Para o que é guardado no aparelho. */
export const leveza = (v: unknown) =>
  anda(v, (u) => {
    const nome = u.startsWith('data:image/') && nomeDaArte(u);
    return nome ? `arte:${nome}` : u;
  });
export const cheio = (v: unknown) => anda(v, (u) => (u.startsWith('arte:') ? arte(u.slice(5)) : u));

type Solto = Record<string, unknown>;
const obj = (v: unknown): v is Solto => !!v && typeof v === 'object' && !Array.isArray(v);
/** Um nome de arte que este aparelho não tem. */
const falta = (v: unknown) => typeof v === 'string' && v.startsWith('arte:') && !arte(v.slice(5));
/**
 * Quem não tem o arquivo de imagens lê a ficha sem as artes. Ao guardar, os nomes delas voltam, para
 * não sumirem para quem tem.
 */
const lembra = (novo: unknown, antes: unknown): unknown => {
  if (Array.isArray(novo) && Array.isArray(antes)) {
    const velhos = antes.filter(obj);
    return novo.map((q) =>
      obj(q) && q.id !== undefined
        ? lembra(
            q,
            velhos.find((v) => v.id === q.id),
          )
        : q,
    );
  }
  if (!obj(novo) || !obj(antes)) return novo;
  const r: Solto = { ...novo };
  for (const [k, v] of Object.entries(antes)) {
    if (falta(v)) r[k] ||= v;
    else if (obj(v) && !(k in r) && (!novo.u || novo.u === antes.u) && Object.values(v).some(falta))
      r[k] = v;
    else if (k in r) r[k] = lembra(r[k], v);
  }
  return r;
};
const abre = (texto: string): unknown => {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
};

/** O texto da ficha de quem joga. PV, PD e ímpeto vão à parte, porque o Mestre também mexe neles. */
export function emTexto(f: F, antes = ''): string {
  const u = f.img.u,
    nome = nomeDaArte(u),
    leve = anda({ ...f, img: { ...f.img, u: '' } }, curta) as Record<string, unknown>;
  const { elementos } = usados([f]) as { elementos?: unknown };
  const el = elementos && JSON.stringify(elementos).length < 30_000 ? elementos : undefined;
  const saida = {
    ...leve,
    img: {
      ...(leve.img as object),
      u: nome ? `arte:${nome}` : u ? (emprestado.get(u) ?? RETRATO) : '',
    },
    pv: 0,
    pd: 0,
    imp: 0,
    ...(el ? { elementos: el } : {}),
  };
  return JSON.stringify(antes ? lembra(saida, abre(antes)) : saida);
}

export interface Vida {
  pv: number;
  pvM: number;
  pd: number;
  pdM: number;
  imp: number;
  impM: number;
  pa: number;
  pav: boolean;
}
/** Lê o texto guardado. `null` se veio vazio ou estragado. */
export function doTexto(texto: string, retrato: string, vida: Partial<Vida>): F | null {
  if (!texto) return null;
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(texto) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!o || typeof o !== 'object') return null;
  if (o.elementos) junta(o.elementos);
  const v = anda(o, inteira) as Record<string, unknown>,
    img = (o.img ?? {}) as { u?: unknown };
  const u =
    img.u === RETRATO
      ? retrato
      : typeof img.u === 'string' && img.u.startsWith('arte:')
        ? arte(img.u.slice(5)) || empresta(retrato, img.u)
        : '';
  const f = lerF({ ...v, ...vida, img: { ...(v.img as object), u } });
  return f;
}
