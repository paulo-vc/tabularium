import { useState, type ReactNode } from 'react';
import { ABILITY_NAMES, circle, matches, signed, type Ability, type Spell } from './book';
import { useSlots } from './Attacks';
import type { Character } from './character';
import { ClassIcon } from './ClassIcon';
import { useDnd, useRolls } from './context';
import { Editor } from './Creations';
import { SavedContext } from './editor-parts';
import { SPELL_KINDS, SpellBadge, type SpellKind } from './icons';
import { IconButton, MoreList, Pips, SearchBox, Section, Select, Window } from './parts';
import type { Sheet } from './rules';

const COMPONENTS: Record<string, string> = { V: 'voz', S: 'gestos', M: 'material' };

/** O texto da magia, como no livro. */
export function SpellText({ spell }: { spell: Spell }) {
  const { library } = useDnd();
  const components = spell.components
    .split(',')
    .filter(Boolean)
    .map((one) => COMPONENTS[one] ?? one)
    .join(', ');
  const material = spell.components.includes('M')
    ? ` (${spell.material || 'comum, o foco substitui'})`
    : '';
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        <span className="tag">{circle(spell.level)}</span>
        <span className="tag">{spell.school}</span>
        {spell.concentration && <span className="tag hot">Concentração</span>}
        {spell.ritual && <span className="tag hot">Ritual</span>}
        <span className="tag">{SPELL_KINDS[spell.kind]?.name}</span>
      </div>
      <dl className="duas text-[.97rem]">
        {(
          [
            ['Tempo', spell.time],
            ['Alcance', spell.range],
            ['Duração', spell.duration],
            ['Componentes', components + material],
            ['Classes', spell.classes.map(library.className).join(', ')],
            ['Em inglês', spell.english],
          ] as const
        ).map(
          ([label, text]) =>
            text && (
              <div key={label} className="contents">
                <dt className="dim">{label}</dt>
                <dd>{text}</dd>
              </div>
            ),
        )}
      </dl>
      <p className="mt-3 leading-relaxed whitespace-pre-line">{spell.text}</p>
      {spell.higher && (
        <p className="mt-2">
          <b>{spell.level ? 'Em círculo maior:' : 'Com o nível:'}</b> {spell.higher}
        </p>
      )}
    </div>
  );
}

/** O dado que vale no círculo ou no nível: o maior que já chegou. */
const diceAt = (table: Record<string, string> | undefined, level: number) => {
  if (!table) return '';
  const steps = Object.keys(table)
    .map(Number)
    .sort((a, b) => a - b);
  return table[steps.findLast((step) => step <= level) ?? steps[0] ?? ''] ?? '';
};
const withModifier = (dice: string, modifier: number) =>
  dice.replace(/\s/g, '').replace('+MOD', modifier ? signed(modifier).replace('−', '-') : '');

/** O que a magia faz quando quem joga a conjura: CD, ataque, dano e cura. */
export function spellNumbers(
  spell: Spell,
  classId: string,
  slot: number,
  character: Character,
  sheet: Sheet,
) {
  const casting = sheet.casting.find((one) => one.class === classId) ?? sheet.casting[0];
  const granted = sheet.granted.find((one) => one.id === spell.id && one.class === classId);
  const ability: Ability = granted?.ability ?? casting?.ability ?? 'int';
  const own = 8 + sheet.proficiency + sheet.mods[ability];
  const dc = granted && !granted.class ? own : (casting?.dc ?? own);
  const modifier = sheet.mods[ability];
  const blast = spell.id === 'eldritch-blast';
  const agonizing =
    blast && Object.values(character.choices).flat().includes('Explosão Agonizante')
      ? sheet.mods.car
      : 0;
  const damage = withModifier(
    spell.byLevel ? diceAt(spell.byLevel, sheet.level) : diceAt(spell.bySlot, slot),
    modifier,
  );
  // O domínio da Vida cura 2 + o círculo a mais.
  const life =
    classId === 'clerigo' &&
    character.subclasses.clerigo === 'clerigo/vida' &&
    spell.level > 0 &&
    !['false-life', 'aid'].includes(spell.id)
      ? `+${2 + slot}`
      : '';
  const heal = withModifier(diceAt(spell.heal, slot), modifier);
  return {
    dc,
    attack: dc - 8,
    damage: damage && agonizing ? `${damage}${signed(agonizing).replace('−', '-')}` : damage,
    heal: heal && `${heal}${life}`,
    rays: blast ? (sheet.level >= 17 ? 4 : sheet.level >= 11 ? 3 : sheet.level >= 5 ? 2 : 1) : 1,
  };
}

