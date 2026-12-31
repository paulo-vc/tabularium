import type { Creature } from '@tabula/domain';
import { useState } from 'react';
import { CreatureSheet, glyphOf } from './CreatureSheet';
import { Area, Field, Glyph, Section, Select, Text } from './parts';
import {
  generatePerson,
  NO_TRADE,
  readyPeople,
  splitPerson,
  type People,
  type Person,
} from './person';
import type { MonsterSystem } from './system';

/** Os campos de quem é, no editor. Num monstro, só o botão que o faz virar gente. */
export function PersonEditor({
  people,
  person,
  onChange,
}: {
  people: People;
  person: Person | null;
  onChange: (next: Person | null, key: string) => void;
}) {
  if (!person) {
    return (
      <button
        type="button"
        className="b justify-self-start"
        onClick={() =>
          onChange({ trade: NO_TRADE, manner: '', wants: '', ally: '', secret: '' }, '')
        }
      >
        Transformar em NPC
      </button>
    );
  }
  const set = (key: keyof Person) => (value: string) =>
    onChange({ ...person, [key]: value }, `pessoa ${key}`);
  const list = `oficios-${people.kind}`;
  return (
    <Section title="Quem é">
      <div className="grid gap-3">
        <Field label="Ofício">
          <input
            list={list}
            maxLength={60}
            value={person.trade}
            onChange={(event) => set('trade')(event.target.value)}
          />
          <datalist id={list}>
            {people.cast.trades.map(({ id, name }) => (
              <option key={id} value={name} />
            ))}
          </datalist>
        </Field>
        <Text
          label="Jeito, como fala"
          maxLength={400}
          value={person.manner}
          onChange={set('manner')}
        />
        <Text label="O que quer" maxLength={400} value={person.wants} onChange={set('wants')} />
        <Text
          label="Como aliado"
          placeholder="+1 em Medicina enquanto estiver junto."
          maxLength={400}
          value={person.ally}
          onChange={set('ally')}
        />
        <Area label="Segredo" maxLength={1000} value={person.secret} onChange={set('secret')} />
        <button type="button" className="b s justify-self-start" onClick={() => onChange(null, '')}>
          Deixar de ser NPC
        </button>
      </div>
    </Section>
  );
}

/** A parte dos NPCs: os da campanha, um gerador e o elenco pronto. */
export function PeoplePart({
  system,
  people,
  campaignId,
  own,
  full,
  busy,
  onOpen,
  onKeep,
  onFight,
}: {
  system: MonsterSystem;
  people: People;
  campaignId: string;
  own: readonly Creature[];
  full: boolean;
  busy: boolean;
  onOpen: (id: string) => void;
  onKeep: (creature: Creature) => void;
  /** Guarda e já põe na iniciativa. Só com a sessão aberta. */
  onFight?: ((creature: Creature) => void) | undefined;
}) {
  const [trade, setTrade] = useState('');
  const [level, setLevel] = useState('');
  const [name, setName] = useState('');
  const [ready] = useState(() => readyPeople(people));
  const [shown, setShown] = useState<Creature | undefined>(ready[0]);
  const row = (creature: Creature, onClick: () => void, pressed?: boolean) => (
    <button
      key={creature.id}
      type="button"
      className="row flex w-full items-center gap-3 px-2 py-2 text-left"
      aria-pressed={pressed}
      onClick={onClick}
    >
      <span className="ac">
        <Glyph name={glyphOf(system, creature)} size={26} />
      </span>
      <span className="min-w-0 flex-1">
        <b>{creature.name}</b>
        <span className="dim block text-[.92rem]">
          {[splitPerson(creature).person?.trade, splitPerson(creature).person?.ally]
            .filter(Boolean)
            .join('. ')}
        </span>
      </span>
    </button>
  );
  const card = shown && (
    <>
      <CreatureSheet system={system} campaignId={campaignId} creature={shown} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="b p flex-[1_1_160px]"
          disabled={full || busy}
          onClick={() => onKeep(shown)}
        >
          Pôr na campanha
        </button>
        {onFight && (
          <button
            type="button"
            className="b flex-[1_1_160px]"
            disabled={full || busy}
            onClick={() => onFight(shown)}
          >
            <Glyph name="espadas" size={18} /> Pôr no combate
          </button>
        )}
      </div>
    </>
  );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
      <div className="grid gap-5">
        <Section title="Criar um NPC">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Ofício"
              value={trade}
              options={[
                ['', 'Ao acaso'],
                ...people.cast.trades.map((one): [string, string] => [one.id, one.name]),
              ]}
              onChange={setTrade}
            />
            <Select
              label={system.levelLabel}
              value={level}
              options={[
                ['', 'O do ofício'],
                ...system.levels.map(([at, label]): [string, string] => [String(at), label]),
              ]}
              onChange={setLevel}
            />
            <Text
              label="Nome"
              className="col-span-2"
              placeholder="Vazio, eu invento"
              maxLength={60}
              value={name}
              onChange={setName}
            />
          </div>
          <button
            type="button"
            className="b p mt-4 w-full"
            onClick={() =>
              setShown(
                generatePerson(people, {
                  id: crypto.randomUUID(),
                  trade,
                  level: level === '' ? null : Number(level),
                  name,
                }),
              )
            }
          >
            <Glyph name="dado" /> Gerar NPC
          </button>
          <p className="dim mt-3 text-[.93rem]">
            {full
              ? 'O bestiário da campanha está cheio. Apague alguém para guardar outro.'
              : 'Cada um vem com jeito, vontade, segredo e o que dá como aliado. O jogador anota esse bônus em Aliados, na ficha dele, e ele soma sozinho.'}
          </p>
        </Section>
        <div className="grid gap-3 lg:hidden">{card}</div>
        {own.length > 0 && (
          <Section title="Da campanha">{own.map((one) => row(one, () => onOpen(one.id)))}</Section>
        )}
        <Section title="Prontos">
          {ready.map((one) => row(one, () => setShown(one), shown?.id === one.id))}
        </Section>
      </div>
      <div className="grid gap-3 max-lg:hidden lg:sticky lg:top-[64px]">{card}</div>
    </div>
  );
}
