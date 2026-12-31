import { useState } from 'react';
import { CONDITIONS, EXHAUSTION, signed } from './book';
import { Attacks } from './Attacks';
import { Companions } from './Companions';
import { useDnd, useRolls } from './context';
import { Icon } from './icons';
import { hitDieText, Life } from './Life';
import {
  Check,
  IconButton,
  Labeled,
  NumberInput,
  Pips,
  Section,
  Select,
  TextInput,
  Window,
} from './parts';
import { heal, longRest, shortRest, UNLIMITED, type Resource } from './rules';

/** O que se liga e desliga no meio da luta, e as classes que têm. */
const SWITCHES: readonly { id: string; name: string; text: string; classes?: string[] }[] = [
  {
    id: 'furia',
    name: 'Fúria',
    text: 'Dano extra, vantagem em Força e resistência física. Gasta um uso.',
    classes: ['barbaro'],
  },
  {
    id: 'arcana',
    name: 'Armadura Arcana',
    text: 'CA 13 + Destreza sem armadura.',
    classes: ['mago', 'feiticeiro', 'bruxo', 'guerreiro', 'ladino'],
  },
  {
    id: 'escudo',
    name: 'Escudo Arcano',
    text: '+5 na CA até seu próximo turno.',
    classes: ['mago', 'feiticeiro', 'guerreiro', 'ladino'],
  },
  { id: 'fe', name: 'Escudo da Fé', text: '+2 na CA.' },
  { id: 'velocidade', name: 'Velocidade', text: '+2 na CA e o dobro do deslocamento.' },
];

function Active() {
  const { character, sheet, update, spend } = useDnd();
  const { active, concentration, used } = character;
  const rages = sheet.resources.find(({ id }) => id === 'furia')?.max ?? 0;
  const setConcentration = (value: string) =>
    update('campo concentracao', (now) => {
      now.concentration = value;
    });
  return (
    <Section title="Ligado agora">
      <div className="flex flex-wrap gap-1.5">
        {SWITCHES.filter(
          ({ classes }) => !classes || classes.some((id) => (sheet.classes[id] ?? 0) > 0),
        ).map(({ id, name, text }) => {
          const on = active.includes(id);
          return (
            <button
              key={id}
              type="button"
              className={`b s ${on ? 'sel' : ''}`}
              aria-pressed={on}
              title={text}
              disabled={id === 'furia' && !on && rages < UNLIMITED && (used.furia ?? 0) >= rages}
              onClick={() => {
                update(name, (now) => {
                  now.active = on ? active.filter((one) => one !== id) : [...active, id];
                  if (id === 'furia' && !on) {
                    now.used.furia = (now.used.furia ?? 0) + 1;
                    // Em fúria não se concentra.
                    now.concentration = '';
                  }
                });
                if (id === 'furia' && !on) spend('bonus');
              }}
            >
              {name}
            </button>
          );
        })}
      </div>
      <Labeled label="Concentração" className="mt-3">
        <span className="flex gap-2">
          <TextInput
            value={concentration}
            placeholder="Nenhuma magia"
            onChange={setConcentration}
          />
          {concentration && (
            <button type="button" className="b" onClick={() => setConcentration('')}>
              Encerrar
            </button>
          )}
        </span>
      </Labeled>
      {concentration && (
        <div className="mt-2">
          <Check
            name="Concentração"
            value={sheet.saves.con.value}
            disadvantage={sheet.disadvantage.saves}
            className="b s"
          >
            Resistência para manter {signed(sheet.saves.con.value)}
          </Check>
        </div>
      )}
    </Section>
  );
}