/** Magias que ligam algo na ficha enquanto duram. */
const SWITCHED: Record<string, string> = {
  'mage-armor': 'arcana',
  shield: 'escudo',
  'shield-of-faith': 'fe',
  haste: 'velocidade',
};
interface Way {
  id: string;
  circle: number;
  name: string;
  ok: boolean;
  /** O que ela gasta. */
  use?: (now: Character) => void;
}
const spendUse = (id: string) => (now: Character) => {
  now.used[id] = (now.used[id] ?? 0) + 1;
};

export function CastDialog({
  spell,
  classId,
  free,
}: {
  spell: Spell;
  classId: string;
  /** O uso que ela gasta no lugar de um espaço. */
  free?: string | undefined;
}) {
  const { character, sheet, update, say, close, spend } = useDnd();
  const { check, roll, on } = useRolls();
  const slots = useSlots();
  const { level } = spell;
  const mystic = `arc${level}`;
  const ways: Way[] =
    level === 0
      ? []
      : [
          ...(free
            ? [
                {
                  id: 'livre',
                  circle: spell.id === 'hellish-rebuke' ? 2 : level,
                  name: 'Pela raça, sem espaço',
                  ok: !character.used[free],
                  use: spendUse(free),
                },
              ]
            : []),
          ...(classId === 'bruxo' && level >= 6
            ? [
                {
                  id: mystic,
                  circle: level,
                  name: 'Arcano Místico',
                  ok: !character.used[mystic] && sheet.resources.some(({ id }) => id === mystic),
                  use: spendUse(mystic),
                },
              ]
            : []),
          ...slots
            .filter((slot) => slot.circle >= level)
            .sort((a, b) => Number(b.pact) - Number(a.pact))
            .map(({ circle: at, pact, left }) => ({
              id: `${pact ? 'pacto' : 'espaco'}${at}`,
              circle: at,
              name: pact ? `Pacto, ${at}º círculo (${left})` : `${at}º círculo (${left})`,
              ok: left > 0,
              use: (now: Character) => {
                if (pact) now.pact += 1;
                else now.slots[at - 1] = (now.slots[at - 1] ?? 0) + 1;
              },
            })),
          ...(spell.ritual
            ? [{ id: 'ritual', circle: level, name: 'Ritual, mais 10 minutos', ok: true }]
            : []),
        ];
  const [wayId, setWayId] = useState(
    () => (ways.find(({ id, ok }) => ok && id !== 'ritual') ?? ways.find(({ ok }) => ok))?.id ?? '',
  );
  const way = ways.find(({ id }) => id === wayId);
  const { dc, attack, damage, heal, rays } = spellNumbers(
    spell,
    classId,
    way?.circle ?? level,
    character,
    sheet,
  );
  const temporary = spell.id === 'false-life';
  const cast = () => {
    const before = character.concentration;
    const ended = spell.concentration && before && before !== spell.name ? before : '';
    update('Conjurar', (now) => {
      way?.use?.(now);
      if (spell.concentration) now.concentration = spell.name;
      const active = SWITCHED[spell.id];
      if (active && !now.active.includes(active)) now.active.push(active);
    });
    if (/bônus/.test(spell.time)) spend('bonus');
    else if (/reação/.test(spell.time)) spend('reacao');
    else if (/ação/.test(spell.time)) spend('acao');
    say(`${spell.name} conjurada${ended && `. ${ended} acabou`}`);
    if (!spell.attack && !damage && !heal) close();
  };
  return (
    <Window title={spell.name} width={600}>
      <SpellText spell={spell} />
      <div className="row mt-4 pt-3">
        {ways.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Espaço a gastar">
            {ways.map(({ id, name, ok }) => (
              <button
                key={id}
                type="button"
                className={`b s ${wayId === id ? 'sel' : ''}`}
                aria-pressed={wayId === id}
                disabled={!ok}
                onClick={() => setWayId(id)}
              >
                {name}
              </button>
            ))}
          </div>
        )}
        {level > 0 && !ways.some(({ ok }) => ok) && (
          <p className="ac mb-3">Sem espaço livre para ela agora.</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="b p" disabled={level > 0 && !way?.ok} onClick={cast}>
            Conjurar
          </button>
          {on && spell.attack && (
            <button
              type="button"
              className="b"
              onClick={() =>
                check(spell.name, attack, {
                  disadvantage: sheet.disadvantage.attacks,
                  damages: damage
                    ? [
                        {
                          expression: damage,
                          ...(spell.damageType && { type: spell.damageType }),
                        },
                      ]
                    : [],
                })
              }
            >
              Ataque {signed(attack)}
            </button>
          )}
          {on && damage && (
            <button
              type="button"
              className="b"
              onClick={() => roll(spell.name, damage, { type: spell.damageType })}
            >
              Dano {damage}
            </button>
          )}
          {on && heal && (
            <button
              type="button"
              className="b"
              onClick={() => roll(`${spell.name}: ${temporary ? 'temporários' : 'cura'}`, heal)}
            >
              {temporary ? 'Temporários' : 'Cura'} {heal}
            </button>
          )}
          {spell.save && (
            <span>
              Resistência de {ABILITY_NAMES[spell.save]}, <b>CD {dc}</b>
            </span>
          )}
        </div>
        {rays > 1 && <p className="dim mt-2">São {rays} raios, cada um com seu ataque e dano.</p>}
      </div>
    </Window>
  );
}

const line = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(', ');

/** Magias com busca e filtros. Sem `setClass`, a lista já é de uma classe. */
export function SpellList({
  spells,
  classId = '',
  setClass,
  children,
}: {
  spells: readonly Spell[];
  classId?: string;
  setClass?: ((id: string) => void) | undefined;
  children: (spell: Spell) => ReactNode;
}) {
  const { library } = useDnd();
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const [school, setSchool] = useState('');
  const [kind, setKind] = useState('');
  const found = spells.filter(
    (spell) =>
      (!classId || spell.classes.includes(classId)) &&
      (!level || String(spell.level) === level) &&
      (!school || spell.school === school) &&
      (!kind || spell.kind === kind) &&
      matches(search, spell.name, spell.english, spell.text),
  );
  const levels = [...new Set(spells.map((spell) => spell.level))].sort((a, b) => a - b);
  const schools = [...new Set(spells.map((spell) => spell.school))].sort();
  const kinds = (Object.keys(SPELL_KINDS) as SpellKind[]).filter((id) =>
    spells.some((spell) => spell.kind === id),
  );
  return (
    <>
      <div className="mb-2 flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} />
        <div
          className={`grid flex-[2_1_320px] gap-2 ${setClass ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}
        >
          {setClass && (
            <Select
              label="Classe"
              value={classId}
              onChange={setClass}
              options={[
                ['', 'Toda classe'],
                ...library.classes
                  .filter(({ casting }) => casting)
                  .map(({ id, name }) => [id, name] as const),
              ]}
            />
          )}
          <Select
            label="Círculo"
            value={level}
            onChange={setLevel}
            options={[
              ['', 'Todo círculo'],
              ...levels.map((one) => [String(one), circle(one)] as const),
            ]}
          />
          <Select
            label="Escola"
            value={school}
            onChange={setSchool}
            options={[['', 'Toda escola'], ...schools.map((one) => [one, one] as const)]}
          />
          <Select
            label="Tipo"
            value={kind}
            onChange={setKind}
            options={[['', 'Todo tipo'], ...kinds.map((id) => [id, SPELL_KINDS[id].name] as const)]}
          />
        </div>
      </div>
      <p className="dim text-[.92rem]">
        {found.length} {found.length === 1 ? 'magia' : 'magias'}
      </p>
      <MoreList key={[search, level, school, kind, classId].join('|')} items={found}>
        {children}
      </MoreList>
    </>
  );
}

/** Uma magia na lista: o selo, o nome e uma linha do que ela é. */
export const SpellRow = ({
  spell,
  text,
  before,
  after,
  expanded,
  onClick,
  children,
}: {
  spell: Spell;
  text: string;
  before?: ReactNode;
  after?: ReactNode;
  expanded?: boolean;
  onClick: () => void;
  children?: ReactNode;
}) => (
  <div className="row py-1.5">
    <div className="flex items-center gap-2.5">
      {before}
      <SpellBadge kind={spell.kind} size={20} />
      <button
        type="button"
        className="lk min-w-0 flex-1"
        aria-expanded={expanded}
        onClick={onClick}
      >
        {spell.name}
        <span className="dim block text-[.9rem] leading-tight font-medium">{text}</span>
      </button>
      {after}
    </div>
    {children}
  </div>
);

/** As que preparam da lista inteira da classe, sem aprender uma a uma. */
const WHOLE_LIST = ['clerigo', 'druida', 'paladino'];
/** `minha`: a lista da classe de quem joga. */
type Shelf = 'minha' | 'todas' | (string & {});
function AddSpells() {
  const { character, sheet, library, update, close, openOver } = useDnd();
  const [classId, setClassId] = useState(sheet.casting[0]?.class ?? '');
  const casting = sheet.casting.find((one) => one.class === classId);
  const [shelf, setShelf] = useState<Shelf>(casting ? 'minha' : 'todas');
  /** Só os círculos que o personagem já conjura. */
  const [within, setWithin] = useState(true);
  const [openId, setOpenId] = useState('');
  const mine = shelf === 'minha' && casting !== undefined;
  const allowed = library.spells.filter((spell) => {
    const inReach =
      !casting ||
      !within ||
      spell.level <= casting.top ||
      // Os Arcanos Místicos: do 6º círculo em diante, a cada dois níveis.
      (classId === 'bruxo' && spell.level >= 6 && casting.level >= spell.level * 2 - 1);
    if (!inReach) return false;
    if (!mine) return shelf === 'todas' || spell.classes.includes(shelf);
    return (
      casting.anyList ||
      spell.classes.includes(casting.list) ||
      spell.classes.includes(classId) ||
      (classId === 'bruxo' && sheet.extraList.includes(spell.id))
    );
  });
  const shelves: [id: Shelf, name: string, icon?: string][] = [
    ...(casting
      ? [
          ['minha', `${casting.name} (sua classe)`, library.classIcon(classId)] as [
            Shelf,
            string,
            string,
          ],
        ]
      : []),
    ...library.classes
      .filter((one) => one.casting && one.id !== classId)
      .map(({ id, name }): [Shelf, string, string] => [id, name, library.classIcon(id)]),
    ['todas', 'Todas'],
  ];
  const known = character.spells
    .filter((one) => one.class === classId)
    .map((one) => library.spellById.get(one.id)?.level ?? 1);
  const cantrips = known.filter((level) => level === 0).length;
  const others = known.filter((level) => level > 0 && !(classId === 'bruxo' && level > 5)).length;
  const summary =
    casting &&
    `Truques ${cantrips} de ${casting.cantrips}. ${
      casting.mode === 'conhece'
        ? `Magias ${others} de ${casting.max}.`
        : classId === 'mago'
          ? `No grimório ${others}, das ${6 + 2 * (casting.level - 1)} que o nível dá.`
          : `Na sua lista ${others}. Depois marque ${casting.max} como preparadas.`
    }`;
  const has = (id: string) =>
    character.spells.some((one) => one.id === id && one.class === classId);
  return (
    <Window
      title="Adicionar magias"
      width={820}
      full
      footer={
        <>
          <span className="mr-auto self-center font-bold">{summary}</span>
          <button type="button" className="b p" onClick={close}>
            Pronto
          </button>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {sheet.casting.length > 1 &&
          sheet.casting.map((one) => (
            <button
              key={one.class}
              type="button"
              className={`b s ${classId === one.class ? 'sel' : ''}`}
              aria-pressed={classId === one.class}
              onClick={() => {
                setClassId(one.class);
                setShelf('minha');
              }}
            >
              {one.name}
            </button>
          ))}
        {casting && WHOLE_LIST.includes(classId) && mine && (
          <button
            type="button"
            className="b s"
            onClick={() =>
              update('Lista da classe', (now) => {
                now.spells.push(
                  ...allowed
                    .filter(({ id, level }) => level > 0 && !has(id))
                    .map(({ id }) => ({ id, class: classId })),
                );
              })
            }
          >
            Trazer a lista toda da classe
          </button>
        )}
      </div>
      <span className="lab">Magias de cada classe</span>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Magias de cada classe">
        {shelves.map(([id, name, icon]) => (
          <button
            key={id}
            type="button"
            className={`b s ${shelf === id ? 'sel' : ''}`}
            aria-pressed={shelf === id}
            onClick={() => setShelf(id)}
          >
            {icon && <ClassIcon id={icon} size={18} />}
            {name}
          </button>
        ))}
      </div>
      {casting && (
        <label className="mb-3 flex items-center gap-2">
          <input
            type="checkbox"
            checked={within}
            onChange={(event) => setWithin(event.target.checked)}
          />
          Só os círculos que eu já alcanço
        </label>
      )}
      {casting && !mine && (
        <p className="dim mb-3">
          {shelf === 'todas' ? 'Aqui há magias' : 'Estas são magias'} de fora da sua classe. Pegue
          uma dessas se um item, um talento ou o Mestre deixar.
        </p>
      )}
      <SpellList key={shelf} spells={allowed}>
        {(spell) => {
          const on = has(spell.id);
          const comes = sheet.granted.some((one) => one.id === spell.id && one.class === classId);
          const open = openId === spell.id;
          return (
            <SpellRow
              key={spell.id}
              spell={spell}
              text={line(
                circle(spell.level),
                spell.school,
                spell.time,
                spell.concentration && 'concentração',
                spell.ritual && 'ritual',
                !mine && spell.classes.map(library.className).join(', '),
              )}
              expanded={open}
              onClick={() => setOpenId(open ? '' : spell.id)}
              after={
                comes ? (
                  <span className="tag">já vem</span>
                ) : (
                  <button
                    type="button"
                    className={`b s ${on ? 'sel' : ''}`}
                    aria-pressed={on}
                    aria-label={on ? `Tirar ${spell.name}` : `Pegar ${spell.name}`}
                    onClick={() =>
                      update('Magias', (now) => {
                        if (on) {
                          now.spells = now.spells.filter(
                            (one) => one.id !== spell.id || one.class !== classId,
                          );
                        } else now.spells.push({ id: spell.id, class: classId });
                      })
                    }
                  >
                    {on ? 'Na lista' : 'Pegar'}
                  </button>
                )
              }
            >
              {open && (
                <div className="aberto">
                  <SpellText spell={spell} />
                </div>
              )}
            </SpellRow>
          );
        }}
      </SpellList>
      <p className="dim mt-4 text-[.95rem]">
        Não achou? Estas são as magias do livro aberto (SRD).{' '}
        <button
          type="button"
          className="lk ac"
          onClick={() =>
            openOver(
              <SavedContext
                value={(id) =>
                  update('Magias', (now) => {
                    now.spells.push({ id, class: classId });
                  })
                }
              >
                <Editor kind="spells" classId={casting?.list} />
              </SavedContext>,
            )
          }
        >
          Criar uma magia sua
        </button>
      </p>
    </Window>
  );
}

interface Listed {
  spell: Spell;
  classId: string;
  /** De onde ela vem, quando não foi escolhida. */
  from?: string;
  free?: string | undefined;
  prepared: boolean;
  chosen: boolean;
}
export function SpellsTab() {
  const { character, sheet, library, update, open, say } = useDnd();
  const [search, setSearch] = useState('');
  const { casting, granted, slots, pact } = sheet;
  const add = () => open(<AddSpells />);
  if (casting.length === 0 && granted.length === 0 && character.spells.length === 0) {
    return (
      <Section title="Magias">
        <p>
          {sheet.level
            ? 'Sua classe não conjura magias neste nível.'
            : 'Escolha uma classe primeiro.'}
        </p>
        <p className="dim mt-1">Se ganhar uma magia por item ou talento, adicione aqui.</p>
        <button type="button" className="b mt-3" onClick={add}>
          Adicionar magia
        </button>
      </Section>
    );
  }
  const list: Listed[] = [
    ...granted.flatMap(({ id, class: classId, from, free }) => {
      const spell = library.spellById.get(id);
      return spell ? [{ spell, classId, from, free, prepared: true, chosen: false }] : [];
    }),
    ...character.spells.flatMap(({ id, class: classId, prepared = false }) => {
      const spell = library.spellById.get(id);
      const comes = granted.some((one) => one.id === id && one.class === classId);
      return spell && !comes ? [{ spell, classId, prepared, chosen: true }] : [];
    }),
  ];
  const found = list.filter(({ spell }) => matches(search, spell.name, spell.english, spell.text));
  const levels = [...new Set(found.map(({ spell }) => spell.level))].sort((a, b) => a - b);
  return (
    <div className="grid gap-6">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Section title="Conjuração">
          {casting.map((one) => {
            const own = character.spells
              .filter((spell) => spell.class === one.class)
              .map((spell) => ({
                level: library.spellById.get(spell.id)?.level ?? 1,
                prepared: spell.prepared,
              }));
            const cantrips = own.filter(({ level }) => level === 0).length;
            const ready = own.filter(
              ({ level, prepared }) =>
                level > 0 &&
                (one.mode === 'conhece' ? !(one.class === 'bruxo' && level > 5) : prepared),
            ).length;
            return (
              <div key={one.class} className="row flex flex-wrap items-center gap-x-5 gap-y-2 py-2">
                <div className="min-w-[130px] flex-1">
                  <b>{one.name}</b>
                  <div className="dim">
                    {ABILITY_NAMES[one.ability]}, até o {one.top}º círculo
                  </div>
                </div>
                <div className="text-center">
                  <b className="fc text-[1.5rem] leading-none">{one.dc}</b>
                  <div className="dim text-[.88rem]">CD</div>
                </div>
                <div className="text-center">
                  <b className="fc text-[1.5rem] leading-none">{signed(one.attack)}</b>
                  <div className="dim text-[.88rem]">ataque</div>
                </div>
                <div className="basis-full text-[.97rem]">
                  {one.cantrips > 0 && (
                    <>
                      Truques:{' '}
                      <b className={cantrips > one.cantrips ? 'ac' : ''}>
                        {cantrips} de {one.cantrips}
                      </b>
                      .{' '}
                    </>
                  )}
                  {one.mode === 'conhece' ? 'Conhecidas' : 'Preparadas'}:{' '}
                  <b className={ready > one.max ? 'ac' : ''}>
                    {ready} de {one.max}
                  </b>
                  .
                  {one.class === 'mago' && (
                    <>
                      {' '}
                      No grimório: <b>{own.length - cantrips}</b>.
                    </>
                  )}
                </div>
              </div>
            );
          })}
          {casting.length === 0 && <p className="dim">Magias de raça, item ou talento.</p>}
          <button type="button" className="b p mt-3" onClick={add}>
            Adicionar magias
          </button>
        </Section>
        {(slots.some(Boolean) || pact.count > 0) && (
          <Section title="Espaços de magia">
            <div className="flex flex-wrap gap-2">
              {pact.count > 0 && (
                <div className="slot !border-(--ac)">
                  <b className="fc">{pact.circle}</b>
                  <Pips
                    label="Espaço do pacto"
                    max={pact.count}
                    used={Math.min(pact.count, character.pact)}
                    onChange={(used) =>
                      update('Espaço', (now) => {
                        now.pact = used;
                      })
                    }
                  />
                  <small className="dim">pacto</small>
                </div>
              )}
              {slots.map(
                (max, index) =>
                  max > 0 && (
                    <div key={index} className="slot">
                      <b className="fc">{index + 1}</b>
                      <Pips
                        label={`Espaço de ${index + 1}º círculo`}
                        max={max}
                        used={Math.min(max, character.slots[index] ?? 0)}
                        onChange={(used) =>
                          update('Espaço', (now) => {
                            now.slots[index] = used;
                          })
                        }
                      />
                    </div>
                  ),
              )}
            </div>
            <p className="dim mt-3 text-[.92rem]">
              Toque num espaço para gastar ou recuperar. Conjurar pela lista já gasta sozinho.
            </p>
          </Section>
        )}
      </div>
      {list.length > 6 && (
        <SearchBox value={search} onChange={setSearch} label="Buscar nas suas magias" />
      )}
      {list.length === 0 && <p className="dim">Nenhuma magia ainda.</p>}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {levels.map((level) => (
          <Section key={level} title={level ? circle(level) : 'Truques'}>
            {found
              .filter(({ spell }) => spell.level === level)
              .map((one) => {
                const { spell, classId, chosen, prepared } = one;
                const prepares =
                  chosen &&
                  level > 0 &&
                  casting.find((other) => other.class === classId)?.mode === 'prepara';
                const isIt = (other: { id: string; class: string }) =>
                  other.id === spell.id && other.class === classId;
                return (
                  <SpellRow
                    key={`${spell.id}${classId}${one.from ?? ''}`}
                    spell={spell}
                    text={line(
                      spell.time,
                      spell.range,
                      one.from ?? (casting.length > 1 && library.className(classId)),
                      spell.concentration && 'concentração',
                      spell.ritual && 'ritual',
                    )}
                    onClick={() =>
                      open(<CastDialog spell={spell} classId={classId} free={one.free} />)
                    }
                    before={
                      prepares && (
                        <button
                          type="button"
                          className={`pip ${prepared ? '' : 'u'}`}
                          aria-pressed={prepared}
                          title={prepared ? 'Preparada' : 'Preparar'}
                          aria-label={
                            prepared
                              ? `Tirar ${spell.name} das preparadas`
                              : `Preparar ${spell.name}`
                          }
                          onClick={() =>
                            update('Preparar', (now) => {
                              const found = now.spells.find(isIt);
                              if (found) found.prepared = !found.prepared;
                            })
                          }
                        />
                      )
                    }
                    after={
                      chosen && (
                        <IconButton
                          icon="lixo"
                          label={`Tirar ${spell.name}`}
                          onClick={() => {
                            update('Tirar magia', (now) => {
                              now.spells = now.spells.filter((other) => !isIt(other));
                            });
                            say(`${spell.name} saiu. O botão desfazer traz de volta.`);
                          }}
                        />
                      )
                    }
                  />
                );
              })}
          </Section>
        ))}
      </div>
    </div>
  );
}
