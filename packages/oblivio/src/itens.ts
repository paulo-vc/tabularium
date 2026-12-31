/* O que a ficha sabe de um item: o tipo, os espaços, os usos, os tiros e as modificações. */
import { EQUIPAMENTOS, MODIFICACOES } from './equipamento';
import type { Equipamento, Ficha, Item, Modificacao } from './tipos';

const TODOS = EQUIPAMENTOS.flatMap(([grupo, itens]) => itens.map((item) => ({ grupo, item })));
/** O equipamento do catálogo que o item é, mesmo com outro nome ou outra foto. */
export const catalogoDe = ({ cat, img, n, ef }: Pick<Item, 'cat' | 'img' | 'n' | 'ef'>) =>
  TODOS.find(({ item }) => item.n === cat) ??
  TODOS.find(({ item }) => item.img === img) ??
  TODOS.find(({ item }) => item.n === n.trim()) ??
  TODOS.find(({ item }) => ef.includes(item.ef));
export const nomeNoCatalogo = (item: Item) => catalogoDe(item)?.item.n ?? '';

export type Tipo = 'arma' | 'escudo' | 'veste' | 'bomba' | 'consumivel' | 'protese' | 'outro';
const temMod = ({ mods }: Item, nome: string) => !!mods?.includes(nome);
export function tipoDe(item: Item): Tipo {
  if (item.pros) return 'protese';
  const grupo = catalogoDe(item)?.grupo ?? '';
  if (grupo.startsWith('Armas')) return 'arma';
  if (grupo.includes('Bombas')) return 'bomba';
  if (grupo.startsWith('Consumíveis')) return 'consumivel';
  if (grupo.startsWith('Proteções'))
    return /Escudo/.test(nomeNoCatalogo(item)) ? 'escudo' : 'veste';
  if (/Prot \+\d/.test(item.ef)) return /escudo/i.test(item.n) ? 'escudo' : 'veste';
  if (/\d*d\d+[+\d]* PE/i.test(item.ef)) return item.dm > 0 ? 'arma' : 'bomba';
  return /\d+ usos?\b/i.test(item.ef) ? 'consumivel' : 'outro';
}
/** 1 leve, 2 médio, 3 pesado. */
const pesoDe = (item: Item) => {
  const grupo = catalogoDe(item)?.grupo ?? '';
  return /Pesada/.test(grupo) ? 3 : /Média/.test(grupo) ? 2 : 1;
};

/** No corpo ou à mão, não ocupa espaço. */
export const naMao = ({ eq, em, na, amparo }: Item) => eq || !!em || !!na || !!amparo;
/** Faz parte do corpo: não se guarda nem se carrega. */
export const presoNoCorpo = ({ em, na, amparo }: Item) => !!em || !!na || !!amparo;
export const quebrado = (item: Item) => item.dm > 0 && item.dc <= 0;
export const quantosTem = ({ q }: Item) => q ?? 1;
/** O que ele ocupa quando está guardado: cada modificação pesa 1. */
export const tamanhoDe = (item: Item) =>
  (item.t + (item.t > 0 ? (item.mods?.length ?? 0) : 0)) * quantosTem(item);
export const ocupa = (item: Item) => (naMao(item) ? 0 : tamanhoDe(item));

export const protecaoDoItem = ({ ef }: Item) => Number(/Prot \+(\d+)/.exec(ef)?.[1] ?? 0);
const carregados = (s: Ficha) => s.inv.filter((item) => item.eq && !quebrado(item));
export const protecaoDosItens = (s: Ficha) =>
  carregados(s).reduce((soma, item) => soma + protecaoDoItem(item) * (item.gu ? 2 : 1), 0);
export const espacosDosItens = (s: Ficha) =>
  carregados(s).filter((item) => temMod(item, 'Espaçosa')).length * 2;