const BREAKS_CONCENTRATION = [
  'atordoado',
  'incapacitado',
  'inconsciente',
  'paralisado',
  'petrificado',
];
function Conditions() {
  const { character, update, open } = useDnd();
  const { conditions, exhaustion } = character;
  const setExhaustion = (value: number) =>
    update('Exaustão', (now) => {
      now.exhaustion = value;
    });
  return (
    <Section title="Condições">
      <div className="flex flex-wrap gap-1.5">
        {CONDITIONS.map(({ id, name, text }) => {
          const on = conditions.includes(id);
          return (
            <button
              key={id}
              type="button"
              className={`b s ${on ? 'sel' : ''}`}
              aria-pressed={on}
              title={text}
              onClick={() =>
                update('Condição', (now) => {
                  now.conditions = on
                    ? conditions.filter((one) => one !== id)
                    : [...conditions, id];
                  if (!on && BREAKS_CONCENTRATION.includes(id)) now.concentration = '';
                })
              }
            >
              {name}
            </button>
          );
        })}
      </div>
      {CONDITIONS.filter(({ id }) => conditions.includes(id)).map(({ id, name, text }) => (
        <p key={id} className="mt-2 text-[.97rem]">
          <b>{name}.</b> <span className="dim">{text}</span>
        </p>
      ))}
      <div className="row mt-3 flex items-center gap-2 pt-3">
        <b className="flex-1">Exaustão {exhaustion > 0 && `nível ${exhaustion}`}</b>
        <IconButton
          icon="menos"
          label="Diminuir exaustão"
          disabled={exhaustion < 1}
          onClick={() => setExhaustion(exhaustion - 1)}
        />
        <b className="fc w-5 text-center">{exhaustion}</b>
        <IconButton
          icon="mais"
          label="Aumentar exaustão"
          disabled={exhaustion >= 6}
          onClick={() => setExhaustion(exhaustion + 1)}
        />
      </div>
      {exhaustion > 0 && (
        <p className="dim text-[.95rem]">{EXHAUSTION.slice(1, exhaustion + 1).join(' ')}</p>
      )}
      <button
        type="button"
        className="lk ac mt-2"
        onClick={() =>
          open(
            <Window title="Condições">
              {CONDITIONS.map(({ id, name, text }) => (
                <p key={id} className="row py-2">
                  <b>{name}.</b> {text}
                </p>
              ))}
            </Window>,
          )
        }
      >
        Ver o que cada uma faz
      </button>
    </Section>
  );
}

