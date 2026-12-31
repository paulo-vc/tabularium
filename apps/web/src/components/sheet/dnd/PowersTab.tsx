import { useState } from 'react';
import { ABILITY_SHORT, matches, signed, skillById, type Library } from './book';
import {
  IconButton,
  Labeled,
  NumberInput,
  SearchBox,
  Section,
  Select,
  TextInput,
  Window,
} from './parts';
import { ChoiceDialog } from './Choices';
import { gainsAt } from './ClassTable';
import { Resources } from './CombatTab';
import { useDnd } from './context';
import { ClassIcon } from './ClassIcon';

/** O nome e o texto do que foi escolhido: uma perícia, uma magia ou uma opção do livro. */
function chosenText(value: string, library: Library): [name: string, text?: string | undefined] {
  if (value === 'ferramentas') return ['Ferramentas de ladrão'];
  const skill = skillById.get(value);
  if (skill) return [skill.name];
  const spell = library.spellById.get(value);
  if (spell) return [spell.name];
  const options = Object.values(library.options).flat();
  return [value, options.find(({ name }) => name === value)?.text];
}

function YourChoices() {
  const { character, sheet, library, open } = useDnd();
  const choices = sheet.choices.filter(({ kind }) => kind !== 'melhoria');
  if (choices.length === 0) return null;
  return (
    <Section title="Suas escolhas">
      {choices.map((choice) => {
        const subclass =
          choice.kind === 'subclasse' &&
          library.subclassById.get(character.subclasses[choice.class] ?? '');
        const picked = subclass
          ? [subclass.name]
          : (character.choices[choice.id] ?? []).slice(0, choice.count);
        return (
          <div key={choice.id} className="row flex items-start gap-2 py-2">
            <div className="min-w-0 flex-1">
              <b>{choice.name}</b>
              {choice.have < choice.count && (
                <span className="ac text-[.92rem]"> falta {choice.count - choice.have}</span>
              )}
              {picked.map((value) => {
                const [name, text] = chosenText(value, library);
                return (
                  <p key={value} className="dim leading-snug">
                    <span className="text-(--ink)">{name}</span>
                    {text && `. ${text}`}
                  </p>
                );
              })}
            </div>
            <IconButton
              icon="lapis"
              label={`Mudar ${choice.name}`}
              onClick={() => open(<ChoiceDialog id={choice.id} />)}
            />
          </div>
        );
      })}
    </Section>
  );
}

function Boosts() {
  const { character, sheet, library, open } = useDnd();
  const boosts = sheet.choices.flatMap((one) => (one.kind === 'melhoria' ? [one] : []));
  if (boosts.length === 0) return null;
  return (
    <Section title="Melhorias e talentos">
      {boosts.map((choice) => {
        const boost = character.boosts[choice.id];
        const feat =
          boost?.kind === 'talento'
            ? library.feats.find(({ name }) => name === boost.feat)
            : undefined;
        const points = boost?.kind === 'atributos' ? boost.abilities : [];
        const [classId = '', level] = choice.id.split(':');
        const from = `${library.className(classId)} ${level}`;
        return (
          <div key={choice.id} className="row flex gap-2 py-2">
            <div className="min-w-0 flex-1">
              <span className="dim">{from}: </span>
              <b>
                {feat?.name ??
                  (points.map((ability) => ABILITY_SHORT[ability]).join(' e ') || 'escolher')}
              </b>
              {points.length > 0 && <span className="dim"> +1 cada</span>}
              {feat && <p className="dim leading-snug">{feat.text}</p>}
            </div>
            <IconButton
              icon="lapis"
              label={`Mudar melhoria de ${from}`}
              onClick={() => open(<ChoiceDialog id={choice.id} />)}
            />
          </div>
        );
      })}
    </Section>
  );
}