/** Quantos usos um consumível tem, e quantos restam. */
export function usosDoItem(item: Item) {
  const tem = Number(/(\d+) usos?\b/i.exec(item.ef)?.[1] ?? 0);
  if (!tem || item.dm > 0) return null;
  const total = tem + (temMod(item, 'Vida Longa') ? 1 : 0);
  return { total, resta: Math.max(0, total - (item.u ?? 0)) };
}
/** Os usos de toda a pilha: é o que ela aguenta de PE. */
export function usosNaPilha(item: Item) {
  const usos = usosDoItem(item);
  if (!usos) return null;
  const outros = (quantosTem(item) - 1) * usos.total;
  return { total: usos.total + outros, resta: usos.resta + outros };
}
/** De quantos em quantos ataques a arma recarrega, e quantos tiros restam. */
export function tirosDoItem(item: Item) {
  const cada = /Recarga 2PA a cada (?:(\d+) ataques|ataque)/i.exec(item.ef);
  if (!cada) return null;
  const total = Number(cada[1] ?? 1);
  return { total, resta: Math.max(0, total - (item.u ?? 0)) };
}
/** Quantas regiões é preciso arriscar para atacar com ela. */
export const regioesMinimas = (item: Item) =>
  tipoDe(item) === 'arma' ? Math.max(1, pesoDe(item) - (temMod(item, 'Contrapeso') ? 1 : 0)) : 1;
/** O atributo que falta para carregar, em palavras. */
export function faltaPara({ carne, forca }: Ficha, item: Item) {
  const tipo = tipoDe(item);
  const peso = pesoDe(item);
  if (peso < 2 || !['arma', 'escudo', 'veste'].includes(tipo)) return '';
  if (peso === 3) return carne >= 7 && forca >= 7 ? '' : 'Pede Carne e Força 7';
  if (tipo === 'arma') return forca >= 6 ? '' : 'Pede Força 6';
  return carne >= 6 ? '' : 'Pede Carne 6';
}
/** Os dados de PE da arma, já com a modificação. */
export function danoDoItem(item: Item) {
  const base =
    /(\d*d\d+(?:\+\d+)?) PE/i.exec(item.ef)?.[1] ?? (temMod(item, 'Bélica') ? '1d6' : '');
  return base && temMod(item, 'Mortal') ? `${base}+1d6` : base;
}
/** O alcance que o texto de uma arma diz. */
export const alcanceDoItem = (item: Item) => /Alc ([\d/]+)/i.exec(item.ef)?.[1] ?? '1';

/** Quantas modificações cabem. */
export const cabemMods = (item: Item) => {
  const tipo = tipoDe(item);
  if (tipo === 'protese' || tipo === 'consumivel' || tipo === 'bomba') return 1;
  return tipo === 'outro' ? 0 : pesoDe(item) + 1;
};
/** As que servem nele e ainda não tem. */
export function modsPara(item: Item): Modificacao[] {
  const tipo = tipoDe(item);
  const duravel = item.dm > 0;
  const serve = (em: string) =>
    em.startsWith('Todos')
      ? tipo !== 'veste'
      : // A prótese aceita as de Armas e Proteções também.
        tipo === 'protese' && !em.startsWith('Consumíveis')
        ? true
        : em.startsWith('Armas')
          ? tipo === 'arma'
          : em.startsWith('Consumíveis')
            ? tipo === 'consumivel'
            : em.startsWith('Duráveis Médios')
              ? duravel && pesoDe(item) > 1
              : em.startsWith('Duráveis')
                ? duravel
                : em.startsWith('Escudos')
                  ? tipo === 'escudo'
                  : tipo === 'veste';
  return MODIFICACOES.filter(({ n, em }) => serve(em) && !temMod(item, n));
}
export const custoDaMod = ({ em }: Modificacao) => Number(/(\d+) Rec/.exec(em)?.[1] ?? 0);

/** Só estes se empilham: um uso cada, sem mais nada para guardar. */
const empilha = (item: Item) =>
  !item.dm &&
  !item.pros &&
  !item.mods?.length &&
  !item.u &&
  !item.ac &&
  ((usosDoItem(item)?.total ?? 0) === 1 || nomeNoCatalogo(item) === 'Recurso');
/** Põe na mochila, junto dos iguais. */
export function comItem(s: Ficha, novo: Item): Ficha {
  const i = s.inv.findIndex(
    (item) => item.n === novo.n && item.t === novo.t && item.ef === novo.ef && empilha(item),
  );
  return i >= 0 && empilha(novo)
    ? mudaItem(s, i, (item) => ({ ...item, q: quantosTem(item) + quantosTem(novo) }))
    : { ...s, inv: [...s.inv, novo] };
}
export const mudaItem = (s: Ficha, i: number, muda: (item: Item) => Item): Ficha => ({
  ...s,
  inv: s.inv.map((item, j) => (j === i ? muda(item) : item)),
});
/** Troca de lugar na mochila. */
export function moveItem(s: Ficha, de: number, para: number): Ficha {
  const inv = [...s.inv];
  const [item] = inv.splice(de, 1);
  if (!item) return s;
  inv.splice(para, 0, item);
  return { ...s, inv };
}

