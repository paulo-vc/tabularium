import { useState, type ReactNode } from 'react';
import {
  ABILITIES,
  ABILITY_NAMES,
  ABILITY_SHORT,
  boostText,
  circle,
  CONDITIONS,
  decimal,
  EXHAUSTION,
  isHalfCaster,
  matches,
  REMINDERS,
  SKILLS,
  skillName,
  type OptionList,
} from './book';
import { ClassTable, gainsAt } from './ClassTable';
import { CreatureList } from './Companions';
import { useDnd } from './context';
import { Creations } from './Creations';
import { ClassIcon } from './ClassIcon';
import { Icon, isIcon } from './icons';
import { gearText, priceText, weightText } from './items';
import { MagicList } from './ItemsTab';
import { Labeled, MoreList, SearchBox, Section, Select, Window } from './parts';
import { SpellList, SpellRow, SpellText } from './Spells';

export const CODEX_PARTS = [
  ['classes', 'Classes'],
  ['racas', 'Raças'],
  ['magias', 'Magias'],
  ['criaturas', 'Criaturas'],
  ['equipamento', 'Equipamento'],
  ['magicos', 'Itens mágicos'],
  ['talentos', 'Talentos'],
  ['antecedentes', 'Antecedentes'],
  ['opcoes', 'Estilos e poderes'],
  ['condicoes', 'Condições'],
  ['regras', 'Regras'],
  ['criar', 'Criar o seu'],
] as const;
export type CodexPart = (typeof CODEX_PARTS)[number][0];

const OPTION_TITLES: readonly (readonly [OptionList, string])[] = [
  ['estilo', 'Estilos de luta'],
  ['metamagia', 'Metamagia'],
  ['invocacao', 'Invocações místicas'],
  ['pacto', 'Dádivas do pacto'],
  ['presa', 'Presa do caçador'],
  ['defesa', 'Táticas defensivas'],
  ['multi', 'Ataque múltiplo'],
  ['superior', 'Defesa superior'],
  ['dragao', 'Ancestral dracônico'],
];

const Entry = ({
  title,
  tag,
  children,
}: {
  title: string;
  tag?: string | undefined;
  children: ReactNode;
}) => (
  <div className="row py-2">
    <b>{title}</b>
    {tag && <span className="tag ml-2">{tag}</span>}
    <div className="dim">{children}</div>
  </div>
);
const sentences = (...parts: (string | false | undefined)[]) =>
  parts
    .filter((one): one is string => Boolean(one))
    .map((one) => one.replace(/\.$/, ''))
    .join('. ')
    .concat('.');

