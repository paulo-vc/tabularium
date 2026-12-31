import { useState } from 'react';
import { ABILITY_NAMES, signed } from './book';
import { ChoiceDialog } from './Choices';
import { useDnd, useRolls } from './context';
import { CreateCard } from './Creations';
import { ClassIcon } from './ClassIcon';
import { Icon } from './icons';
import { NumberInput, OptionCard, Window } from './parts';

const center = { width: 64, textAlign: 'center' } as const;

export function LevelUp() {
  const { character, sheet, library, update, close, open, go } = useDnd();
  const { on, roll } = useRolls();
  const [id, setId] = useState(() => {
    const last = character.levels.at(-1) ?? '';
    return library.classById.has(last) ? last : 'guerreiro';
  });
  const [choosing, setChoosing] = useState(false);
  const [rolled, setRolled] = useState(0);
  const [done, setDone] = useState(false);
  const data = library.classById.get(id);
  if (!data) return null;
  const classLevel = (sheet.classes[id] ?? 0) + (done ? 0 : 1);
  const average = data.die / 2 + 1;
  const gained = Math.max(1, (rolled || average) + sheet.mods.con);
  const features = [
    ...data.features,
    ...(library.subclassById.get(character.subclasses[id] ?? '')?.features ?? []),
  ].filter(({ level }) => level === classLevel);
  const missing = sheet.choices.filter(({ have, count }) => have < count);
  /** Multiclasse pede 13 nos atributos da classe nova e nos das que já tem. */
  const blocked = (other: string) => {
    const lacks = (one: string) =>
      library.classById
        .get(one)
        ?.requires.some((group) => !group.some((ability) => sheet.scores[ability] >= 13)) === true;
    return (
      !sheet.classes[other] &&
      sheet.level > 0 &&
      (lacks(other) || Object.keys(sheet.classes).some(lacks))
    );
  };

  if (done) {
    return (
      <Window
        title={`Nível ${sheet.level}`}
        width={700}
        footer={
          <button type="button" className="b p" onClick={close}>
            Pronto
          </button>
        }
      >
        <p className="mb-2">
          {data.name} {classLevel}. Vida máxima agora {sheet.hpMax}.
        </p>
        {features.map(({ name, text }) => (
          <p key={name} className="row py-2">
            <b>{name}.</b> <span className="dim">{text}</span>
          </p>
        ))}
        {missing.length > 0 && <h3 className="fc mt-4 mb-1">Falta escolher</h3>}
        {missing.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className="todo row"
            onClick={() => open(<ChoiceDialog id={choice.id} />)}
          >
            {choice.name}
          </button>
        ))}
        {sheet.todo
          .filter((one) => one.go === 'magias')
          .map((one) => (
            <button
              key={one.id}
              type="button"
              className="todo row"
              onClick={() => {
                close();
                go('magias');
              }}
            >
              {one.text}
            </button>
          ))}
        {features.length === 0 && missing.length === 0 && (
          <p className="dim">Sem habilidade nova neste nível. Os números já subiram.</p>
        )}
      </Window>
    );
  }
  return (
    <Window
      title={`Subir para o nível ${sheet.level + 1}`}
      width={700}
      footer={
        <>
          <button type="button" className="b" onClick={close}>
            Cancelar
          </button>
          <button
            type="button"
            className="b p"
            disabled={blocked(id) && choosing}
            onClick={() => {
              update('Subir de nível', (now) => {
                now.levels = [...now.levels, id];
                now.rolls = [...now.rolls.slice(0, now.levels.length - 1), rolled];
                now.hp += gained;
              });
              setDone(true);
            }}
          >
            Subir
          </button>
        </>
      }
    >
      <div className="flex items-center gap-3">
        <span className="ac">
          <ClassIcon id={library.classIcon(id)} size={44} />
        </span>
        <div className="flex-1">
          <b className="fc text-[1.15rem]">
            {data.name} {classLevel}
          </b>
          <p className="dim">
            {features.map(({ name }) => name).join(', ') ||
              (data.boosts.includes(classLevel)
                ? 'Melhoria de atributo ou talento'
                : 'Números maiores')}
          </p>
        </div>
        <button
          type="button"
          className="b s"
          aria-expanded={choosing}
          onClick={() => setChoosing(!choosing)}
        >
          {choosing ? 'Fechar classes' : 'Outra classe'}
        </button>
      </div>
      {choosing && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {library.classes.map((one) => (
            <OptionCard
              key={one.id}
              title={one.name}
              icon={<ClassIcon id={library.classIcon(one.id)} size={26} />}
              disabled={blocked(one.id)}
              selected={one.id === id}
              text={
                blocked(one.id)
                  ? `Precisa de 13 em ${one.requires
                      .map((group) => group.map((ability) => ABILITY_NAMES[ability]).join(' ou '))
                      .join(' e ')}, e no atributo da sua classe`
                  : sheet.classes[one.id]
                    ? `Você tem ${sheet.classes[one.id]}`
                    : 'Multiclasse'
              }
              onClick={() => {
                setId(one.id);
                setRolled(0);
              }}
            />
          ))}
          <CreateCard
            kind="classes"
            onDone={(next) => {
              setId(next);
              setRolled(0);
            }}
          />
        </div>
      )}
      <h3 className="fc mt-5 mb-2">Vida do nível</h3>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={`b ${rolled ? '' : 'sel'}`}
          aria-pressed={!rolled}
          onClick={() => setRolled(0)}
        >
          Média: {average}
        </button>
        {on && (
          <button
            type="button"
            className="b"
            onClick={() => roll('Vida do nível', `1d${data.die}`, { then: setRolled })}
          >
            <Icon name="d20" size={18} />
            Rolar 1d{data.die}
          </button>
        )}
        <label className="flex items-center gap-2">
          <span className="dim">Rolei na mesa</span>
          <NumberInput
            value={rolled}
            max={data.die}
            onChange={setRolled}
            aria-label="Valor rolado na mesa"
            style={center}
          />
        </label>
      </div>
      <p className="dim mt-2">
        Ganha {gained} PV, já com Constituição {signed(sheet.mods.con)}.
      </p>
    </Window>
  );
}