/** Gasta usos. No último, o item sai, ou a pilha diminui. */
export function gastaUso(s: Ficha, i: number, quantos = 1): Ficha {
  const item = s.inv.at(i);
  if (!item) return s;
  const usos = usosDoItem(item);
  if (usos && usos.resta > quantos) {
    return mudaItem(s, i, (cada) => ({ ...cada, u: (cada.u ?? 0) + quantos }));
  }
  if (quantosTem(item) > 1) {
    return mudaItem(s, i, ({ u: _, ...cada }) => ({ ...cada, q: quantosTem(cada) - 1 }));
  }
  return { ...s, inv: s.inv.filter((_, j) => j !== i) };
}
/** Onde está o item do catálogo com este nome. */
export const achaItem = (s: Ficha, nome: string) =>
  s.inv.findIndex((item) => nomeNoCatalogo(item) === nome);
export const quantosDe = (s: Ficha, nome: string) =>
  s.inv.reduce((soma, item) => soma + (nomeNoCatalogo(item) === nome ? quantosTem(item) : 0), 0);

export const semGuarda = ({ gu: _, ...item }: Item): Item => item;
/** Carrega, ou guarda. Só uma Vestimenta por vez: a outra volta para a mochila. */
export function carrega(s: Ficha, i: number, eq: boolean): Ficha {
  const veste = eq && s.inv[i] && tipoDe(s.inv[i]) === 'veste';
  return {
    ...s,
    inv: s.inv.map((item, j) =>
      j === i
        ? semGuarda({ ...item, eq })
        : veste && item.eq && tipoDe(item) === 'veste'
          ? { ...item, eq: false }
          : item,
    ),
  };
}
/** O Estresse no próprio equipamento. Negativo conserta. */
export const comPeNoItem = (s: Ficha, i: number, pe: number): Ficha =>
  mudaItem(s, i, (item) => ({
    ...item,
    dc: Math.max(0, Math.min(item.dm, item.dc - pe)),
  }));

/** O equipamento sofre no lugar do corpo. Um consumível perde os usos. */
export function absorve(s: Ficha, i: number, pe: number): Ficha {
  if (!s.inv.at(i) || !usosDoItem(s.inv[i])) return comPeNoItem(s, i, pe);
  let ficha = s;
  for (let falta = pe; falta > 0 && ficha.inv.length === s.inv.length; falta--) {
    ficha = gastaUso(ficha, i);
  }
  return ficha;
}

/** O que custa fabricar um equipamento, em Recursos. `null`: não dá. */
export function custoDeFabricar({ item, grupo }: { item: Equipamento; grupo: string }) {
  const usos = Number(/(\d+) usos?\b/i.exec(item.st)?.[1] ?? 0);
  if (/^Recurso$|^Kit de Ferramentas$/.test(item.n)) return null;
  if (usos) return usos;
  if (!/Estr\s*\d/i.test(item.st) && !grupo.startsWith('Prote')) return null;
  return /Pesad/.test(grupo + item.n) ? 10 : /Médi/.test(grupo + item.n) ? 6 : 4;
}
/** Gasta os Recursos e põe o que foi feito na mochila. Se faltam, a mesma ficha. */
export const fabrica = (s: Ficha, novo: Item, custo: number): Ficha =>
  quantosDe(s, 'Recurso') < custo ? s : comItem(gastaRecursos(s, custo), novo);
function gastaRecursos(s: Ficha, quantos: number): Ficha {
  let ficha = s;
  for (let falta = quantos; falta > 0; falta--) {
    // De trás para a frente, o que muda não troca de lugar antes da hora.
    const onde = ficha.inv.findLastIndex((item) => nomeNoCatalogo(item) === 'Recurso');
    ficha = gastaUso(ficha, onde);
  }
  return ficha;
}

