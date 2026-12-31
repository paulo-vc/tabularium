/* As Habilidades no palco: em quem cada uma cai, quanto custa e o que faz. */
import { comFicha, dePe, ladoDe } from './cena';
import { companhiaAoLado, contas, metade } from './regras';
import type { Ficha, HabilidadePreparada, Mesa, NaCena } from './tipos';

export type Efeito =
  | { t: 'dano'; d: string; direto: boolean }
  | { t: 'protecao'; d: string }
  | { t: 'cura'; d: string }
  /** Tira uma Mazela do alvo, à escolha. */
  | { t: 'tira' }
  | { t: 'poe'; quais: readonly string[] }
  /** Aumenta a Proteção máxima até o fim da Cena. */
  | { t: 'protege'; quanto: number }
  /** A Companhia morde a Proteção do alvo e sofre o mesmo tanto. */
  | { t: 'pega' }
  /** Só avisa: o que a pessoa faz depois é com ela. */
  | { t: 'apoio'; x: string };

export interface HabilidadeNoPalco {
  n: string;
  pa: number;
  al: string;
  /** Do outro lado, ou do nosso. */
  em: 'outro' | 'nosso';
  /** Pode cair em quem usa. */
  emMim?: boolean;
  /** Cai em todos do nosso lado, sem escolher. */
  todos?: boolean;
  /** Testa Duelo antes. Na disputa, quem usa diz se venceu. */
  teste?: 'teste' | 'disputa';
  efeito: Efeito;
}

