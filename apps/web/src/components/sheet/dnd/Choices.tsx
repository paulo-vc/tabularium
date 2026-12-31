import { useState } from 'react';
import {
  ABILITIES,
  ABILITY_NAMES,
  ABILITY_SHORT,
  matches,
  signed,
  skillById,
  SKILLS,
  type Spell,
} from './book';
import type { Boost } from './character';
import { useDnd } from './context';
import { CreateCard, EditOwn } from './Creations';
import { Choose, MoreList, OptionCard, SearchBox, TextInput, Window } from './parts';
import { featAbilities, multiclassSkills, type Choice } from './rules';

const Left = ({ count, have }: { count: number; have: number }) => (
  <p className="dim mb-2">
    Escolha {count}. Faltam {Math.max(0, count - have)}.
  </p>
);

export function ClassSkills({ id }: { id: string }) {
  const { character, sheet, update, library } = useDnd();
  const data = library.classById.get(id);
  if (!data) return null;
  const first = id === character.levels[0];
  const count = first ? data.skillCount : multiclassSkills(id);
  const picked = character.skills[id] ?? [];
  const list = id === 'bardo' ? SKILLS.map((one) => one.id) : first || count > 0 ? data.skills : [];
  return (
    <>
      <p className="dim mb-2">
        {data.name}: escolha {count}. Faltam {Math.max(0, count - picked.length)}.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((skillId) => {
          const skill = skillById.get(skillId);
          if (!skill) return null;
          const on = picked.includes(skillId);
          const already = !on && (sheet.skills[skillId]?.rank ?? 0) >= 1;
          return (
            <OptionCard
              key={skillId}
              title={skill.name}
              text={skill.text}
              tag={already ? 'já tem' : ABILITY_SHORT[skill.ability]}
              selected={on}
              disabled={!on && (picked.length >= count || already)}
              onClick={() =>
                update('Perícias', (now) => {
                  now.skills[id] = on
                    ? picked.filter((one) => one !== skillId)
                    : [...picked, skillId];
                })
              }
            />
          );
        })}
      </div>
    </>
  );
}

const DoneButton = () => {
  const { close } = useDnd();
  return (
    <button type="button" className="b p" onClick={close}>
      Pronto
    </button>
  );
};
export const ClassSkillsDialog = ({ id }: { id: string }) => (
  <Window title="Perícias da classe" footer={<DoneButton />}>
    <ClassSkills id={id} />
  </Window>
);

export function ChoiceDialog({ id }: { id: string }) {
  const { sheet } = useDnd();
  const choice = sheet.choices.find((one) => one.id === id);
  if (!choice) {
    return (
      <Window title="Escolha">
        <p>Essa escolha não vale mais para este nível.</p>
      </Window>
    );
  }
  return (
    <Window
      title={choice.name}
      width={choice.kind === 'subclasse' ? 760 : 640}
      footer={<DoneButton />}
    >
      <ChoicePanel choice={choice} />
    </Window>
  );
}

/** As escolhas que aceitam uma opção criada. */
const OWN_LISTS = [
  [':estilo', 'estilo'],
  [':meta', 'metamagia'],
  [':invoc', 'invocacao'],
] as const;