/** Atira: conta um ataque até a recarga. */
export const atira = (s: Ficha, i: number): Ficha =>
  tirosDoItem(s.inv[i]) ? mudaItem(s, i, (item) => ({ ...item, u: (item.u ?? 0) + 1 })) : s;
/** Recarrega com a Munição que tiver. Sem ela, devolve a mesma ficha. */
export function recarrega(s: Ficha, i: number): Ficha {
  const municao = achaItem(s, 'Munição');
  if (municao < 0) return s;
  return gastaUso(
    mudaItem(s, i, ({ u: _, ...item }) => item),
    municao,
  );
}

export const RODADAS_DE_LUZ = 6;
export const ehLuz = (item: Item) =>
  nomeNoCatalogo(item) === 'Fonte de Luz' || temMod(item, 'Radiante');
/** Acende com um Combustível. Sem ele, devolve a mesma ficha. */
export function acende(s: Ficha, i: number): Ficha {
  const combustivel = achaItem(s, 'Combustível');
  if (combustivel < 0) return s;
  const acesa = mudaItem(s, i, (item) => ({ ...item, ac: RODADAS_DE_LUZ }));
  return gastaUso({ ...acesa, maz: { ...acesa.maz, noescuro: false } }, combustivel);
}

/** Fabrica a modificação com os Recursos, ou só põe (`custo` 0). Sem Recursos, a mesma ficha. */
export function comMod(s: Ficha, i: number, nome: string, custo: number): Ficha {
  if (quantosDe(s, 'Recurso') < custo) return s;
  return gastaRecursos(
    mudaItem(s, i, (item) => ({ ...item, mods: [...(item.mods ?? []), nome] })),
    custo,
  );
}
export const semMod = (s: Ficha, i: number, nome: string): Ficha =>
  mudaItem(s, i, ({ mods, ga, ...solto }) => {
    const item = ga && ga !== nome ? { ...solto, ga } : solto;
    const resta = (mods ?? []).filter((cada) => cada !== nome);
    return resta.length ? { ...item, mods: resta } : item;
  });

/** As modificações que a Gambiarra põe: as que custam até 2. */
export const modsDaGambiarra = (item: Item) =>
  naMao(item) && !item.ga && (item.mods?.length ?? 0) < cabemMods(item)
    ? modsPara(item).filter((mod) => custoDaMod(mod) <= 2)
    : [];
export const comGambiarra = (s: Ficha, i: number, nome: string): Ficha =>
  mudaItem(comMod(s, i, nome, 0), i, (item) => ({ ...item, ga: nome }));
/** Fim da Cena: a gambiarra solta, e o equipamento sofre 2 PE. */
export const semGambiarras = (s: Ficha): Ficha =>
  s.inv.reduce((ficha, { ga }, i) => (ga ? comPeNoItem(semMod(ficha, i, ga), i, 2) : ficha), s);
/** Quanto a Economia de Materiais tira do custo, que nunca fica abaixo de 1. */
export const comEconomia = ({ habil }: Ficha, tipo: string, custo: number) =>
  custo &&
  Math.max(1, custo - habil.filter(({ n }) => n === `Economia de Materiais: ${tipo}`).length);

/** Do catálogo para a mochila: a durabilidade é o "Estr" dele. */
export const camposDoCatalogo = (item: Equipamento): Partial<Item> => {
  const dm = Number(/Estr\s*(\d+)/i.exec(item.st)?.[1] ?? 0);
  return {
    n: item.n,
    t: item.esp,
    ef: `${item.st} · ${item.ef}`,
    img: item.img,
    dm,
    dc: dm,
    pros: item.n === 'Prótese',
    cat: item.n,
  };
};

/** Onde ficou um item depois que a mochila mudou; -1 se ele acabou. */
export function ondeFicou(antes: readonly Item[], agora: readonly Item[], i: number) {
  const item = antes[i];
  if (!item || antes.length <= agora.length) return i;
  const mesmo = agora.indexOf(item);
  if (mesmo >= 0) return mesmo;
  // Mudou na mesma hora em que outro saiu: é o mais perto com a mesma cara.
  const igual = ({ n, ef, img }: Item) => n === item.n && ef === item.ef && img === item.img;
  return agora.findLastIndex((cada, j) => j <= i && igual(cada));
}