const EMPRESTADO = 'Pegar Emprestado';
const semCusto = (n: string) => n.replace(/\s*\(.*$/, '').trim();

/** As que o palco já sabe fazer. */
const PRONTAS: Record<string, (s: Ficha) => Omit<HabilidadeNoPalco, 'n'>> = {
  'Ajudar os Necessitados': ({ mente }) => ({
    pa: 2,
    al: '1',
    em: 'nosso',
    efeito: { t: 'cura', d: String(metade(mente)) },
  }),
  'Última Esperança': ({ mente }) => ({
    pa: 4,
    al: '',
    em: 'nosso',
    todos: true,
    efeito: { t: 'cura', d: String(mente) },
  }),
  Bálsamo: () => ({ pa: 1, al: '1', em: 'nosso', emMim: true, efeito: { t: 'tira' } }),
  'Recuperar os Ânimos': ({ determinacao }) => ({
    pa: 1,
    al: '3',
    em: 'nosso',
    efeito: { t: 'cura', d: String(metade(determinacao)) },
  }),
  'Instrução Decisiva': () => ({
    pa: 3,
    al: '',
    em: 'nosso',
    efeito: { t: 'apoio', x: 'Age agora, sem PA' },
  }),
  'Feedback Defensivo': ({ mente }) => ({
    pa: 2,
    al: '',
    em: 'nosso',
    teste: 'teste',
    efeito: { t: 'protege', quanto: metade(mente) },
  }),
  'Pega!': () => ({ pa: 2, al: '3', em: 'outro', teste: 'teste', efeito: { t: 'pega' } }),
  'Ponto Fraco': () => ({
    pa: 4,
    al: '4',
    em: 'outro',
    teste: 'disputa',
    efeito: { t: 'poe', quais: ['carnefraca', 'lentidao', 'nausea', 'nochao'] },
  }),
};

/** As que mudam o ataque com a arma. */
export interface Jeito {
  n: string;
  pa: number;
  al?: string;
  /** Anda para a frente antes, e soma as Casas ao dano se acabar com a Proteção. */
  avanca?: boolean;
  /** Em quem já está sem Proteção, o PE é automático. */
  dupla?: boolean;
  /** Abre mão da própria Proteção para acabar com a do alvo. */
  ariete?: boolean;
}
const JEITOS: readonly Jeito[] = [
  { n: 'Ataque em Dupla', pa: 5, dupla: true },
  { n: 'Estocada', pa: 2, avanca: true },
  { n: 'Aríete', pa: 5, al: '2', ariete: true },
];

/** Todas as que a Persona tem: a do Papel, as Únicas marcadas e as adquiridas. */
export function habilidadesDe(s: Ficha): { n: string; x: string }[] {
  const { ini, un } = contas(s).papel;
  const todas = [
    { n: ini[0], x: ini[1] },
    ...un.filter(([n]) => s.habsel[n]).map(([n, x]) => ({ n, x })),
    ...s.habil.map(({ n, e }) => ({ n, x: e })),
  ].map(({ n, x }) => ({ n: semCusto(n), x }));
  // A de um aliado, em Pegar Emprestado, vale como sua.
  for (const { n } of [...todas]) {
    if (!n.startsWith(EMPRESTADO)) continue;
    const qual = semCusto(n.split(':')[1] ?? s.quais?.[EMPRESTADO] ?? '');
    if (qual) todas.push({ n: qual, x: '' });
  }
  return todas.filter(({ n }, i) => n && todas.findIndex((cada) => cada.n === n) === i);
}
export const temNoPalco = (s: Ficha, nome: string) => habilidadesDe(s).some(({ n }) => n === nome);
export const jeitosDe = (s: Ficha) => JEITOS.filter(({ n }) => temNoPalco(s, n));

/** As que a pessoa preparou: ela diz o que a Habilidade faz. */
const daPreparada = (n: string, dela: HabilidadePreparada): HabilidadeNoPalco => {
  const nosso = dela.ef === 'cura' || dela.ef === 'tira';
  return {
    n,
    pa: dela.pa,
    al: dela.al,
    em: nosso ? 'nosso' : 'outro',
    ...(nosso ? { emMim: true } : {}),
    efeito:
      dela.ef === 'dano'
        ? { t: 'dano', d: dela.d, direto: !!dela.direto }
        : dela.ef === 'poe'
          ? { t: 'poe', quais: dela.maz ? [dela.maz] : [] }
          : dela.ef === 'tira'
            ? { t: 'tira' }
            : { t: dela.ef, d: dela.d },
  };
};

/** O que dá para usar tocando em alguém. */
export function noPalcoDe(s: Ficha): (HabilidadeNoPalco & { preparada?: boolean })[] {
  const prontas = habilidadesDe(s).flatMap(({ n }) => {
    // Sem a criatura por perto, não há quem morda.
    if (s.noPalco?.[n] || !PRONTAS[n] || (n === 'Pega!' && !companhiaAoLado(s))) return [];
    return [{ n, ...PRONTAS[n](s) }];
  });
  return [
    ...prontas,
    ...Object.entries(s.noPalco ?? {}).map(([n, dela]) => ({
      ...daPreparada(n, dela),
      preparada: true,
    })),
  ];
}
/** As que têm botão próprio no palco: as outras se usam como na folha. */
export const temBotaoNoPalco = (s: Ficha, n: string) =>
  !!PRONTAS[n] || !!s.noPalco?.[n] || JEITOS.some((cada) => cada.n === n) || n === 'Abrir Feridas';

/** Quem está na frente do alvo, de pé, e tem a Habilidade de protegê-lo. */
export function quemProtege(
  mesa: Mesa,
  alvo: NaCena,
  dona: (um: NaCena) => Ficha | undefined,
  nome: 'Escudo Humano' | 'Repartir a Dor',
): { um: NaCena; f: Ficha } | undefined {
  return mesa.ps
    .flatMap((um) => {
      const f = dona(um);
      const naFrente =
        ladoDe(um) === ladoDe(alvo) && !!um.lugar && !!alvo.lugar && um.lugar < alvo.lugar;
      return f &&
        naFrente &&
        temNoPalco(f, nome) &&
        (nome !== 'Escudo Humano' || !f.maz.nochao) &&
        dePe(comFicha(um, f))
        ? [{ um, f }]
        : [];
    })
    .sort((a, b) => b.f.carne - a.f.carne)[0];
}