function NextLevels() {
  const { character, sheet, library } = useDnd();
  const ids = Object.keys(sheet.classes);
  const [wanted, setWanted] = useState(ids[0] ?? '');
  const [all, setAll] = useState(false);
  const id = ids.includes(wanted) ? wanted : (ids[0] ?? '');
  const data = library.classById.get(id);
  if (!data) return null;
  const now = sheet.classes[id] ?? 0;
  const subclass = library.subclassById.get(character.subclasses[id] ?? '');
  const next = Array.from({ length: 20 - now }, (_, index) => now + 1 + index)
    .map((level) => ({ level, gains: gainsAt(data, level, subclass, library) }))
    .filter(({ gains }) => gains.length > 0);
  return (
    <Section title="Próximos níveis">
      {ids.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {ids.map((one) => (
            <button
              key={one}
              type="button"
              className={`b s ${one === id ? 'sel' : ''}`}
              aria-pressed={one === id}
              onClick={() => setWanted(one)}
            >
              {library.className(one)}
            </button>
          ))}
        </div>
      )}
      {(all ? next : next.slice(0, 4)).map(({ level, gains }) => (
        <div key={level} className="row flex gap-3 py-2">
          <b className="fc w-7 text-[1.1rem]">{level}</b>
          <div className="min-w-0 flex-1">
            {gains.map(({ name, text, sub }) => (
              <p key={name} className="mt-1 first:mt-0">
                <b className={sub ? 'ac' : ''}>{name}</b>
                <span className="dim block text-[.94rem]">{text}</span>
              </p>
            ))}
          </div>
        </div>
      ))}
      {next.length === 0 && <p className="dim">Você chegou ao topo de {data.name}.</p>}
      {next.length > 4 && (
        <button type="button" className="lk ac mt-2" onClick={() => setAll(!all)}>
          {all ? 'Mostrar menos' : 'Mostrar até o 20º nível'}
        </button>
      )}
    </Section>
  );
}