function ResourceRow({ resource }: { resource: Resource }) {
  const { character, sheet, update } = useDnd();
  const { roll, on } = useRolls();
  const { id, name, max, rest, die, text, pool, own } = resource;
  const used = Math.min(max, character.used[id] ?? 0);
  const left = max - used;
  const set = (value: number) =>
    update('Recurso', (now) => {
      now.used[id] = Math.max(0, value);
    });
  return (
    <div className="row py-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <b>{name}</b>
          {text && <span className="dim text-[.92rem]"> {text}</span>}
        </div>
        <span
          className="tag"
          title={rest === 'curto' ? 'Volta em descanso curto ou longo' : 'Volta em descanso longo'}
        >
          {rest}
        </span>
        {own && (
          <IconButton
            icon="lixo"
            label={`Apagar ${name}`}
            onClick={() =>
              update('Recurso', (now) => {
                now.resources = now.resources.filter((one) => one.id !== id);
              })
            }
          />
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        {max >= UNLIMITED && !pool && !own ? (
          <span className="dim flex-1">sem limite</span>
        ) : pool || max > 8 ? (
          <div className="flex flex-1 items-center gap-1.5">
            <IconButton
              icon="menos"
              label={`Gastar 1 de ${name}`}
              disabled={left < 1}
              onClick={() => set(used + 1)}
            />
            <NumberInput
              value={left}
              max={max}
              aria-label={`${name}: quanto resta`}
              style={{ width: 64, textAlign: 'center', fontWeight: 700 }}
              onChange={(value) => set(max - value)}
            />
            <span className="dim">de {max}</span>
            <IconButton
              icon="mais"
              label={`Recuperar 1 de ${name}`}
              disabled={used < 1}
              onClick={() => set(used - 1)}
            />
          </div>
        ) : (
          <div className="flex-1">
            <Pips label={name} max={max} used={used} onChange={set} />
          </div>
        )}
        {die && on && (
          <button
            type="button"
            className="b s"
            disabled={left < 1}
            title="Gasta um uso e rola"
            aria-label={`${name}: rolar ${die}`}
            onClick={() => {
              set(used + 1);
              roll(
                name,
                die,
                id === 'folego'
                  ? {
                      then: (total) =>
                        update('Retomar o Fôlego', (now) => heal(now, sheet.hpMax, total)),
                    }
                  : {},
              );
            }}
          >
            {die}
          </button>
        )}
      </div>
    </div>
  );
}
export function Resources({ always = false }: { always?: boolean }) {
  const { sheet, open } = useDnd();
  if (sheet.resources.length === 0 && !always) return null;
  return (
    <Section
      title="Usos e recursos"
      end={
        <IconButton icon="mais" label="Criar um recurso" onClick={() => open(<NewResource />)} />
      }
    >
      {sheet.resources.length === 0 && <p className="dim">Nada com uso limitado ainda.</p>}
      {sheet.resources.map((resource) => (
        <ResourceRow key={resource.id} resource={resource} />
      ))}
    </Section>
  );
}
function NewResource() {
  const { update, close, newId } = useDnd();
  const [name, setName] = useState('');
  const [max, setMax] = useState(1);
  const [rest, setRest] = useState<Resource['rest']>('longo');
  return (
    <Window
      title="Criar um recurso"
      width={440}
      footer={
        <button
          type="button"
          className="b p"
          disabled={!name.trim()}
          onClick={() => {
            const id = `x${newId()}`;
            update('Recurso', (now) => {
              now.resources.push({ id, name: name.trim(), max, rest });
            });
            close();
          }}
        >
          Criar
        </button>
      }
    >
      <Labeled label="Nome" className="mb-3">
        <TextInput
          value={name}
          delay={0}
          maxLength={80}
          placeholder="Sorte do halfling"
          onChange={setName}
        />
      </Labeled>
      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Usos">
          <NumberInput value={max} min={1} max={500} onChange={setMax} />
        </Labeled>
        <Labeled label="Volta em">
          <Select
            value={rest}
            onChange={setRest}
            options={[
              ['longo', 'Descanso longo'],
              ['curto', 'Descanso curto'],
            ]}
          />
        </Labeled>
      </div>
    </Window>
  );
}

// ---------- Descansos ----------

export function ShortRestDialog() {
  const { character, sheet, update, close, say, library } = useDnd();
  const { roll } = useRolls();
  const { hpMax, hitDice, mods } = sheet;
  const natural = sheet.resources.some(({ id }) => id === 'recn');
  return (
    <Window
      title="Descanso curto"
      width={480}
      footer={
        <button
          type="button"
          className="b p"
          onClick={() => {
            update('Descanso curto', (now) => shortRest(now, sheet));
            say('Descanso curto feito');
            close();
          }}
        >
          Terminar o descanso
        </button>
      }
    >
      <p className="dim">
        Vida: {Math.min(character.hp, hpMax)} de {hpMax}. Gaste os Dados de Vida que quiser.
      </p>
      {hitDice.map(({ class: id, die, count }) => {
        const left = Math.max(0, count - (character.hitDice[id] ?? 0));
        return (
          <div key={id} className="flex items-center gap-3 py-2">
            <span className="flex-1">
              <b>{library.className(id)}</b>: {left} de {count}
            </span>
            <button
              type="button"
              className="b"
              disabled={left < 1 || character.hp >= hpMax}
              onClick={() => {
                update('Dado de Vida', (now) => {
                  now.hitDice[id] = (now.hitDice[id] ?? 0) + 1;
                });
                roll('Dado de Vida', hitDieText(die, mods.con), {
                  then: (total) => update('Dado de Vida', (now) => heal(now, hpMax, total)),
                });
              }}
            >
              Gastar 1d{die}
              {mods.con !== 0 && signed(mods.con)}
            </button>
          </div>
        );
      })}
      <p className="dim mt-2">
        Voltam os recursos marcados como curto{sheet.pact.count > 0 && ' e os espaços do pacto'}.
      </p>
      {(sheet.classes.mago || natural) && (
        <p className="mt-2">
          Recuperação {sheet.classes.mago ? 'Arcana' : 'Natural'}: na aba Magias, toque nos espaços
          gastos para recuperar.
        </p>
      )}
    </Window>
  );
}
export function LongRestDialog() {
  const { sheet, library, update, close, say } = useDnd();
  return (
    <Window
      title="Descanso longo"
      width={440}
      footer={
        <>
          <button type="button" className="b" onClick={close}>
            Cancelar
          </button>
          <button
            type="button"
            className="b p"
            onClick={() => {
              update('Descanso longo', (now) => longRest(now, sheet, library));
              say('Descanso longo feito');
              close();
            }}
          >
            Descansar
          </button>
        </>
      }
    >
      <p>
        Volta toda a vida, os espaços de magia, os recursos e metade dos Dados de Vida. A exaustão
        cai 1 nível.
      </p>
    </Window>
  );
}

export function CombatTab() {
  const { open } = useDnd();
  return (
    <div className="colunas">
      <div>
        <div className="flex gap-2">
          <button type="button" className="b flex-1" onClick={() => open(<ShortRestDialog />)}>
            <Icon name="fogueira" size={20} />
            Descanso curto
          </button>
          <button type="button" className="b flex-1" onClick={() => open(<LongRestDialog />)}>
            <Icon name="noite" size={20} />
            Descanso longo
          </button>
        </div>
        <Life full />
        <Active />
      </div>
      <div>
        <Attacks />
        <Conditions />
      </div>
      <div>
        <Resources always />
        <Companions />
      </div>
    </div>
  );
}
