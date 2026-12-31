/* O texto da ficha: o mesmo formato do arquivo JSON, com o que ela usa das criações. */
import { leCriatura } from './criaturas';
import { leFicha, leQuadro, leTema, numero, solto, soltos, texto } from './leitura';
import { novoId } from './regras';
import type { Criado, Epoca, Ficha, Mesa, NaCena, Ocupacao, PericiaCriada } from './tipos';

export const APP = 'chamado-de-cthulhu';
export const NADA_CRIADO: Criado = { amb: [], oc: [] };

const listaDe = (valor: unknown) => (Array.isArray(valor) ? (valor as unknown[]) : []);

const ehEpoca = (valor: unknown): valor is Epoca => {
  const lida = solto(valor);
  const moeda = solto(lida.mo);
  return (
    typeof lida.k == 'string' &&
    typeof lida.n == 'string' &&
    typeof moeda.s == 'string' &&
    typeof moeda.m == 'number' &&
    ['tira', 'poe', 'vida', 'gan', 'loc', 'nm', 'nf', 'sn'].every((lista) =>
      Array.isArray(lida[lista]),
    )
  );
};
const ehOcupacao = (valor: unknown): valor is Ocupacao => {
  const lida = solto(valor);
  return (
    typeof lida.n == 'string' &&
    typeof lida.f == 'string' &&
    Array.isArray(lida.sk) &&
    Array.isArray(lida.cr)
  );
};

/** As criações que vieram num arquivo ou numa ficha. */
export function leCriado(valor: unknown): Criado {
  const lido = solto(valor);
  return {
    amb: listaDe(lido.amb).filter(ehEpoca),
    oc: listaDe(lido.oc).filter(ehOcupacao),
    per: listaDe(lido.per)
      .filter(
        (item): item is unknown[] =>
          Array.isArray(item) && typeof item[0] == 'string' && Number.isFinite(item[1]),
      )
      .map((item): PericiaCriada => [texto(item[0]), Number(item[1]), texto(item[2])]),
    bi: listaDe(lido.bi)
      .map(leCriatura)
      .filter((item) => item !== null),
    tem: soltos(lido.tem)
      .filter((item) => texto(item.n))
      .map((item) => ({ n: texto(item.n, 60), tm: leTema(item.tm) })),
  };
}

const semRepetir = <T>(chave: (item: T) => string, meus: readonly T[], outros: readonly T[]) => {
  const vistos = new Set(meus.map(chave));
  return [...meus, ...outros.filter((item) => !vistos.has(chave(item)))];
};

/** Junta criações; numa repetida, vale a primeira. */
export const juntaCriado = (meu: Criado, outro: Criado): Criado => ({
  amb: semRepetir((epoca) => epoca.k, meu.amb, outro.amb),
  oc: semRepetir((ocupacao) => ocupacao.n, meu.oc, outro.oc),
  per: semRepetir(([nome]) => nome, meu.per ?? [], outro.per ?? []),
  bi: semRepetir((criatura) => criatura.id, meu.bi ?? [], outro.bi ?? []),
  tem: semRepetir((tema) => tema.n, meu.tem ?? [], outro.tem ?? []),
});

/** Só o que a ficha usa: assim ela abre igual em outro aparelho. */
const usado = (ficha: Ficha, criado: Criado): Criado => ({
  amb: criado.amb.filter((epoca) => epoca.k === ficha.amb),
  oc: criado.oc.filter((ocupacao) => ocupacao.n === ficha.oc),
  per: (criado.per ?? []).filter(([nome]) => ficha.ext.includes(nome) || ficha.sk[nome]),
});

export const emTexto = (ficha: Ficha, criado: Criado): string =>
  JSON.stringify({ app: APP, v: 1, fichas: [ficha], mesa: usado(ficha, criado) });

export interface Guardada {
  ficha: Ficha;
  /** As criações que ela usa. */
  mesa: Criado;
}

export interface Arquivo {
  fichas: Guardada[];
  criado: Criado;
  /** A mesa do Guardião, se o arquivo for dela. */
  guardiao: Mesa | null;
}

/** Lê o arquivo de uma ficha, de várias, ou da mesa do Guardião. `null` se for outra coisa. */
export function leArquivo(escrito: string): Arquivo | null {
  let lido: Record<string, unknown>;
  try {
    lido = solto(JSON.parse(escrito));
  } catch {
    return null;
  }
  const guardiao = lido.guardiao ? leMesa(lido.guardiao) : null;
  const cruas = (lido.sis === 'coc' ? [lido] : listaDe(lido.fichas)).filter(
    (ficha) => solto(ficha).sis === 'coc',
  );
  if (!guardiao && cruas.length === 0) return null;
  const criado = leCriado(lido.mesa);
  return {
    fichas: cruas.map((ficha) => ({ ficha: leFicha(ficha), mesa: criado })),
    criado,
    guardiao,
  };
}

/** A ficha guardada, com o retrato do app. */
export function doTexto(escrito: string, retrato: string): Guardada | null {
  const lida = leArquivo(escrito)?.fichas[0];
  return lida ? { ...lida, ficha: { ...lida.ficha, img: retrato || lida.ficha.img } } : null;
}

export function leMesa(valor: unknown): Mesa {
  const lido = solto(valor);
  return {
    rod: numero(lido.rod, 9999),
    vez: numero(lido.vez, 999),
    qd: leQuadro(lido.qd),
    vis: lido.vis === true,
    ini: lido.ini === 'teste' ? 'teste' : 'des',
    ps: soltos(lido.ps)
      .filter((item) => texto(item.n))
      .map((item): NaCena => ({
        id: texto(item.id) || novoId(),
        n: texto(item.n, 120),
        b: leCriatura(item.b) ?? undefined,
        pv: numero(item.pv, 9999),
        pm: numero(item.pm, 9999),
        des: numero(item.des, 9999),
        tirou: numero(item.tirou, 100) || undefined,
        san: typeof item.san == 'number' ? numero(item.san, 999) : undefined,
        ob: texto(item.ob),
        ficha: texto(item.ficha) || undefined,
      })),
  };
}
export const mesaEmTexto = (mesa: Mesa, criado: Criado) =>
  JSON.stringify({ app: APP, v: 1, guardiao: mesa, mesa: criado }, null, 1);