function Levels() {
  const { character, sheet, update, open, go, ask, library } = useDnd();
  const { levels } = character;
  const last = levels.at(-1);
  if (!last) return null;
  return (
    <Section
      title="Níveis"
      end={
        <IconButton
          icon="busca"
          label="Ver a tabela da classe"
          onClick={() => go('codice:classes')}
        />
      }
    >
      <div className="grid gap-1">
        {levels.map((id, index) => {
          const die = library.classById.get(id)?.die ?? 8;
          const rolled = character.rolls[index] ?? 0;
          return (
            <div key={index} className="flex min-h-9 items-center gap-2">
              <b className="fc w-7">{index + 1}</b>
              <span className="flex-1">{library.className(id)}</span>
              {index === 0 ? (
                <span className="dim">{die} PV</span>
              ) : (
                <label className="flex items-center gap-1.5">
                  <span className="dim">{rolled ? 'rolado' : 'média'}</span>
                  <NumberInput
                    value={rolled || die / 2 + 1}
                    max={die}
                    aria-label={`Vida do nível ${index + 1}`}
                    style={{ width: 56, textAlign: 'center' }}
                    onChange={(value) =>
                      update(`vida do nível ${index}`, (now) => {
                        now.rolls = now.levels.map((_, at) =>
                          at === index ? value : (now.rolls[at] ?? 0),
                        );
                      })
                    }
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="b s"
          disabled={sheet.level >= 20}
          onClick={() => go('nivel')}
        >
          Subir
        </button>
        <button
          type="button"
          className="b s"
          disabled={sheet.level >= 20}
          onClick={() => open(<JumpToLevel />)}
        >
          Ir direto a um nível
        </button>
        <button
          type="button"
          className="b s"
          onClick={() =>
            void ask({
              title: 'Voltar um nível?',
              message: `Tira o ${sheet.level}º nível, de ${library.className(last)}. As escolhas dele ficam guardadas caso você suba de novo.`,
              confirm: 'Voltar',
            }).then((yes) => {
              if (!yes) return;
              update('Voltar nível', (now) => {
                now.levels = now.levels.slice(0, -1);
                now.rolls = now.rolls.slice(0, now.levels.length);
              });
            })
          }
        >
          Voltar um
        </button>
      </div>
    </Section>
  );
}
function JumpToLevel() {
  const { character, sheet, update, close, library } = useDnd();
  const [level, setLevel] = useState(Math.min(20, sheet.level + 1));
  const [id, setId] = useState(character.levels.at(-1) ?? 'guerreiro');
  const average = (library.classById.get(id)?.die ?? 8) / 2 + 1;
  const more = Math.max(0, level - sheet.level);
  return (
    <Window
      title="Ir direto a um nível"
      width={440}
      footer={
        <button
          type="button"
          className="b p"
          disabled={more === 0}
          onClick={() => {
            update('Subir de nível', (now) => {
              now.rolls = now.levels.map((_, at) => now.rolls[at] ?? 0);
              now.levels.push(...Array.from({ length: more }, () => id));
              now.rolls.push(...Array.from({ length: more }, () => 0));
              now.hp += more * Math.max(1, average + sheet.mods.con);
            });
            close();
          }}
        >
          Subir {more} {more === 1 ? 'nível' : 'níveis'}
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Nível total">
          <NumberInput value={level} min={sheet.level} max={20} onChange={setLevel} />
        </Labeled>
        <Labeled label="Classe">
          <Select
            value={id}
            onChange={setId}
            options={Object.keys(sheet.classes).map(
              (one) => [one, library.className(one)] as const,
            )}
          />
        </Labeled>
      </div>
      <p className="dim mt-3">
        Usa a vida média ({average}
        {signed(sheet.mods.con)} por nível). Depois a ficha mostra tudo que falta escolher.
      </p>
    </Window>
  );
}

function OwnFeatures() {
  const { character, update } = useDnd();
  return (
    <Section
      title="Anotadas por você"
      end={
        <IconButton
          icon="mais"
          label="Anotar habilidade"
          onClick={() =>
            update('Habilidade', (now) => {
              now.extras.push({ name: '', text: '' });
            })
          }
        />
      }
    >
      {character.extras.length === 0 && (
        <p className="dim">Bênção, maldição, prêmio do mestre ou algo do seu livro: anote aqui.</p>
      )}
      {character.extras.map((extra, index) => {
        const set = (changes: Partial<typeof extra>) =>
          update(`anotada ${index}`, (now) => {
            const one = now.extras[index];
            if (one) Object.assign(one, changes);
          });
        return (
          <div key={index} className="row grid gap-2 py-2">
            <div className="flex gap-2">
              <TextInput
                value={extra.name}
                maxLength={120}
                placeholder="Nome"
                aria-label="Nome da habilidade"
                onChange={(name) => set({ name })}
              />
              <IconButton
                icon="lixo"
                label={`Apagar ${extra.name || 'habilidade'}`}
                onClick={() =>
                  update('Habilidade', (now) => {
                    now.extras.splice(index, 1);
                  })
                }
              />
            </div>
            <TextInput
              area
              rows={2}
              value={extra.text}
              placeholder="O que faz"
              aria-label="O que faz"
              onChange={(text) => set({ text })}
            />
          </div>
        );
      })}
    </Section>
  );
}

export function PowersTab() {
  const { sheet, go, library } = useDnd();
  const [search, setSearch] = useState('');
  const { features, traits, race, classes } = sheet;
  const groups = [...new Set(features.map(({ from }) => from))];
  const shownTraits = traits.filter(([name, text]) => matches(search, name, text));
  return (
    <div className="lado largo">
      <div>
        {sheet.level === 0 && (
          <Section title="Poderes">
            <p>Escolha a classe para ver as habilidades.</p>
            <button type="button" className="b p mt-3" onClick={() => go('nivel')}>
              Escolher a classe
            </button>
          </Section>
        )}
        {features.length > 6 && (
          <SearchBox value={search} onChange={setSearch} label="Buscar nas suas habilidades" />
        )}
        {groups.map((from) => {
          const shown = features.filter(
            (one) => one.from === from && matches(search, one.feature.name, one.feature.text),
          );
          if (shown.length === 0) return null;
          const id = Object.keys(classes).find((one) => library.className(one) === from);
          return (
            <Section key={from} title={from}>
              {id && (
                <div className="mb-2 flex items-center gap-3">
                  <span className="ac">
                    <ClassIcon id={library.classIcon(id)} size={38} />
                  </span>
                  <p className="dim">{library.classById.get(id)?.text}</p>
                </div>
              )}
              {shown.map(({ feature: { level, name, text } }) => (
                <p key={`${level}${name}`} className="row py-2">
                  <b>{name}</b> <span className="tag">{level}º</span>
                  <span className="dim block">{text}</span>
                </p>
              ))}
            </Section>
          );
        })}
        {race && shownTraits.length > 0 && (
          <Section title={race.name}>
            {shownTraits.map(([name, text]) => (
              <p key={name} className="row py-2">
                <b>{name}</b>
                <span className="dim block">{text}</span>
              </p>
            ))}
          </Section>
        )}
        <OwnFeatures />
      </div>
      <div>
        <YourChoices />
        <Boosts />
        <NextLevels />
        <Resources always />
        <Levels />
      </div>
    </div>
  );
}