function ClassPages({ onSpells }: { onSpells: (id: string) => void }) {
  const { character, sheet, library } = useDnd();
  const [id, setId] = useState(Object.keys(sheet.classes)[0] ?? 'barbaro');
  const [wanted, setWanted] = useState<Record<string, string>>({});
  const data = library.classById.get(id);
  if (!data) return null;
  const subclasses = library.subclasses.filter((one) => one.class === id);
  const chosen = wanted[id] ?? character.subclasses[id] ?? '';
  const subclass = subclasses.find((one) => one.id === chosen);
  const level = sheet.classes[id];
  return (
    <>
      <div className="mb-5 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
        {library.classes.map((one) => (
          <button
            key={one.id}
            type="button"
            className={`b flex-col !px-0.5 !py-2 ${id === one.id ? 'sel' : ''}`}
            aria-pressed={id === one.id}
            onClick={() => setId(one.id)}
          >
            <ClassIcon id={library.classIcon(one.id)} size={30} />
            <span className="text-[.88rem]">{one.name}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-6">
        <Section title={data.name}>
          <p>
            {data.text} Dado de Vida d{data.die}. Resistências de{' '}
            {data.saves.map((one) => ABILITY_NAMES[one]).join(' e ')}. Atributos: {data.main}.
          </p>
          <div className="my-3 flex flex-wrap items-end gap-3">
            <Labeled
              label={`Ver na tabela com ${data.subclassName.toLowerCase()}`}
              className="flex-[0_1_300px]"
            >
              <Select
                value={subclass?.id ?? ''}
                options={[['', 'Nenhuma'], ...subclasses.map((one) => [one.id, one.name] as const)]}
                onChange={(value) => setWanted({ ...wanted, [id]: value })}
              />
            </Labeled>
            {data.casting && (
              <button type="button" className="b" onClick={() => onSpells(id)}>
                Ver as magias de {data.name.toLowerCase()}
              </button>
            )}
          </div>
          <ClassTable id={id} subclass={subclass} level={level} library={library} />
          {(subclass || level) && (
            <p className="dim mt-2 text-[.93rem]">
              {subclass && 'Em destaque, o que vem da subclasse. '}
              {level && 'A linha pintada é o seu nível.'}
            </p>
          )}
        </Section>
        <Section title="Habilidades nível por nível">
          {data.table.map((_, index) => {
            const gains = gainsAt(data, index + 1, subclass, library);
            return (
              gains.length > 0 && (
                <div key={index} className="row flex gap-3 py-2">
                  <b className="fc w-8 text-[1.15rem]">{index + 1}</b>
                  <div className="min-w-0 flex-1">
                    {gains.map(({ name, text, sub }) => (
                      <p key={name} className="mt-1.5 first:mt-0">
                        <b className={sub ? 'ac' : ''}>{name}</b>
                        <span className="dim block">{text}</span>
                      </p>
                    ))}
                  </div>
                </div>
              )
            );
          })}
        </Section>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {subclasses.map((one) => (
            <Section key={one.id} title={one.name}>
              {one.own && <span className="tag">sua</span>}
              {one.features.map((feature) => (
                <Entry
                  key={`${feature.level}${feature.name}`}
                  title={feature.name}
                  tag={`${feature.level}º`}
                >
                  {feature.text}
                </Entry>
              ))}
              {one.spells && (
                <Entry title="Magias">
                  {Object.entries(one.spells)
                    .map(
                      ([at, ids]) =>
                        `${at}º: ${ids
                          .flatMap((spell) => library.spellById.get(spell)?.name ?? [])
                          .join(', ')}`,
                    )
                    .join('. ')}
                  .
                </Entry>
              )}
            </Section>
          ))}
        </div>
      </div>
    </>
  );
}

function Races() {
  const { library } = useDnd();
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {library.races.map((race) => (
        <Section key={race.id} title={race.name}>
          <div className="flex items-center gap-3">
            <span className="ac">
              <Icon name={isIcon(race.id) ? race.id : 'pessoa'} size={46} />
            </span>
            <p>
              {race.text} {boostText(race.abilities)}
              {race.choose ? `, e +1 em outros ${race.choose}` : ''}. {decimal(race.speed)} m.
              {race.darkvision ? ` Visão no escuro ${race.darkvision} m.` : ''}{' '}
              {race.languages.join(', ')}.
            </p>
          </div>
          {race.traits.map(([name, text]) => (
            <Entry key={name} title={name}>
              {text}
            </Entry>
          ))}
          {race.subraces
            .filter(({ traits }) => traits.length > 0)
            .map((subrace) => (
              <div key={subrace.id} className="mt-3">
                <h3 className="fc">{subrace.name}</h3>
                <p className="dim">{boostText(subrace.abilities)}</p>
                {subrace.traits.map(([name, text]) => (
                  <Entry key={name} title={name}>
                    {text}
                  </Entry>
                ))}
              </div>
            ))}
        </Section>
      ))}
    </div>
  );
}

function Casters({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  const { library } = useDnd();
  const circles = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const count = (classId: string, level: number) =>
    library.spells.filter((one) => one.level === level && one.classes.includes(classId)).length;
  return (
    <Section title="Quem usa magia">
      <div className="overflow-x-auto">
        <table className="tb">
          <thead>
            <tr>
              <th>Classe</th>
              <th>Atributo</th>
              <th>Como</th>
              <th>Desde</th>
              <th>Até</th>
              <th>Truques</th>
              {circles.map((level) => (
                <th key={level}>{level}º</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {library.classes.map(
              (one) =>
                one.casting && (
                  <tr key={one.id} data-aqui={one.id === id || undefined}>
                    <td>
                      <button
                        type="button"
                        className="lk flex items-center gap-2"
                        aria-pressed={one.id === id}
                        onClick={() => onPick(one.id === id ? '' : one.id)}
                      >
                        <span className="ac">
                          <ClassIcon id={library.classIcon(one.id)} size={22} />
                        </span>
                        {one.name}
                      </button>
                    </td>
                    <td>{ABILITY_NAMES[one.casting]}</td>
                    <td>{one.mode}</td>
                    <td>{isHalfCaster(one) ? 2 : 1}º</td>
                    <td>{isHalfCaster(one) ? 5 : 9}º</td>
                    {[0, ...circles].map((level) => (
                      <td key={level}>{count(one.id, level) || ''}</td>
                    ))}
                  </tr>
                ),
            )}
          </tbody>
        </table>
      </div>
      <p className="dim mt-3">
        Toque numa classe para ver só as magias dela. Os números mostram quantas há em cada círculo.
        <b> Bárbaro</b>, <b>Guerreiro</b>, <b>Ladino</b> e <b>Monge</b> não conjuram, a não ser por
        uma subclasse que você criar.
      </p>
    </Section>
  );
}

function Searchable<T extends { name: string }>({
  items,
  texts,
  label,
  children,
}: {
  items: readonly T[];
  texts: (item: T) => (string | undefined)[];
  label?: string;
  children: (item: T) => ReactNode;
}) {
  const [search, setSearch] = useState('');
  return (
    <div className="pan">
      <SearchBox value={search} onChange={setSearch} {...(label && { label })} />
      <div className="mt-2">
        <MoreList key={search} items={items.filter((one) => matches(search, ...texts(one)))}>
          {children}
        </MoreList>
      </div>
    </div>
  );
}

/** O livro inteiro, e o lugar de criar o que não está nele. */
export function Codex({ part, onPart }: { part: CodexPart; onPart: (part: CodexPart) => void }) {
  const { library, open } = useDnd();
  const [caster, setCaster] = useState('');
  return (
    <div>
      <nav className="mb-5 flex flex-wrap gap-1.5" aria-label="Códice">
        {CODEX_PARTS.map(([id, name]) => (
          <button
            key={id}
            type="button"
            className={`b s ${part === id ? 'sel' : ''}`}
            aria-current={part === id ? 'page' : undefined}
            onClick={() => onPart(id)}
          >
            {name}
          </button>
        ))}
      </nav>
      {part === 'classes' && (
        <ClassPages
          onSpells={(id) => {
            setCaster(id);
            onPart('magias');
          }}
        />
      )}
      {part === 'racas' && <Races />}
      {part === 'magias' && (
        <div className="grid gap-6">
          <Casters id={caster} onPick={setCaster} />
          <Section title={caster ? `Magias de ${library.className(caster)}` : 'Todas as magias'}>
            <SpellList spells={library.spells} classId={caster} setClass={setCaster}>
              {(spell) => (
                <SpellRow
                  key={spell.id}
                  spell={spell}
                  text={[
                    circle(spell.level),
                    spell.school,
                    spell.classes.map(library.className).join(', '),
                  ].join('. ')}
                  onClick={() =>
                    open(
                      <Window title={spell.name} width={600}>
                        <SpellText spell={spell} />
                      </Window>,
                    )
                  }
                />
              )}
            </SpellList>
          </Section>
        </div>
      )}
      {part === 'criaturas' && (
        <div className="pan">
          <CreatureList creatures={library.creatures} />
        </div>
      )}
      {part === 'equipamento' && (
        <Searchable
          items={library.gear}
          texts={({ name, english, text, group }) => [name, english, text, group]}
        >
          {(gear) => (
            <Entry key={gear.id} title={gear.name} tag={priceText(gear.price)}>
              {sentences(
                [gear.group, gearText(gear), gear.weight > 0 && weightText(gear.weight)]
                  .filter(Boolean)
                  .join(', '),
                gear.text,
              )}
            </Entry>
          )}
        </Searchable>
      )}
      {part === 'magicos' && (
        <div className="pan">
          <MagicList />
        </div>
      )}
      {part === 'talentos' && (
        <Searchable
          items={library.feats}
          texts={({ name, text }) => [name, text]}
          label="Buscar talento"
        >
          {({ name, text, requires, own }) => (
            <Entry key={name} title={name} tag={own ? 'seu' : undefined}>
              {requires && <span className="ac">Requer {requires}. </span>}
              {text}
            </Entry>
          )}
        </Searchable>
      )}
      {part === 'antecedentes' && (
        <div className="pan">
          {library.backgrounds.map(({ name, skills, gives, text, own }) => (
            <Entry key={name} title={name} tag={own ? 'seu' : undefined}>
              {sentences(skills.map(skillName).join(' e '), gives, text)}
            </Entry>
          ))}
        </div>
      )}
      {part === 'opcoes' && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {OPTION_TITLES.map(([id, title]) => (
            <Section key={id} title={title}>
              {library.options[id].map(({ name, text, level, requires }) => (
                <Entry
                  key={name}
                  title={name}
                  tag={[level && `${level}º nível`, requires].filter(Boolean).join(', ')}
                >
                  {text}
                </Entry>
              ))}
            </Section>
          ))}
        </div>
      )}
      {part === 'condicoes' && (
        <div className="pan">
          {CONDITIONS.map(({ id, name, text }) => (
            <Entry key={id} title={name}>
              {text}
            </Entry>
          ))}
          <Entry title="Exaustão">
            {EXHAUSTION.slice(1)
              .map((text, index) => `${index + 1}: ${text}`)
              .join(' ')}{' '}
            Os níveis se somam.
          </Entry>
        </div>
      )}
      {part === 'regras' && (
        <div className="grid gap-6">
          <div className="pan">
            {REMINDERS.map(([title, text]) => (
              <Entry key={title} title={title}>
                {text}
              </Entry>
            ))}
          </div>
          <Section title="Perícias">
            {ABILITIES.flatMap((ability) =>
              SKILLS.filter((one) => one.ability === ability).map(({ id, name, text }) => (
                <Entry key={id} title={name} tag={ABILITY_SHORT[ability]}>
                  {text}
                </Entry>
              )),
            )}
          </Section>
        </div>
      )}
      {part === 'criar' && <Creations />}
      <p className="dim mt-8 max-w-[75ch] text-[.88rem]">
        Esta ficha inclui material do System Reference Document 5.1 (“SRD 5.1”), da Wizards of the
        Coast LLC, disponível em dnd.wizards.com/resources/systems-reference-document, sob a licença
        Creative Commons Atribuição 4.0, traduzido e resumido. Ícones: game-icons.net, CC BY 3.0.
        Ficha de fãs, sem ligação com a Wizards.
      </p>
    </div>
  );
}
