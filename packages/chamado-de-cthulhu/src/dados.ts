/* Os dados: sorteio justo e aviso para a mesa do app, que mostra a rolagem no registro. */
import type { Saida } from './tipos';

const sorteio = new Uint32Array(1);

/** Um dado justo, com o sorteio do navegador. */
export const dado = (lados: number): number => {
  const teto = Math.floor(0x100000000 / lados) * lados;
  do crypto.getRandomValues(sorteio);
  while (sorteio[0] >= teto);
  return (sorteio[0] % lados) + 1;
};

export function rolaFormula(formula: string, extra = '0', maximo = false) {
  let total = 0;
  const partes: string[] = [];
  const dados: Saida[] = [];
  const limpa = formula
    .replace(/\s/g, '')
    .replace(/DX\/2/g, `(${extra})/2`)
    .replace(/DX/g, `(${extra})`);
  for (const cada of limpa.matchAll(/([+-]?)\(?(-?)(?:(\d*)d(\d+)|(\d+))\)?(\/2)?/gi)) {
    const sinal = (cada[1] === '-' ? -1 : 1) * (cada[2] === '-' ? -1 : 1);
    let parte = 0;
    let conta = '';
    if (cada[4]) {
      const quantos = Math.min(40, +(cada[3] || 1));
      const saidas = Array.from({ length: quantos }, () => (maximo ? +cada[4] : dado(+cada[4])));
      parte = saidas.reduce((soma, item) => soma + item, 0);
      dados.push(...saidas.map((valor) => ({ faces: +cada[4], valor })));
      conta = `${quantos}d${cada[4]} (${saidas.join(', ')})`;
    } else {
      parte = +cada[5];
      if (!parte) {
        continue;
      }
      conta = String(parte);
    }
    if (cada[6]) {
      parte = Math.floor(parte / 2);
      conta += ' ÷ 2';
    }
    total += sinal * parte;
    partes.push(`${partes.length ? (sinal < 0 ? '− ' : '+ ') : sinal < 0 ? '−' : ''}${conta}`);
  }
  return { t: Math.max(0, total), x: partes.join(' '), ds: dados };
}

export const NOMES_DO_NIVEL = [
  'Falha crítica',
  'Falha',
  'Sucesso',
  'Sucesso bom',
  'Extremo',
  'Extremo, e 01 é crítico',
];

export const faixasDoTeste = (valor: number): [string, string][] => {
  const abaixo = Math.floor;
  const desastre = valor < 50 ? 96 : 100;
  return [
    ['Falha crítica', desastre === 100 ? '100' : '96 a 100'],
    ['Falha', valor + 1 < desastre ? `${valor + 1} a ${desastre - 1}` : '–'],
    ['Sucesso', `até ${valor}`],
    ['Sucesso bom', abaixo(valor / 2) ? `até ${abaixo(valor / 2)}` : '–'],
    ['Extremo', `até ${Math.max(1, abaixo(valor / 5))}`],
  ];
};

export const nivelDeSucesso = (saiu: number, valor: number) =>
  saiu === 1
    ? 5
    : saiu === 100 || (valor < 50 && saiu >= 96)
      ? 0
      : saiu <= Math.floor(valor / 5)
        ? 4
        : saiu <= Math.floor(valor / 2)
          ? 3
          : saiu <= valor
            ? 2
            : 1;

export function rolaD100(valor: number, bonus = 0) {
  const unidade = dado(10) % 10;
  const saidas = Array.from({ length: 1 + Math.abs(bonus) }, () => (dado(10) % 10) * 10).map(
    (item) => (item + unidade === 0 ? 100 : item + unidade),
  );
  const fica = bonus >= 0 ? Math.min(...saidas) : Math.max(...saidas);
  return { r: fica, d: saidas, n: nivelDeSucesso(fica, valor) };
}
