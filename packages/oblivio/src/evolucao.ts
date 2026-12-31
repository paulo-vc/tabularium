/* A evolução: o que a Missão rende e o que cada Habilidade muda na ficha. */
import { GERAIS, PAPEIS } from './papeis';
import { comLimite, partilhaIgual, REGIOES, tiraLimite, vezesQueTem } from './regras';
import { CONHECIMENTOS } from './textos';
import type { Ficha, Habilidade } from './tipos';

/** Quantas Evoluções cada um recebe: 1, mais o nível de dificuldade. */
export const DIFICULDADES = [
  ['Fácil', 2],
  ['Média', 3],
  ['Difícil', 4],
] as const;

export const comEvolucoes = (s: Ficha, quantas: number): Ficha => ({
  ...s,
  evol: Math.max(0, Math.min(99, (s.evol ?? 0) + quantas)),
});

const APRIMORAMENTO = 'Aprimoramento de Estresse';
const SABE_TUDO = 'Sabe-tudo';
const CAO_VELHO = 'Cão Velho';
const ECONOMIA = 'Economia de Materiais';
const EMPRESTADO = 'Pegar Emprestado';
const TIPOS_DE_MATERIAL = ['Armas', 'Proteções', 'Consumíveis', 'Utilidades', 'Modificações'];
/** Quantas vezes cada uma pode ser obtida. As outras, uma. */
const VEZES: readonly (readonly [nome: string, vezes: number])[] = [
  [APRIMORAMENTO, 5],
  ['Aumento de Atributo', 2],
  [CAO_VELHO, 2],
  [ECONOMIA, 2],
  ['Aprender com a Prática', 99],
  [SABE_TUDO, CONHECIMENTOS.length * 3],
];
export const maximoDe = (nome: string) => VEZES.find(([cada]) => nome.startsWith(cada))?.[1] ?? 1;

