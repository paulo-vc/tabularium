/* Os dados: sorteio justo e as faixas do teste. */
import type { Rolada, Saida } from './tipos';

const sorteio = new Uint32Array(1);

/** Um dado justo, com o sorteio do navegador. */
export const dado = (lados: number): number => {
  const teto = Math.floor(0x100000000 / lados) * lados;
  do crypto.getRandomValues(sorteio);
  while (sorteio[0] >= teto);
  return (sorteio[0] % lados) + 1;
};

/** Uma da lista, à sorte. */
export const umDe = <T>(lista: readonly T[]): T => lista[dado(lista.length) - 1];

export const embaralha = <T>(lista: readonly T[]): T[] =>
  lista
    .map((item) => [dado(1_000_000), item] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, item]) => item);

export function rolaFormula(formula: string, extra = '0', maximo = false): Rolada {
  let total = 0;
  const partes: string[] = [];
  const dados: Saida[] = [];
  const somado = extra === '0' ? '' : extra.startsWith('-') ? extra : `+${extra}`;
  const limpa = formula.replace(/\s/g, '').replace(/\+?DX/g, somado);
  for (const [, sinal, vezes, faces, fixo] of limpa.matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/gi)) {
    const lado = sinal === '-' ? -1 : 1;
    let parte = +(fixo || 0);
    let conta = fixo;
    if (faces) {
      const saidas = Array.from({ length: Math.min(40, +(vezes || 1)) }, () =>
        maximo ? +faces : dado(+faces),
      );
      parte = saidas.reduce((soma, item) => soma + item, 0);
      dados.push(...saidas.map((valor) => ({ faces: +faces, valor })));
      conta = `${saidas.length}d${faces} (${saidas.join(', ')})`;
    }
    total += lado * parte;
    partes.push(`${partes.length ? (lado < 0 ? '− ' : '+ ') : lado < 0 ? '−' : ''}${conta}`);
  }
  return { t: Math.max(0, total), x: partes.join(' '), ds: dados };
}

/** Os níveis do teste, de 0 a 4. */
export const NOMES_DO_NIVEL = ['Falha crítica', 'Falha', 'Sucesso', 'Sucesso bom', 'Extremo'];
export const DESASTRE = 0;
export const SUCESSO = 2;
/** O extremo vale como crítico: dobra o dano e a cura. */
export const EXTREMO = 4;

/** Dados iguais: 11, 22, 33… */
const iguais = (saiu: number) => saiu < 100 && saiu % 11 === 0;

/** O nível de um teste. Com `dobras`, vale a regra do livro: dados iguais, 01 e 100. */
export function nivelDoTeste(saiu: number, valor: number, dobras = false): number {
  const passou = saiu <= Math.min(99, valor);
  if (dobras) {
    if (saiu === 1) return EXTREMO;
    if (saiu === 100) return DESASTRE;
    if (passou) return iguais(saiu) ? EXTREMO : SUCESSO;
    return iguais(saiu) ? DESASTRE : 1;
  }
  if (saiu === 1) return EXTREMO;
  if (passou) return saiu <= 5 ? EXTREMO : saiu <= Math.floor(valor / 2) ? 3 : SUCESSO;
  return saiu >= 96 ? DESASTRE : 1;
}

/** O nível, o nome dele e o que precisa sair. */
export function faixasDoTeste(valor: number, dobras = false): [number, string, string][] {
  const metade = Math.floor(valor / 2);
  return dobras
    ? [
        [DESASTRE, 'Falha crítica', 'dupla ou 00'],
        [1, 'Falha', `acima de ${valor}`],
        [SUCESSO, 'Sucesso', `até ${valor}`],
        [EXTREMO, 'Crítico', '01 ou dupla'],
      ]
    : [
        [DESASTRE, 'Falha crítica', '96 a 100'],
        [1, 'Falha', `acima de ${valor}`],
        [SUCESSO, 'Sucesso', `até ${valor}`],
        [3, 'Sucesso bom', metade > 5 ? `até ${metade}` : '–'],
        [EXTREMO, 'Extremo', '01 a 05'],
      ];
}

/** Letalidade: igual ou menor, morre. Se não, os dois dados somados são o dano; 0 vale 10. */
export function rolaLetalidade(valor: number, protecao = 0) {
  const saiu = dado(100);
  const dezena = Math.floor((saiu % 100) / 10) || 10;
  const unidade = saiu % 10 || 10;
  return { r: saiu, morre: saiu <= valor, dano: Math.max(0, dezena + unidade - protecao) };
}
