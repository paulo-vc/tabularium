import { CLASSES, type AttributeId, type ClassData, type ProficiencyId, type Rank } from './rules';

type Track = [number, Rank][];
export type Magic = 'nenhuma' | 'tres' | 'quatro' | 'dois';
export const DEFENSES = ['fortitude', 'reflexos', 'vontade', 'percepcao'] as const;
export const WEAPONS = ['simples', 'marcial', 'avancada'] as const;
export const ARMORS = ['leve', 'media', 'pesada'] as const;
export type Training = (typeof WEAPONS)[number] | (typeof ARMORS)[number];

/** O que a pessoa muda numa classe criada. O resto da progressão vem da classe de partida. */
export interface ClassDraft {
  nome: string;
  texto: string;
  emblema: string;
  chave: AttributeId[];
  pv: number;
  pericias: number;
  treinadas: string[];
  /** Quais defesas começam como especialista. */
  boas: string[];
  treinos: Training[];
  magia: Magic;
  atributoMagia: AttributeId;
  tradicao: string;
  espontanea: boolean;
  ganhos: { nivel: number; nome: string; texto: string }[];
  rotulo: string;
  opcoes: string;
}

const startRank = (data: ClassData, id: ProficiencyId) =>
  data.prof[id]?.find(([level]) => level === 1)?.[1] ?? 0;

export const draftFrom = (data: ClassData): ClassDraft => ({
  nome: data.own ? data.nome : '',
  texto: data.texto ?? '',
  emblema: data.emblema ?? data.id,
  chave: data.chave.slice(0, 4),
  pv: data.pv,
  pericias: data.pericias,
  treinadas: [...data.treinadas],
  boas: DEFENSES.filter((id) => startRank(data, id) >= 2),
  treinos: [...WEAPONS, ...ARMORS].filter((id) => startRank(data, id) >= 1),
  magia: !data.magia
    ? 'nenhuma'
    : data.magia.dois
      ? 'dois'
      : data.magia.espacos >= 4
        ? 'quatro'
        : 'tres',
  atributoMagia: data.magia?.atributo ?? 'int',
  tradicao: data.magia?.tradicao ?? '',
  espontanea: data.magia?.espontanea ?? false,
  ganhos: data.ganhos.map(([nivel, nome, texto = '']) => ({ nivel, nome, texto })),
  rotulo: data.subclasse?.rotulo ?? '',
  opcoes: (data.subclasse?.opcoes ?? []).join('\n'),
});

/** A melhor progressão que a classe de partida tem entre estas proficiências. */
function bestTrack(data: ClassData, ids: readonly ProficiencyId[], fallback: Track): Track {
  const tracks = ids.flatMap((id) => (data.prof[id] ? [data.prof[id]] : []));
  // O último grau maior ganha; no empate, o que chega antes.
  const end = (track: Track): readonly [number, number] => track.at(-1) ?? [1, 0];
  const [best] = tracks.sort((a, b) => end(b)[1] - end(a)[1] || end(a)[0] - end(b)[0]);
  return best ?? fallback;
}
const MAGIC_TRACK: Track = [
  [1, 1],
  [7, 2],
  [15, 3],
  [19, 4],
];
const TWO_RANKS_TRACK: Track = [
  [1, 1],
  [9, 2],
  [17, 3],
];

/** Uma classe inteira, no formato das do livro, para as contas da ficha valerem igual. */
export function classFrom(draft: ClassDraft, base: ClassData, id: string): ClassData {
  const prof = new Map(Object.entries(base.prof)) as Map<ProficiencyId, Track>;
  for (const defense of DEFENSES) {
    const good = draft.boas.includes(defense);
    if (good === startRank(base, defense) >= 2) continue;
    const track: Track = good
      ? [
          [1, 2],
          [9, 3],
        ]
      : [
          [1, 1],
          [9, 2],
        ];
    prof.set(defense, track);
  }
  const weapon = bestTrack(base, ['marcial', 'simples', 'desarmado'], [[1, 1]]);
  for (const kind of WEAPONS) {
    if (!draft.treinos.includes(kind)) prof.delete(kind);
    else prof.set(kind, base.prof[kind] ?? weapon);
  }
  const armor = bestTrack(base, ['pesada', 'media', 'leve', 'sem'], [[1, 1]]);
  for (const kind of ARMORS) {
    if (!draft.treinos.includes(kind)) prof.delete(kind);
    else prof.set(kind, base.prof[kind] ?? armor);
  }
  if (draft.magia === 'nenhuma') prof.delete('magia');
  else
    prof.set('magia', base.prof.magia ?? (draft.magia === 'dois' ? TWO_RANKS_TRACK : MAGIC_TRACK));

  const paths = draft.opcoes
    .split('\n')
    .map((one) => one.trim())
    .filter(Boolean);
  const { magia: _magic, subclasse: _path, ...rest } = base;
  return {
    ...rest,
    id,
    nome: draft.nome.trim(),
    en: '',
    texto: draft.texto.trim(),
    emblema: draft.emblema,
    own: true,
    chave: draft.chave,
    pv: draft.pv,
    pericias: draft.pericias,
    treinadas: draft.treinadas,
    prof: Object.fromEntries(prof),
    ganhos: draft.ganhos
      .filter(({ nome }) => nome.trim())
      .sort((a, b) => a.nivel - b.nivel)
      .map(({ nivel, nome, texto }) => [nivel, nome.trim(), texto.trim()]),
    ...(draft.magia !== 'nenhuma' && {
      magia: {
        atributo: draft.atributoMagia,
        espacos: draft.magia === 'quatro' ? 4 : draft.magia === 'dois' ? 2 : 3,
        ...(draft.tradicao && { tradicao: draft.tradicao }),
        ...(draft.magia === 'dois' && { dois: true }),
        ...(draft.magia === 'tres' && base.magia?.extra && { extra: base.magia.extra }),
        espontanea: draft.espontanea,
      },
    }),
    ...(paths.length > 0 && {
      subclasse: { rotulo: draft.rotulo.trim() || 'Caminho', opcoes: paths },
    }),
  };
}

export const START_CLASS = CLASSES.find(({ id }) => id === 'guerreiro') as ClassData;