export const MAZELAS_DO_CAO = ['Carne Fraca', 'Lentidão', 'Náusea', 'Sem Fôlego'];
const semTipo = (nome: string) => nome.replace(/\s*\(.*$/, '');

/** Quantas vezes já tem, contando as Únicas marcadas. */
export const quantasTem = (s: Ficha, nome: string) =>
  (s.habsel[nome] ? 1 : 0) + vezesQueTem(s, semTipo(nome));

/** As que pedem uma escolha: o nome guarda o que foi escolhido, depois dos dois-pontos. */
const pede = (nome: string) =>
  [CAO_VELHO, SABE_TUDO, ECONOMIA, EMPRESTADO].find((cada) =>
    nome.toLowerCase().startsWith(cada.toLowerCase()),
  );
const REFORCO = ' +1';

/** O que ainda se pode escolher com a Habilidade, se for preciso. */
export function escolhasDe(s: Ficha, nome: string): string[] {
  const qual = pede(nome);
  if (!qual) return [];
  const marcada = s.quais?.[qual];
  if (qual === ECONOMIA) {
    return TIPOS_DE_MATERIAL.filter(
      (tipo) => tipo !== marcada && !vezesQueTem(s, `${qual}: ${tipo}`),
    );
  }
  if (qual === EMPRESTADO) {
    return PAPEIS.filter(({ k }) => k !== s.papel)
      .flatMap(({ ini, un }) => [ini[0], ...un.map(([n]) => n)])
      .filter((n) => n !== marcada);
  }
  if (qual === CAO_VELHO) {
    return MAZELAS_DO_CAO.filter((mazela) => !vezesQueTem(s, `${qual}: ${mazela}`));
  }
  return CONHECIMENTOS.map(({ n }) => n).filter((n) => vezesQueTem(s, `${qual}: ${n}`) < 3);
}
/** A escolha é de cada Partida, não de quando se obtém. */
export const escolheDepois = (nome: string) => pede(nome) === EMPRESTADO;
/** Dá para obter mais de uma vez sem escolher nada: uma linha só, com a conta. */
export const soSoma = (nome: string) => maximoDe(nome) > 1 && !pede(nome) && !ehDaPratica(nome);
/** O que foi escolhido numa Única marcada. */
export const qualDe = (s: Ficha, nome: string) => s.quais?.[pede(nome) ?? ''] ?? '';
export const comQual = (s: Ficha, nome: string, escolha: string): Ficha => {
  const qual = pede(nome);
  return qual ? { ...s, quais: { ...s.quais, [qual]: escolha } } : s;
};
/** O que já foi escolhido, ou nada. */
export const escolhidaEm = (nome: string) =>
  pede(nome) ? (/:\s*(.+)$/.exec(nome)?.[1].replace(REFORCO, '').trim() ?? '') : '';

const comNoFim = (s: Ficha, n: string, e: string): Ficha => ({
  ...s,
  habil: [...s.habil, { n, e }],
});

/** Põe a Habilidade nas adquiridas e aplica o que ela muda, sem gastar Evolução. */
export function obtem(s: Ficha, [nome, texto]: Habilidade, escolha = ''): Ficha {
  const qual = pede(nome);
  if (qual && escolha) {
    const conhecimento =
      qual === SABE_TUDO ? CONHECIMENTOS.find(({ n }) => n === escolha) : undefined;
    if (!conhecimento) return comNoFim(s, `${qual}: ${escolha}`, texto);
    const reforco = s.conh[conhecimento.k] ? REFORCO : '';
    return {
      ...comNoFim(s, `${qual}: ${escolha}${reforco}`, texto),
      conh: { ...s.conh, [conhecimento.k]: true },
    };
  }
  const nova = comNoFim(s, nome, texto);
  if (!nome.startsWith(APRIMORAMENTO)) return nova;
  // Os 4 de limite já entram divididos no corpo.
  const vai = partilhaIgual(nova, undefined, 4);
  return REGIOES.reduce(
    (ficha, [k]) => comLimite(ficha, k, ficha.estresse[k].m + (vai[k] ?? 0)),
    nova,
  );
}

/** Tira a Habilidade, e a especialidade que ela deu. */
export function semHabilidade(s: Ficha, i: number): Ficha {
  const tirada = s.habil.at(i)?.n ?? '';
  const habil = s.habil.filter((_, j) => j !== i);
  if (tirada.startsWith(APRIMORAMENTO)) return tiraLimite({ ...s, habil }, 4);
  const conhecimento =
    pede(tirada) === SABE_TUDO && !tirada.endsWith(REFORCO)
      ? CONHECIMENTOS.find(({ n }) => n === escolhidaEm(tirada))
      : undefined;
  return conhecimento
    ? { ...s, habil, conh: { ...s.conh, [conhecimento.k]: false } }
    : { ...s, habil };
}

/** Tira todas as vezes que ela foi obtida. */
export const semNenhuma = (s: Ficha, nome: string): Ficha => {
  const i = s.habil.findIndex(({ n }) => n === nome);
  return i < 0 ? s : semNenhuma(semHabilidade(s, i), nome);
};

/** Escolhe, ou troca a escolha, de uma que já está nas adquiridas. O lugar dela não muda. */
export function escolheEm(s: Ficha, i: number, escolha: string): Ficha {
  const atual = s.habil.at(i);
  const qual = atual && pede(atual.n);
  if (!atual || !qual) return s;
  const nova = obtem(semHabilidade(s, i), [`${qual} (Passivo)`, atual.e], escolha);
  const ultima = nova.habil[nova.habil.length - 1];
  return { ...nova, habil: [...nova.habil.slice(0, i), ultima, ...nova.habil.slice(i, -1)] };
}

/** Gasta uma Evolução na Habilidade. Sem poder, devolve a mesma ficha. */
export function evolui(s: Ficha, hab: Habilidade, escolha = ''): Ficha {
  const [nome] = hab;
  const opcoes = escolhasDe(s, nome);
  if (!s.evol || quantasTem(s, nome) >= maximoDe(nome)) return s;
  if (opcoes.length && !escolheDepois(nome) && !opcoes.includes(escolha)) return s;
  const paga = comEvolucoes(s, -1);
  const geral = GERAIS.some(([cada]) => cada === nome);
  return geral || quantasTem(s, nome)
    ? obtem(paga, hab, escolha)
    : comQual({ ...paga, habsel: { ...s.habsel, [nome]: true } }, nome, escolha);
}

const DA_PRATICA = 'Aprender com a Prática';
export const ehDaPratica = (nome: string) => nome.startsWith(DA_PRATICA);
const aprendida = ([n, texto]: Habilidade) => ({ n, e: `${texto} (${DA_PRATICA})` });
/** Aprende a Habilidade de outra Persona do grupo. */
export const aprende = (s: Ficha, hab: Habilidade): Ficha =>
  !s.evol || quantasTem(s, hab[0])
    ? s
    : { ...comEvolucoes(s, -1), habil: [...s.habil, aprendida(hab)] };
/** O mesmo, no lugar de uma que já está nas adquiridas. */
export const aprendeEm = (s: Ficha, i: number, hab: Habilidade): Ficha => ({
  ...s,
  habil: s.habil.map((cada, j) => (j === i ? aprendida(hab) : cada)),
});
