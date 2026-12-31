import { useState } from 'react';
import {
  ABILITIES,
  ABILITY_NAMES,
  ALIGNMENTS,
  modifier,
  signed,
  type Ability,
  type Bundle,
  type Library,
  type Scores,
} from './book';
import { ChoicePanel, ClassSkills } from './Choices';
import { useDnd } from './context';
import { CreateCard, EditOwn } from './Creations';
import { ClassIcon } from './ClassIcon';
import { Icon } from './icons';
import { DEFAULT_WEAPONS, startingItems } from './items';
import { BackgroundStep, RaceStep } from './Origin';
import { Choose, Labeled, NumberInput, OptionCard, TextInput, Window } from './parts';

// ---------- Equipamento inicial ----------

const bundleText = (bundle: Bundle, library: Library) =>
  bundle
    .map(([id, count]) =>
      id === '?s'
        ? 'uma arma simples'
        : id === '?m'
          ? 'uma arma marcial'
          : `${count > 1 ? `${count} ` : ''}${library.gearById.get(id)?.name ?? id}`,
    )
    .join(' e ');

export function StartingGear({ onDone }: { onDone: () => void }) {
  const { character, sheet, library, update, say, newId } = useDnd();
  const [options, setOptions] = useState<Record<number, number>>({});
  const [weapons, setWeapons] = useState<Record<string, string>>({});
  const data = library.classById.get(character.levels[0] ?? '');
  if (!data) return <p>Escolha a classe primeiro.</p>;
  const { always, choices } = data.starting;
  const weaponsOf = (kind: string) =>
    library.gear
      .filter(({ weapon }) => weapon === (kind === '?s' ? 'simples' : 'marcial'))
      .map(({ id, name }) => [id, name] as const);
  return (
    <>
      <p className="dim mb-3">
        {always.length > 0
          ? `Você sempre recebe: ${bundleText(always, library)}.`
          : 'Faça suas escolhas.'}
      </p>
      {choices.map((bundles, line) => (
        <div key={line} className="mb-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {bundles.map((bundle, at) => (
              <OptionCard
                key={at}
                title={bundleText(bundle, library)}
                selected={(options[line] ?? 0) === at}
                onClick={() => setOptions({ ...options, [line]: at })}
              />
            ))}
          </div>
          {bundles[options[line] ?? 0]?.map(
            ([id], at) =>
              id.startsWith('?') && (
                <div key={at} className="mt-2">
                  <Choose
                    label={id === '?s' ? 'Qual arma simples' : 'Qual arma marcial'}
                    value={weapons[`${line}-${at}`] ?? DEFAULT_WEAPONS[id] ?? ''}
                    options={weaponsOf(id)}
                    onChange={(value) => setWeapons({ ...weapons, [`${line}-${at}`]: value })}
                  />
                </div>
              ),
          )}
        </div>
      ))}
      <button
        type="button"
        className="b p"
        onClick={() => {
          const items = startingItems(data, { options, weapons }, library, sheet, newId);
          update('Equipamento inicial', (now) => {
            now.items.push(...items);
          });
          say('Equipamento na mochila');
          onDone();
        }}
      >
        <Icon name="mochila" size={18} />
        Colocar na mochila
      </button>
    </>
  );
}

// ---------- Atributos ----------

const STANDARD = [15, 14, 13, 12, 10, 8];
/** O preço de cada valor, de 8 a 15, na compra por 27 pontos. */
const PRICES = [0, 1, 2, 3, 4, 5, 7, 9];
const priceOf = (score: number) => PRICES[score - 8] ?? 99;
const EIGHTS: Scores = { for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 };
const die = () => 1 + Math.floor(Math.random() * 6);
const fourDice = () =>
  [die(), die(), die(), die()]
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((sum, one) => sum + one, 0);
const spread = (order: readonly Ability[], values: readonly number[]) =>
  Object.fromEntries(order.map((id, index) => [id, values[index] ?? 10])) as Scores;

