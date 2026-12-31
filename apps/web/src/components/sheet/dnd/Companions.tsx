import { useState, type ReactNode } from 'react';
import {
  challenge,
  CHAIN_FAMILIARS,
  FAMILIARS,
  matches,
  modifier,
  signed,
  type CreatureEntry,
} from './book';
import type { Companion } from './character';
import { useDnd, useRolls } from './context';
import { LifeBar } from './Life';
import {
  IconButton,
  Labeled,
  MoreList,
  NumberInput,
  SearchBox,
  Section,
  Select,
  TextInput,
  Window,
} from './parts';
import { damage, UNLIMITED } from './rules';

const LETTERS = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A ficha curta da criatura. Com `rolls`, os testes e ataques dela rolam. */
export function CreatureCard({
  creature,
  rolls = false,
}: {
  creature: CreatureEntry;
  rolls?: boolean;
}) {
  const { check, roll, on } = useRolls();
  const live = rolls && on;
  const { name } = creature;
  return (
    <div>
      <p>
        {creature.type} {creature.size.toLowerCase()}. CA <b>{creature.ca}</b>, <b>{creature.hp}</b>{' '}
        PV, {creature.speed}, ND {challenge(creature.cr)}.{' '}
        {[creature.senses && capital(creature.senses), `Percepção passiva ${creature.perception}`]
          .filter(Boolean)
          .join(', ')}
        .
      </p>
      {(
        [
          ['Resistências', creature.saves],
          ['Perícias', creature.skills],
          ['Vulnerável a', creature.vulnerable],
          ['Resistente a', creature.resistant],
          ['Imune a', creature.immune],
          ['Imune a condições', creature.conditionImmune],
          ['Idiomas', creature.languages],
        ] as const
      ).map(
        ([label, text]) =>
          text && (
            <p key={label} className="text-[.94rem]">
              <b>{label}</b> <span className="dim">{text}</span>
            </p>
          ),
      )}
      <div className="my-2 grid grid-cols-6 gap-1 text-center">
        {creature.abilities.map((score, index) => {
          const letters = LETTERS[index] ?? '';
          const inside = (
            <>
              <small className="dim">{letters}</small>
              <span>{score}</span>
              <span className="ac">{signed(modifier(score))}</span>
            </>
          );
          return live ? (
            <button
              key={letters}
              type="button"
              className="b s flex-col !gap-0"
              aria-label={`${name}: ${letters} ${signed(modifier(score))}, rolar`}
              onClick={() => check(`${name}: ${letters}`, modifier(score))}
            >
              {inside}
            </button>
          ) : (
            <span key={letters} className="b s pointer-events-none flex-col !gap-0">
              {inside}
            </span>
          );
        })}
      </div>
      {creature.attacks.map((attack) => (
        <div key={attack.name} className="row flex items-center gap-2 py-1.5">
          <div className="min-w-0 flex-1">
            <b>{attack.name}</b>{' '}
            <span className="dim text-[.93rem]">
              {[attack.type, attack.reach].filter(Boolean).join(', ')}
              {attack.text && `. ${capital(attack.text)}.`}
            </span>
          </div>
          {live ? (
            <>
              <button
                type="button"
                className="b s"
                aria-label={`${name}: atacar com ${attack.name}`}
                onClick={() =>
                  check(`${name}: ${attack.name}`, attack.bonus, {
                    damages: attack.damage
                      ? [{ expression: attack.damage, ...(attack.type && { type: attack.type }) }]
                      : [],
                  })
                }
              >
                {signed(attack.bonus)}
              </button>
              {attack.damage && (
                <button
                  type="button"
                  className="b s"
                  aria-label={`${name}: dano de ${attack.name}`}
                  onClick={() =>
                    roll(`${name}: ${attack.name}`, attack.damage ?? '', { type: attack.type })
                  }
                >
                  {attack.damage}
                </button>
              )}
            </>
          ) : (
            <span className="whitespace-nowrap">
              {signed(attack.bonus)}
              {attack.damage && `, ${attack.damage}`}
            </span>
          )}
        </div>
      ))}
      {creature.traits.map((trait) => (
        <p key={trait} className="dim mt-1 text-[.94rem]">
          {trait}
        </p>
      ))}
    </div>
  );
}

