import { type ClassData, type ClassLevel, type Feature, type Library, type Subclass } from './book';
import { UNLIMITED } from './rules';

/** Uma habilidade na tabela. `sub`: vem da subclasse. */
export type TableFeature = Omit<Feature, 'level'> & { sub?: boolean };

/** O que a classe ganha num nível, com a subclasse escolhida ou o lembrete de escolher. */
export function gainsAt(
  data: ClassData,
  level: number,
  subclass: Subclass | undefined,
  library: Library,
): TableFeature[] {
  const at = (features: readonly Feature[]) => features.filter((one) => one.level === level);
  const others = library.subclasses.some(
    (one) => one.class === data.id && at(one.features).length > 0,
  );
  const sub = subclass
    ? at(subclass.features).map((one) => ({ ...one, sub: true }))
    : level === data.subclassLevel
      ? [{ name: data.subclassName, text: 'Hora de escolher.', sub: true }]
      : others
        ? [
            {
              name: `Habilidade de ${data.subclassName.toLowerCase()}`,
              text: 'Depende da subclasse escolhida.',
              sub: true,
            },
          ]
        : [];
  return [
    ...at(data.features),
    ...sub,
    ...(data.boosts.includes(level)
      ? [
          {
            name: 'Melhoria de atributo ou talento',
            text: '+2 num atributo, +1 em dois, ou um talento.',
          },
        ]
      : []),
  ];
}

type Column = readonly [name: string, value: (level: number, row: ClassLevel) => string | number];
const grows =
  (...steps: (readonly [number, string | number])[]) =>
  (level: number) =>
    steps.findLast(([from]) => level >= from)?.[1] ?? '';
const COLUMNS: Record<string, readonly Column[]> = {
  barbaro: [
    ['Fúrias', (_, { rages = 0 }) => (rages >= UNLIMITED - 9 ? 'sem limite' : rages)],
    ['Dano da fúria', (_, { rageDamage = 0 }) => `+${rageDamage}`],
  ],
  bardo: [['Inspiração', grows([1, 'd6'], [5, 'd8'], [10, 'd10'], [15, 'd12'])]],
  clerigo: [['Canalizar', grows([2, 1], [6, 2], [18, 3])]],
  druida: [['Forma até', grows([2, 'ND 1/4'], [4, 'ND 1/2'], [8, 'ND 1'])]],
  guerreiro: [
    ['Ataques', grows([1, 1], [5, 2], [11, 3], [20, 4])],
    ['Surto', grows([2, 1], [17, 2])],
    ['Indomável', grows([9, 1], [13, 2], [17, 3])],
  ],
  ladino: [['Furtivo', (level) => `${Math.ceil(level / 2)}d6`]],
  monge: [
    ['Dado', grows([1, 'd4'], [5, 'd6'], [11, 'd8'], [17, 'd10'])],
    ['Chi', (level) => (level > 1 ? level : '')],
    ['Movimento', grows([2, '+3 m'], [6, '+4,5 m'], [10, '+6 m'], [14, '+7,5 m'], [18, '+9 m'])],
  ],
  paladino: [
    ['Cura', (level) => `${level * 5} PV`],
    ['Aura', grows([6, '3 m'], [18, '9 m'])],
  ],
  patrulheiro: [['Inimigos', grows([1, 1], [6, 2], [14, 3])]],
  feiticeiro: [
    ['Pontos', (level) => (level > 1 ? level : '')],
    ['Metamagia', grows([3, 2], [10, 3], [17, 4])],
  ],
};

/** O maior círculo com espaço na linha. */
const topOf = (slots: readonly number[]) => slots.findLastIndex((count) => count > 0) + 1;

/** A tabela da classe, como no livro. */
export function ClassTable({
  id,
  subclass,
  level: now,
  library,
}: {
  id: string;
  subclass: Subclass | undefined;
  /** O nível de quem joga nesta classe: a linha fica pintada. */
  level: number | undefined;
  library: Library;
}) {
  const data = library.classById.get(id);
  if (!data) return null;
  const warlock = id === 'bruxo';
  const columns = COLUMNS[id] ?? [];
  const circles =
    data.casting && !warlock ? Math.max(...data.table.map(({ slots }) => topOf(slots))) : 0;
  const cantrips = data.table.some((row) => row.cantrips);
  const known = data.mode === 'conhece';
  return (
    <div className="overflow-x-auto">
      <table className="tb">
        <thead>
          <tr>
            <th>Nível</th>
            <th>Prof.</th>
            <th>O que ganha</th>
            {columns.map(([name]) => (
              <th key={name}>{name}</th>
            ))}
            {cantrips && <th>Truques</th>}
            {known && <th>Conhecidas</th>}
            {warlock && (
              <>
                <th>Espaços</th>
                <th>Círculo</th>
                <th>Invocações</th>
              </>
            )}
            {Array.from({ length: circles }, (_, at) => (
              <th key={at} title={`Espaços de ${at + 1}º círculo`}>
                {at + 1}º
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.table.map((row, index) => {
            const level = index + 1;
            const gains = gainsAt(data, level, subclass, library);
            const top = topOf(row.slots);
            return (
              <tr key={level} data-aqui={level === now || undefined}>
                <td>
                  <b>{level}</b>
                </td>
                <td>+{2 + Math.floor(index / 4)}</td>
                <td className="min-w-[210px]">
                  {gains.map(({ name, sub }, at) => (
                    <span key={name} className={sub ? 'ac' : ''}>
                      {name}
                      {at < gains.length - 1 && ', '}
                    </span>
                  ))}
                </td>
                {columns.map(([name, value]) => (
                  <td key={name} className="whitespace-nowrap">
                    {value(level, row)}
                  </td>
                ))}
                {cantrips && <td>{row.cantrips}</td>}
                {known && <td>{row.known || ''}</td>}
                {warlock && (
                  <>
                    <td>{row.slots[top - 1]}</td>
                    <td>{top}º</td>
                    <td>{row.invocations || ''}</td>
                  </>
                )}
                {row.slots.slice(0, circles).map((count, at) => (
                  <td key={at}>{count || ''}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