function AttributesStep() {
  const { character, sheet, update, library } = useDnd();
  const [way, setWay] = useState<'prontos' | 'pontos' | 'digitar'>('prontos');
  const [rolled, setRolled] = useState<number[] | null>(null);
  const data = library.classById.get(character.levels[0] ?? '');
  if (!data) return null;
  const { base } = character;
  const set = (scores: Scores) =>
    update('Atributos', (now) => {
      now.base = scores;
    });
  const values = rolled ?? STANDARD;
  const spent = ABILITIES.reduce((sum, id) => sum + priceOf(base[id]), 0);
  /** Trocar um valor troca os dois de lugar. */
  const swap = (id: Ability, value: number) => {
    const other = ABILITIES.find((one) => one !== id && base[one] === value);
    set({ ...base, [id]: value, ...(other && { [other]: base[id] }) });
  };
  const button = (name: string, on: boolean, act: () => void) => (
    <button type="button" className={`b s ${on ? 'sel' : ''}`} aria-pressed={on} onClick={act}>
      {name}
    </button>
  );
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {button('Valores prontos', way === 'prontos' && !rolled, () => {
          setWay('prontos');
          setRolled(null);
          set(spread(data.order, STANDARD));
        })}
        {button('Comprar com 27 pontos', way === 'pontos', () => {
          setWay('pontos');
          setRolled(null);
          if (spent > 27) set(EIGHTS);
        })}
        {button('Rolar 4d6', rolled !== null, () => {
          const dice = Array.from({ length: 6 }, fourDice).sort((a, b) => b - a);
          setWay('prontos');
          setRolled(dice);
          set(spread(data.order, dice));
        })}
        {button('Digitar', way === 'digitar', () => {
          setWay('digitar');
          setRolled(null);
        })}
      </div>
      <p className="dim mb-3">
        {way === 'pontos'
          ? `Gastos ${spent} de 27.`
          : way === 'digitar'
            ? 'Digite os valores que você rolou na mesa.'
            : `${rolled ? `Saiu ${rolled.join(', ')}. ` : ''}Já distribuí do jeito que combina com ${data.name.toLowerCase()}. Trocar um valor troca os dois de lugar.`}
      </p>
      <div className="grid gap-2">
        {ABILITIES.map((id) => {
          const name = ABILITY_NAMES[id];
          const now = base[id];
          return (
            <div key={id} className="row flex items-center gap-3 pt-2">
              <span className="flex-1">
                <b>{name}</b>
                {data.order.indexOf(id) < 2 && <span className="tag ml-2">principal</span>}
              </span>
              {way === 'pontos' ? (
                <>
                  <button
                    type="button"
                    className="b s"
                    disabled={now <= 8}
                    aria-label={`Diminuir ${name}`}
                    onClick={() => set({ ...base, [id]: now - 1 })}
                  >
                    −
                  </button>
                  <b className="w-7 text-center">{now}</b>
                  <button
                    type="button"
                    className="b s"
                    disabled={now >= 15 || spent - priceOf(now) + priceOf(now + 1) > 27}
                    aria-label={`Aumentar ${name}`}
                    onClick={() => set({ ...base, [id]: now + 1 })}
                  >
                    +
                  </button>
                </>
              ) : way === 'prontos' && values.includes(now) ? (
                <select
                  style={{ width: 84 }}
                  aria-label={name}
                  value={now}
                  onChange={(event) => swap(id, Number(event.target.value))}
                >
                  {[...new Set(values)].map((one) => (
                    <option key={one}>{one}</option>
                  ))}
                </select>
              ) : (
                <NumberInput
                  value={now}
                  min={1}
                  max={30}
                  aria-label={name}
                  style={{ width: 84, textAlign: 'center' }}
                  onChange={(value) => set({ ...base, [id]: value })}
                />
              )}
              <span className="dim w-[92px] text-right">
                fica <b className="text-(--ink)">{sheet.scores[id]}</b> (
                {signed(modifier(sheet.scores[id]))})
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ---------- Os sete passos ----------

const STEPS = ['Raça', 'Classe', 'Atributos', 'Antecedente', 'Escolhas', 'Equipamento', 'Nome'];

function ClassStep() {
  const { character, update, library } = useDnd();
  const chosen = library.classById.get(character.levels[0] ?? '');
  const choose = (id: string) =>
    update('Classe', (now, book) => {
      // Atributos escolhidos à mão ficam; os que o guia pôs acompanham a classe.
      const untouched = now.levels.length
        ? ABILITIES.every((ability) => STANDARD.includes(now.base[ability]))
        : ABILITIES.every((ability) => now.base[ability] === 10);
      if (untouched) now.base = spread(book.classById.get(id)?.order ?? ABILITIES, STANDARD);
      now.levels = [id];
      now.rolls = [0];
      now.skills = {};
      now.choices = {};
      now.subclasses = {};
      now.boosts = {};
      now.spells = [];
    });
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {library.classes.map(({ id, name, text, own }) => (
          <OptionCard
            key={id}
            title={name}
            text={text}
            selected={chosen?.id === id}
            icon={
              <span className="ac">
                <ClassIcon id={library.classIcon(id)} size={34} />
              </span>
            }
            tag={own ? 'sua' : undefined}
            onClick={() => choose(id)}
          />
        ))}
        <CreateCard kind="classes" onDone={choose} />
      </div>
      {chosen && (
        <div className="mt-4">
          <p>
            <b>{chosen.name}.</b> Dado de Vida d{chosen.die}. Atributos principais: {chosen.main}.
            Resistências: {chosen.saves.map((id) => ABILITY_NAMES[id]).join(' e ')}.{' '}
            {chosen.subclassLevel > 0 &&
              `${chosen.subclassName} no ${chosen.subclassLevel}º nível.`}{' '}
            {chosen.own && <EditOwn kind="classes" id={chosen.id} />}
          </p>
          {chosen.features
            .filter(({ level }) => level === 1)
            .map(({ name, text }) => (
              <p key={name} className="row py-1.5">
                <b>{name}.</b> <span className="dim">{text}</span>
              </p>
            ))}
        </div>
      )}
    </>
  );
}

function NameStep() {
  const { character, sheet, name, rename, update, library } = useDnd();
  const data = library.classById.get(character.levels[0] ?? '');
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {rename && (
        <Labeled label="Nome do personagem">
          <TextInput
            value={name}
            maxLength={100}
            onChange={(next) => next.trim() && rename(next)}
          />
        </Labeled>
      )}
      <Labeled label="Jogador">
        <TextInput
          value={character.story.jogador}
          onChange={(value) =>
            update('campo jogador', (now) => {
              now.story.jogador = value;
            })
          }
        />
      </Labeled>
      <Choose
        label="Alinhamento"
        value={character.story.alinhamento}
        options={ALIGNMENTS.map((one) => [one, one])}
        onChange={(value) =>
          update('Alinhamento', (now) => {
            now.story.alinhamento = value;
          })
        }
      />
      <Labeled label="Ouro inicial (PO)">
        <NumberInput
          value={character.coins.po}
          onChange={(value) =>
            update('Ouro', (now) => {
              now.coins.po = value;
            })
          }
        />
      </Labeled>
      <div className="pan sm:col-span-2">
        <p>
          <b>{name || 'Seu personagem'}</b>, {sheet.race?.name ?? 'sem raça'},{' '}
          {data?.name ?? 'sem classe'} de nível {Math.max(1, sheet.level)}. CA {sheet.ca}, vida{' '}
          {sheet.hpMax}, iniciativa {signed(sheet.initiative)}.
        </p>
        {sheet.todo.length > 0 && (
          <p className="dim mt-1">
            Ainda dá para completar depois: a ficha lista o que falta escolher.
          </p>
        )}
      </div>
    </div>
  );
}

/** O guia de criação: um personagem de 1º nível em sete passos. */
export function Guide() {
  const { character, sheet, update, close, go } = useDnd();
  const [step, setStep] = useState(0);
  const id = character.levels[0];
  const finish = () => {
    update('Criar', (now) => {
      now.hp = sheet.hpMax;
    });
    close();
    if (sheet.casting.length > 0) go('magias');
  };
  return (
    <Window
      title={`Criar personagem: ${STEPS[step]?.toLowerCase()}`}
      width={900}
      full
      footer={
        <>
          <button type="button" className="b g mr-auto" onClick={finish}>
            Fazer à mão
          </button>
          {step > 0 && (
            <button type="button" className="b" onClick={() => setStep(step - 1)}>
              Voltar
            </button>
          )}
          {step < 6 ? (
            <button
              type="button"
              className="b p"
              disabled={step === 1 && !id}
              onClick={() => setStep(step + 1)}
            >
              Continuar
            </button>
          ) : (
            <button type="button" className="b p" onClick={finish}>
              {sheet.casting.length > 0 ? 'Pronto, escolher magias' : 'Pronto'}
            </button>
          )}
        </>
      }
    >
      <div className="mb-5 flex gap-1" role="group" aria-label={`Passo ${step + 1} de 7`}>
        {STEPS.map((name, index) => (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={name}
            aria-current={index === step ? 'step' : undefined}
            className="passo"
            data-feito={index <= step || undefined}
            onClick={() => (index < 2 || id) && setStep(index)}
          />
        ))}
      </div>
      {step === 0 && <RaceStep />}
      {step === 1 && <ClassStep />}
      {step === 2 && <AttributesStep />}
      {step === 3 && <BackgroundStep />}
      {step === 4 && id && (
        <div className="grid gap-7">
          <div>
            <h3 className="fc mb-2">Perícias</h3>
            <ClassSkills id={id} />
          </div>
          {sheet.choices
            .filter(({ kind }) => kind !== 'melhoria')
            .map((choice) => (
              <div key={choice.id}>
                <h3 className="fc mb-2">{choice.name}</h3>
                <ChoicePanel choice={choice} />
              </div>
            ))}
        </div>
      )}
      {step === 5 &&
        (character.items.length > 0 ? (
          <>
            <p>
              Sua mochila já tem {character.items.length}{' '}
              {character.items.length === 1 ? 'item' : 'itens'}.
            </p>
            <button
              type="button"
              className="b mt-3"
              onClick={() =>
                update('Itens', (now) => {
                  now.items = [];
                })
              }
            >
              Esvaziar e escolher de novo
            </button>
          </>
        ) : (
          <StartingGear onDone={() => setStep(6)} />
        ))}
      {step === 6 && <NameStep />}
    </Window>
  );
}