export function Companions() {
  const { character, sheet, library, update, open, say } = useDnd();
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const change = (one: Companion, by: number) => {
    if (!by) return;
    const hp = Math.max(0, Math.min(one.max, one.hp + by));
    const ended = one.form && hp === 0 && by < 0;
    update('Criatura', (now) => {
      if (!ended) {
        const found = now.companions.find(({ id }) => id === one.id);
        if (found) found.hp = hp;
        return now;
      }
      now.companions = now.companions.filter(({ id }) => id !== one.id);
      // O dano que sobra da forma passa para o druida.
      const over = -by - one.hp;
      return over > 0 ? damage(now, sheet.hpMax, over) : now;
    });
    if (ended) say('A forma acabou e você voltou');
    setAmounts({ ...amounts, [one.id]: 0 });
  };
  return (
    <Section
      title="Formas e companheiros"
      end={
        <IconButton icon="mais" label="Trazer criatura" onClick={() => open(<BringCreature />)} />
      }
    >
      {character.companions.length === 0 && (
        <p className="dim">
          Familiar, montaria, cão de guarda
          {(sheet.classes.druida ?? 0) >= 2 && ' ou sua Forma Selvagem'}: toque no mais para trazer.
        </p>
      )}
      {character.companions.map((one) => {
        const creature = library.creatures.find(({ id }) => id === one.ref);
        const amount = amounts[one.id] ?? 0;
        return (
          <div key={one.id} className="row py-3">
            <div className="flex items-center gap-2">
              <b className="flex-1 text-[1.08rem]">
                {one.name}
                {creature && creature.name !== one.name && (
                  <span className="dim font-medium"> ({creature.name.toLowerCase()})</span>
                )}
                {one.form && <span className="tag hot ml-2">sua forma</span>}
              </b>
              <span>
                CA <b>{one.ca}</b>
              </span>
              <IconButton
                icon="lapis"
                label={`Editar ${one.name}`}
                onClick={() => open(<EditCompanion id={one.id} />)}
              />
              <IconButton
                icon={one.form ? 'volta' : 'lixo'}
                label={one.form ? 'Voltar ao normal' : `Tirar ${one.name}`}
                onClick={() =>
                  update('Criatura', (now) => {
                    now.companions = now.companions.filter(({ id }) => id !== one.id);
                  })
                }
              />
            </div>
            <LifeBar className="my-2" value={one.hp} max={one.max} />
            <div className="mb-2 flex gap-2">
              <button type="button" className="b s flex-1" onClick={() => change(one, -amount)}>
                Dano
              </button>
              <NumberInput
                value={amount}
                aria-label={`Dano ou cura em ${one.name}`}
                style={{ width: 70, textAlign: 'center' }}
                onChange={(value) => setAmounts({ ...amounts, [one.id]: value })}
              />
              <button type="button" className="b s flex-1" onClick={() => change(one, amount)}>
                Cura
              </button>
            </div>
            {creature && <CreatureCard creature={creature} rolls />}
            {one.note && <p className="mt-1 whitespace-pre-line">{one.note}</p>}
          </div>
        );
      })}
    </Section>
  );
}

function EditCompanion({ id }: { id: string }) {
  const { character, update, close } = useDnd();
  const one = character.companions.find((found) => found.id === id);
  if (!one) return null;
  const set = (changes: Partial<Companion>) =>
    update(`criatura ${id}`, (now) => {
      const found = now.companions.find((other) => other.id === id);
      if (found) Object.assign(found, changes);
    });
  return (
    <Window
      title={one.name || 'Criatura'}
      width={460}
      footer={
        <button type="button" className="b p" onClick={close}>
          Pronto
        </button>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <Labeled label="Nome" className="col-span-3">
          <TextInput value={one.name} onChange={(name) => set({ name })} />
        </Labeled>
        <Labeled label="CA">
          <NumberInput value={one.ca} max={40} onChange={(ca) => set({ ca })} />
        </Labeled>
        <Labeled label="PV">
          <NumberInput value={one.hp} max={one.max} onChange={(hp) => set({ hp })} />
        </Labeled>
        <Labeled label="PV máximos">
          <NumberInput
            value={one.max}
            min={1}
            onChange={(max) => set({ max, hp: Math.min(one.hp, max) })}
          />
        </Labeled>
        <Labeled label="Ataques e anotações" className="col-span-3">
          <TextInput area rows={3} value={one.note ?? ''} onChange={(note) => set({ note })} />
        </Labeled>
      </div>
    </Window>
  );
}

const sorted = (list: Iterable<string>) => [...new Set(list)].sort((a, b) => a.localeCompare(b));

/** As criaturas do livro, com busca. `end`: o botão de cada linha. */
export function CreatureList({
  creatures,
  filters = true,
  end,
}: {
  creatures: readonly CreatureEntry[];
  filters?: boolean;
  end?: (creature: CreatureEntry) => ReactNode;
}) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [cr, setCr] = useState('');
  const [openId, setOpenId] = useState('');
  const found = creatures.filter(
    (one) =>
      (!type || one.type === type) &&
      (!cr || String(one.cr) === cr) &&
      matches(search, one.name, one.english),
  );
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} label="Buscar criatura" />
        {filters && (
          <div className="grid flex-[1_1_260px] grid-cols-2 gap-2">
            <Select
              label="Tipo"
              value={type}
              onChange={setType}
              options={[
                ['', 'Todo tipo'],
                ...sorted(creatures.map((one) => one.type)).map((one) => [one, one] as const),
              ]}
            />
            <Select
              label="ND"
              value={cr}
              onChange={setCr}
              options={[
                ['', 'Todo ND'],
                ...[...new Set(creatures.map((one) => one.cr))]
                  .sort((a, b) => a - b)
                  .map((one) => [String(one), `ND ${challenge(one)}`] as const),
              ]}
            />
          </div>
        )}
      </div>
      <div className="mt-2">
        <MoreList key={`${search}|${type}|${cr}`} items={found}>
          {(one) => (
            <div key={one.id} className="row py-1.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="lk flex-1"
                  aria-expanded={openId === one.id}
                  onClick={() => setOpenId(openId === one.id ? '' : one.id)}
                >
                  {one.name}
                  <span className="dim block text-[.92rem] font-medium">
                    {filters && `${one.type}, `}ND {challenge(one.cr)}, CA {one.ca}, {one.hp} PV,{' '}
                    {one.speed}
                  </span>
                </button>
                {end?.(one)}
              </div>
              {openId === one.id && (
                <div className="aberto">
                  <CreatureCard creature={one} />
                </div>
              )}
            </div>
          )}
        </MoreList>
      </div>
    </>
  );
}

