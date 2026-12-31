import { useState } from 'react';
import {
  ABILITIES,
  ABILITY_NAMES,
  boostText,
  decimal,
  DRAGONS,
  SKILLS,
  skillName,
  type Subrace,
} from './book';
import { useDnd } from './context';
import { CreateCard, EditOwn } from './Creations';
import { Icon, isIcon } from './icons';
import { Choose, Labeled, OptionCard, TextInput, Window } from './parts';

const DWARF_TOOLS = [
  'ferramentas de ferreiro',
  'suprimentos de cervejeiro',
  'ferramentas de pedreiro',
];
const skillsBut = (other: string | undefined) =>
  SKILLS.filter(({ id }) => id !== other).map(({ id, name }) => [id, name] as const);
const subraceText = ({ abilities, traits }: Subrace) =>
  [boostText(abilities), ...traits.map(([name]) => name)].filter(Boolean).join(', ') ||
  '+1 em tudo';

export function RaceStep() {
  const { character, sheet, library, update } = useDnd();
  const { race, subrace } = sheet;
  const free = race?.choose ?? 0;
  const pick = (key: string, value: string) =>
    update('Raça', (now) => {
      now.raceChoices[key] = value;
    });
  const picked = (key: string) => character.raceChoices[key] ?? '';
  const choose = (id: string, subrace = '') =>
    update('Raça', (now) => {
      now.race = id;
      now.subrace = subrace;
      now.raceBoosts = [];
      now.raceChoices = {};
    });
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {library.races.map(({ id, name, text, own, subraces }) => (
          <OptionCard
            key={id}
            title={name}
            text={text}
            tag={own ? 'sua' : undefined}
            selected={character.race === id}
            icon={
              <span className="ac mt-1">
                <Icon name={isIcon(id) ? id : 'pessoa'} size={30} />
              </span>
            }
            onClick={() => choose(id, subraces.length === 1 ? subraces[0]?.id : '')}
          />
        ))}
        <CreateCard kind="races" onDone={(id) => choose(id)} />
      </div>
      {race && (
        <div className="mt-5">
          <div className="flex items-center gap-3">
            <h3 className="fc text-[1.15rem]">{race.name}</h3>
            {race.own && <EditOwn kind="races" id={race.id} />}
          </div>
          {race.subraces.length > 0 && (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {race.subraces.map((one) => (
                <OptionCard
                  key={one.id}
                  title={one.name}
                  text={subraceText(one)}
                  selected={character.subrace === one.id}
                  onClick={() =>
                    update('Raça', (now) => {
                      now.subrace = one.id;
                    })
                  }
                />
              ))}
            </div>
          )}
          <p className="mt-3">
            <b>Atributos:</b>{' '}
            {[boostText(race.abilities), subrace && boostText(subrace.abilities)]
              .filter(Boolean)
              .join(', ') || 'nenhum fixo'}
            . <b>Deslocamento:</b> {decimal(subrace?.speed ?? race.speed)} m.{' '}
            {sheet.darkvision > 0 && (
              <>
                <b>Visão no escuro:</b> {sheet.darkvision} m.{' '}
              </>
            )}
            {race.size && (
              <>
                <b>Tamanho:</b> {race.size}.{' '}
              </>
            )}
            {race.languages.length > 0 && (
              <>
                <b>Idiomas:</b> {race.languages.join(', ')}.{' '}
              </>
            )}
            {race.skills && race.skills.length > 0 && (
              <>
                <b>Perícias:</b> {race.skills.map(skillName).join(', ')}.{' '}
              </>
            )}
            {race.resistances && race.resistances.length > 0 && (
              <>
                <b>Resiste a:</b> {race.resistances.join(', ')}.
              </>
            )}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {free > 0 && (
              <div className="sm:col-span-2">
                <span className="lab">
                  +1 em {free} {free > 1 ? 'atributos' : 'atributo'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ABILITIES.filter((id) => !race.abilities[id]).map((id) => {
                    const on = character.raceBoosts.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`b s ${on ? 'sel' : ''}`}
                        aria-pressed={on}
                        onClick={() =>
                          update('Raça', (now) => {
                            now.raceBoosts = on
                              ? now.raceBoosts.filter((one) => one !== id)
                              : [...now.raceBoosts, id].slice(-free);
                          })
                        }
                      >
                        {ABILITY_NAMES[id]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {race.id === 'draconato' && (
              <Choose
                label="Dragão ancestral"
                value={picked('dragao')}
                options={Object.entries(DRAGONS).map(([name, { damage, area }]) => [
                  name,
                  `${name}: ${damage}, ${area}`,
                ])}
                onChange={(value) => pick('dragao', value)}
              />
            )}
            {race.id === 'anao' && (
              <Choose
                label="Ferramentas"
                value={picked('ferramenta')}
                options={DWARF_TOOLS.map((one) => [one, one])}
                onChange={(value) => pick('ferramenta', value)}
              />
            )}
            {race.id === 'meio-elfo' && (
              <>
                <Choose
                  label="Perícia"
                  value={picked('pericia1')}
                  options={skillsBut(picked('pericia2'))}
                  onChange={(value) => pick('pericia1', value)}
                />
                <Choose
                  label="Outra perícia"
                  value={picked('pericia2')}
                  options={skillsBut(picked('pericia1'))}
                  onChange={(value) => pick('pericia2', value)}
                />
              </>
            )}
            {race.id === 'elfo' && subrace?.id === 'alto' && (
              <Choose
                label="Truque de mago"
                value={picked('truque')}
                options={library.spells
                  .filter(({ level, classes }) => level === 0 && classes.includes('mago'))
                  .map(({ id, name }) => [id, name])}
                onChange={(value) => pick('truque', value)}
              />
            )}
          </div>
          <div className="mt-3">
            {sheet.traits.map(([name, text]) => (
              <p key={name} className="row py-1.5">
                <b>{name}.</b> <span className="dim">{text}</span>
              </p>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export function BackgroundStep() {
  const { character, library, update } = useDnd();
  const chosen = library.backgrounds.find(({ name }) => name === character.background);
  const take = (name: string) =>
    update('Antecedente', (now, book) => {
      const { skills = [], gives = '' } = book.backgrounds.find((one) => one.name === name) ?? {};
      now.background = name;
      now.backgroundSkills = [...skills];
      // Quem dá só línguas anota nas línguas; o resto são ferramentas.
      if (/^(uma|duas) línguas?$/i.test(gives)) now.story.idiomas ||= gives;
      else now.story.ferramentas ||= gives;
    });
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        {library.backgrounds.map(({ name, skills, own }) => (
          <OptionCard
            key={name}
            title={name}
            tag={own ? 'seu' : undefined}
            text={skills.map(skillName).join(' e ')}
            selected={character.background === name}
            onClick={() => take(name)}
          />
        ))}
        <CreateCard kind="backgrounds" onDone={take} />
      </div>
      {chosen && (
        <p className="mt-3">
          <b>{chosen.name}.</b> {[chosen.gives, chosen.text].filter(Boolean).join('. ')}
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Labeled label="Nome do antecedente">
          <TextInput
            value={character.background}
            placeholder="Pode inventar"
            onChange={(name) =>
              update('campo antecedente', (now) => {
                now.background = name;
              })
            }
          />
        </Labeled>
        {[0, 1].map((index) => (
          <Choose
            key={index}
            label={`Perícia ${index + 1}`}
            value={character.backgroundSkills[index] ?? ''}
            options={skillsBut(character.backgroundSkills[1 - index])}
            onChange={(value) =>
              update('Antecedente', (now) => {
                const skills = [...now.backgroundSkills];
                skills[index] = value;
                now.backgroundSkills = skills.filter(Boolean);
              })
            }
          />
        ))}
      </div>
      <p className="dim mt-2 text-[.95rem]">
        O livro deixa você inventar o antecedente e trocar as perícias. Se a classe já deu uma
        delas, escolha outra.
      </p>
    </>
  );
}

export function OriginDialog() {
  const { close } = useDnd();
  const [part, setPart] = useState<'raca' | 'antecedente'>('raca');
  return (
    <Window
      title="Raça e antecedente"
      width={860}
      full
      footer={
        <button type="button" className="b p" onClick={close}>
          Pronto
        </button>
      }
    >
      <div className="mb-4 flex gap-1.5">
        {(['raca', 'antecedente'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className={`b s ${part === id ? 'sel' : ''}`}
            aria-pressed={part === id}
            onClick={() => setPart(id)}
          >
            {id === 'raca' ? 'Raça' : 'Antecedente'}
          </button>
        ))}
      </div>
      {part === 'raca' ? <RaceStep /> : <BackgroundStep />}
    </Window>
  );
}