export function ChoicePanel({ choice }: { choice: Choice }) {
  const { character, sheet, library, update } = useDnd();
  const [other, setOther] = useState('');
  const { id, name, count } = choice;
  const picked = character.choices[id] ?? [];
  const toggle = (value: string) =>
    update(name, (now) => {
      const list = now.choices[id] ?? [];
      now.choices[id] = list.includes(value)
        ? list.filter((one) => one !== value)
        : count === 1
          ? [value]
          : [...list, value].slice(-count);
    });
  const list = OWN_LISTS.find(([part]) => id.includes(part))?.[1];
  const full = (value: string) => !picked.includes(value) && picked.length >= count && count > 1;

  switch (choice.kind) {
    case 'subclasse':
      return <SubclassPicker id={choice.class} />;
    case 'melhoria':
      return <BoostPicker id={id} />;
    case 'pericia': {
      // A especialização só vale no que já tem proficiência; as outras, no que ainda não tem.
      const expert = id.endsWith(':esp');
      const list = SKILLS.filter(
        (skill) => picked.includes(skill.id) || expert === (sheet.skills[skill.id]?.rank ?? 0) >= 1,
      );
      return (
        <>
          <Left count={count} have={picked.length} />
          <div className="grid gap-2 sm:grid-cols-2">
            {list.map((skill) => (
              <OptionCard
                key={skill.id}
                title={skill.name}
                text={`Hoje ${signed(sheet.skills[skill.id]?.value ?? 0)}`}
                selected={picked.includes(skill.id)}
                disabled={full(skill.id)}
                onClick={() => toggle(skill.id)}
              />
            ))}
            {id === 'ladino:esp' && (
              <OptionCard
                title="Ferramentas de ladrão"
                selected={picked.includes('ferramentas')}
                disabled={full('ferramentas')}
                onClick={() => toggle('ferramentas')}
              />
            )}
          </div>
          {list.length === 0 && <p>Escolha as perícias da classe primeiro.</p>}
        </>
      );
    }
    case 'magia': {
      const known = character.spells
        .map((spell) => library.spellById.get(spell.id))
        .filter((spell): spell is Spell => spell?.level === choice.circle);
      if (known.length === 0) {
        return <p>Coloque uma magia de {choice.circle}º círculo no grimório primeiro.</p>;
      }
      return (
        <div className="grid gap-2">
          {known.map((spell) => (
            <OptionCard
              key={spell.id}
              title={spell.name}
              text={spell.text}
              selected={picked.includes(spell.id)}
              onClick={() => toggle(spell.id)}
            />
          ))}
        </div>
      );
    }
    case 'texto':
      return (
        <>
          <Left count={count} have={picked.length} />
          <div className="flex flex-wrap gap-1.5">
            {[...new Set([...choice.list, ...picked])].map((one) => (
              <button
                key={one}
                type="button"
                className={`b s ${picked.includes(one) ? 'sel' : ''}`}
                aria-pressed={picked.includes(one)}
                disabled={full(one)}
                onClick={() => toggle(one)}
              >
                {one}
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <TextInput
              value={other}
              delay={0}
              placeholder="Outro"
              aria-label="Outro"
              maxLength={60}
              onChange={setOther}
            />
            <button
              type="button"
              className="b"
              disabled={!other.trim() || full(other.trim())}
              onClick={() => {
                toggle(other.trim());
                setOther('');
              }}
            >
              Usar
            </button>
          </div>
        </>
      );
    case 'opcao':
      return (
        <>
          <Left count={count} have={picked.length} />
          <div className="grid gap-2">
            {choice.options.map((option) => (
              <OptionCard
                key={option.name}
                title={option.name}
                text={option.text}
                selected={picked.includes(option.name)}
                disabled={full(option.name)}
                onClick={() => toggle(option.name)}
              />
            ))}
            {list && !(picked.length >= count && count > 1) && (
              <CreateCard kind="options" list={list} onDone={toggle} />
            )}
          </div>
        </>
      );
  }
}

function SubclassPicker({ id }: { id: string }) {
  const { character, library, update } = useDnd();
  const data = library.classById.get(id);
  if (!data) return null;
  const chosen = library.subclassById.get(character.subclasses[id] ?? '');
  const choose = (next: string) =>
    update(data.subclassName, (now) => {
      now.subclasses[id] = next;
    });
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        {library.subclasses
          .filter((one) => one.class === id)
          .map((one) => (
            <OptionCard
              key={one.id}
              title={one.name}
              tag={one.own ? 'sua' : undefined}
              text={one.features
                .filter(({ level }) => level === data.subclassLevel)
                .map(({ name }) => name)
                .join(', ')}
              selected={chosen?.id === one.id}
              onClick={() => choose(one.id)}
            />
          ))}
        <CreateCard kind="subclasses" classId={id} onDone={choose} />
      </div>
      {chosen && (
        <div className="mt-4">
          <div className="flex items-center gap-3">
            <h3 className="fc text-[1.12rem]">{chosen.name}</h3>
            {chosen.own && <EditOwn kind="subclasses" id={chosen.id} />}
          </div>
          {chosen.features.map(({ level, name, text }) => (
            <p key={`${level}${name}`} className="row py-1.5">
              <b>
                {level}º. {name}.
              </b>{' '}
              <span className="dim">{text}</span>
            </p>
          ))}
          {chosen.spells && (
            <p className="row py-1.5">
              <b>Magias:</b>{' '}
              <span className="dim">
                {Object.values(chosen.spells)
                  .flat()
                  .flatMap((spell) => library.spellById.get(spell)?.name ?? [])
                  .join(', ')}
                .
              </span>
            </p>
          )}
        </div>
      )}
      {!data.own && (
        <p className="dim mt-3 text-[.95rem]">
          O livro aberto (SRD) traz uma {data.subclassName.toLowerCase()} por classe. As outras,
          você escreve do seu livro.
        </p>
      )}
    </>
  );
}

function BoostPicker({ id }: { id: string }) {
  const { character, sheet, library, update } = useDnd();
  const [search, setSearch] = useState('');
  const boost = character.boosts[id];
  const set = (next: Boost) =>
    update('Melhoria', (now) => {
      now.boosts[id] = next;
    });
  const points = boost?.kind === 'atributos' ? boost.abilities : [];
  const feat =
    boost?.kind === 'talento' ? library.feats.find(({ name }) => name === boost.feat) : undefined;
  const options = featAbilities(feat);
  const onFeats = boost?.kind === 'talento';
  return (
    <>
      <div className="mb-3 flex gap-1.5">
        <button
          type="button"
          className={`b ${onFeats ? '' : 'sel'}`}
          aria-pressed={!onFeats}
          onClick={() => onFeats && set({ kind: 'atributos', abilities: [] })}
        >
          Aumentar atributos
        </button>
        <button
          type="button"
          className={`b ${onFeats ? 'sel' : ''}`}
          aria-pressed={onFeats}
          onClick={() => !onFeats && set({ kind: 'talento', feat: '' })}
        >
          Pegar um talento
        </button>
      </div>
      {onFeats ? (
        <>
          {feat && options.length > 1 && (
            <div className="mb-3">
              <Choose
                label={`Atributo de ${feat.name}`}
                value={boost.ability ?? ''}
                options={options.map((one) => [one, ABILITY_NAMES[one]])}
                onChange={(value) =>
                  set({
                    kind: 'talento',
                    feat: feat.name,
                    ability: options.find((one) => one === value),
                  })
                }
              />
            </div>
          )}
          <SearchBox value={search} onChange={setSearch} label="Buscar talento" />
          <div className="mt-2 grid gap-2">
            <CreateCard kind="feats" onDone={(name) => set({ kind: 'talento', feat: name })} />
            <MoreList
              key={search}
              items={library.feats.filter((one) => matches(search, one.name, one.text))}
            >
              {(one) => (
                <OptionCard
                  key={one.name}
                  title={one.name}
                  tag={one.own ? 'seu' : undefined}
                  text={
                    <>
                      {one.requires && <span className="ac">Requer {one.requires}. </span>}
                      {one.text}
                    </>
                  }
                  selected={feat?.name === one.name}
                  onClick={() => set({ kind: 'talento', feat: one.name })}
                />
              )}
            </MoreList>
          </div>
        </>
      ) : (
        <>
          <p className="dim mb-2">Dois pontos: +2 num atributo ou +1 em dois. O máximo é 20.</p>
          <div className="grid gap-1.5">
            {ABILITIES.map((ability) => {
              const put = points.filter((one) => one === ability).length;
              return (
                <div key={ability} className="flex items-center gap-3">
                  <span className="flex-1">{ABILITY_NAMES[ability]}</span>
                  <b className="w-8 text-right">{sheet.scores[ability]}</b>
                  <button
                    type="button"
                    className="b s"
                    disabled={put === 0}
                    aria-label={`Tirar de ${ABILITY_NAMES[ability]}`}
                    onClick={() => {
                      const at = points.indexOf(ability);
                      set({ kind: 'atributos', abilities: points.filter((_, i) => i !== at) });
                    }}
                  >
                    −
                  </button>
                  <b className="ac w-6 text-center">{put > 0 && `+${put}`}</b>
                  <button
                    type="button"
                    className="b s"
                    disabled={points.length >= 2 || sheet.scores[ability] >= 20}
                    aria-label={`Somar em ${ABILITY_NAMES[ability]}`}
                    onClick={() => set({ kind: 'atributos', abilities: [...points, ability] })}
                  >
                    +
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