type Shelf = 'forma' | 'familiar' | 'invocacao' | 'todas';
const SUMMONS = ['Elemental', 'Fada', 'Morto-vivo', 'Celestial', 'Ínfero', 'Constructo'];
function BringCreature() {
  const { character, sheet, library, update, close, open, say, newId } = useDnd();
  const druid = sheet.classes.druida ?? 0;
  const [shelf, setShelf] = useState<Shelf>(druid >= 2 ? 'forma' : 'familiar');
  const top = druid >= 8 ? 1 : druid >= 4 ? 0.5 : 0.25;
  const chain = Object.values(character.choices).flat().includes('Pacto da Corrente');
  const uses = sheet.resources.find(({ id }) => id === 'forma');
  const left = uses ? uses.max - (character.used.forma ?? 0) : 0;
  const counted = uses !== undefined && uses.max < UNLIMITED;
  const allowed = library.creatures.filter((one) => {
    switch (shelf) {
      case 'forma':
        return (
          one.beast && one.cr <= top && (druid >= 8 || !one.flies) && (druid >= 4 || !one.swims)
        );
      case 'familiar':
        return FAMILIARS.includes(one.id) || (chain && CHAIN_FAMILIARS.includes(one.id));
      case 'invocacao':
        return SUMMONS.includes(one.type);
      case 'todas':
        return true;
    }
  });
  const bring = (one: CreatureEntry) => {
    const form = shelf === 'forma';
    const id = newId();
    update(form ? 'Forma Selvagem' : 'Criatura', (now) => {
      if (form) {
        now.companions = now.companions.filter((other) => !other.form);
        if (counted) now.used.forma = (now.used.forma ?? 0) + 1;
      }
      now.companions.push({
        id,
        ref: one.id,
        name: one.name,
        hp: one.hp,
        max: one.hp,
        ca: one.ca,
        ...(form && { form }),
      });
    });
    say(form ? `Você virou ${one.name.toLowerCase()}` : `${one.name} está com você`);
    close();
  };
  const tab = (id: Shelf, name: string) => (
    <button
      type="button"
      className={`b s ${shelf === id ? 'sel' : ''}`}
      aria-pressed={shelf === id}
      onClick={() => setShelf(id)}
    >
      {name}
    </button>
  );
  return (
    <Window
      title="Trazer criatura"
      width={680}
      full
      footer={
        <button
          type="button"
          className="b"
          onClick={() => {
            const id = newId();
            update('Criatura', (now) => {
              now.companions.push({ id, name: 'Criatura', hp: 10, max: 10, ca: 10 });
            });
            open(<EditCompanion id={id} />);
          }}
        >
          Criar uma do zero
        </button>
      }
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {druid >= 2 && tab('forma', 'Forma Selvagem')}
        {tab('familiar', 'Familiares')}
        {tab('invocacao', 'Invocações')}
        {tab('todas', 'Todas')}
      </div>
      {shelf === 'invocacao' && (
        <p className="dim mb-3">
          Quem as magias de conjurar e animar trazem: elementais, fadas, mortos-vivos, celestiais,
          ínferos e constructos. O ND permitido está no texto da magia.
        </p>
      )}
      {shelf === 'forma' && (
        <p className="dim mb-3">
          Até ND {challenge(top)}
          {druid < 4 ? ', sem nadar nem voar' : druid < 8 ? ', sem voar' : ''}, por{' '}
          {Math.floor(druid / 2)} {druid < 4 ? 'hora' : 'horas'}.{' '}
          {counted && `${left === 1 ? 'Resta 1 uso' : `Restam ${left} usos`}.`} Você só vira o que
          já viu.
        </p>
      )}
      <CreatureList
        key={shelf}
        creatures={allowed}
        filters={shelf === 'todas' || shelf === 'invocacao'}
        end={(one) => (
          <button
            type="button"
            className="b s"
            disabled={shelf === 'forma' && left < 1}
            aria-label={`${shelf === 'forma' ? 'Virar' : 'Trazer'} ${one.name}`}
            onClick={() => bring(one)}
          >
            {shelf === 'forma' ? 'Virar' : 'Trazer'}
          </button>
        )}
      />
    </Window>
  );
}
