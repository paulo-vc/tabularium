import { useState } from 'react';
import { CRIMES, LEVELS, money } from './book';
import { ALLIES_MAX } from './character';
import { useSac } from './context';
import { Block, Dots, Fold, Line, NumberInput, Pick, Stepper, TextInput } from './parts';
import { ALLY_GIVES, isDone, isLocked, isRedeemed, type Ally, type OwnTrail } from './rules';
import { LevelStepper, xpText } from './Who';

export function PersonPage() {
  const { character, sheet, update } = useSac();
  const { xp, ownLevel } = character;
  return (
    <div className="duo">
      <Block title={`Nível ${sheet.level}`}>
        <p className="mu">{xpText(xp, sheet.level, ownLevel > 0)}</p>
        <Line label="Nível">
          <span className="grid justify-items-end">
            <LevelStepper />
          </span>
        </Line>
        <Line label="XP">
          <Stepper
            label="XP"
            value={xp}
            max={999}
            onChange={(value) =>
              update('XP', (now) => {
                now.xp = value;
              })
            }
          />
        </Line>
        <Line label="Antecedentes extras">
          <Stepper
            label="pontos extras de Antecedente"
            value={character.extraBackgrounds}
            max={40}
            onChange={(value) =>
              update('Antecedentes extras', (now) => {
                now.extraBackgrounds = value;
              })
            }
          />
        </Line>
      </Block>
      <Block title="Bônus e ônus">
        {(
          [
            ['acao', 'Ação de Combate'],
            ['movimento', 'Movimento'],
            ['defesa', 'Defesa'],
          ] as const
        ).map(([id, name]) => (
          <Line key={id} label={name}>
            <Stepper
              label={`bônus de ${name}`}
              value={character.bonus[id]}
              min={-9}
              max={9}
              onChange={(value) =>
                update(name, (now) => {
                  now.bonus[id] = value;
                })
              }
            />
          </Line>
        ))}
        <Line label="Recompensa pela cabeça">
          <NumberInput
            label="Recompensa pela cabeça"
            className="!w-[148px] text-center"
            value={character.bounty}
            onChange={(value) =>
              update('Recompensa', (now) => {
                now.bounty = value;
              })
            }
          />
        </Line>
        <Fold title="Somar um crime à recompensa">
          <div className="lst">
            {CRIMES.map(([name, price]) => (
              <button
                key={name}
                type="button"
                onClick={() =>
                  update('Recompensa', (now) => {
                    now.bounty += price;
                  })
                }
              >
                <span>{name}</span>
                <i />
                <b>{money(price)}</b>
              </button>
            ))}
          </div>
        </Fold>
      </Block>
      <Block title="Redenção" className="all">
        <TrailPicker />
        <TextInput
          area
          className="mt-2.5"
          aria-label="Anotações da Redenção"
          placeholder="Nomes, lugares e o que mais importa nessa história"
          value={character.trailNotes}
          onChange={(value) =>
            update('campo redenção', (now) => {
              now.trailNotes = value;
            })
          }
        />
      </Block>
      <Allies />
      <SessionEnd />
      <Block title="Tabela de níveis">
        <ol className="nvs">
          {LEVELS.map(([from, text], index) => (
            <li
              key={from}
              className={`${index < sheet.level ? 'f' : ''} ${index === Math.min(6, sheet.level) - 1 ? 'z' : ''}`}
            >
              <b>{index + 1}</b>
              <span>{from} XP</span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </Block>
    </div>
  );
}

/** Quem anda junto com o personagem: o que oferece entra na conta enquanto está perto. */
function Allies() {
  const { character, update, newId } = useSac();
  const { allies } = character;
  const change = (label: string, id: string, edit: Partial<Ally>) =>
    update(label, (now) => {
      const one = now.allies.find((ally) => ally.id === id);
      if (one) Object.assign(one, edit);
    });
  return (
    <Block
      title="Aliados"
      className="all"
      end={
        <button
          type="button"
          className="bt"
          disabled={allies.length >= ALLIES_MAX}
          onClick={() =>
            update('Aliado', (now) => {
              now.allies.push({
                id: newId(),
                name: '',
                text: '',
                gives: '',
                amount: 1,
                near: true,
              });
            })
          }
        >
          Somar um aliado
        </button>
      }
    >
      {allies.length === 0 && (
        <p className="mu">
          Gente que ajuda o personagem. O bônus que o Juiz der soma sozinho enquanto a pessoa
          estiver junto.
        </p>
      )}
      <div className="alds">
        {allies.map((ally) => {
          const name = ally.name || 'aliado';
          return (
            <article key={ally.id} aria-label={name}>
              <header>
                <TextInput
                  className="letra"
                  aria-label="Nome do aliado"
                  placeholder="Nome"
                  maxLength={80}
                  value={ally.name}
                  onChange={(next) => change(`campo ${ally.id}`, ally.id, { name: next })}
                />
                <button
                  type="button"
                  className={`bt ${ally.near ? 'on' : ''}`}
                  aria-pressed={ally.near}
                  aria-label={`${name} está junto`}
                  onClick={() => change('Aliado', ally.id, { near: !ally.near })}
                >
                  {ally.near ? 'Está junto' : 'Longe'}
                </button>
                <button
                  type="button"
                  className="x"
                  aria-label={`Remover ${name}`}
                  onClick={() =>
                    update(`Remover ${name}`, (now) => {
                      now.allies = now.allies.filter(({ id }) => id !== ally.id);
                    })
                  }
                >
                  ×
                </button>
              </header>
              <div className="flex gap-2">
                <Pick
                  label={`Em que ${name} ajuda`}
                  value={ally.gives}
                  options={ALLY_GIVES}
                  onChange={(gives) => change('Aliado', ally.id, { gives })}
                />
                {ally.gives && (
                  <Stepper
                    className="mini"
                    label={`bônus de ${name}`}
                    value={ally.amount}
                    min={-3}
                    max={3}
                    onChange={(amount) => change('Aliado', ally.id, { amount })}
                  />
                )}
              </div>
              <TextInput
                area
                rows={2}
                aria-label={`O que ${name} oferece`}
                placeholder="O que oferece e o que cobra"
                maxLength={300}
                value={ally.text}
                onChange={(next) => change(`campo texto ${ally.id}`, ally.id, { text: next })}
              />
            </article>
          );
        })}
      </div>
    </Block>
  );
}

const QUESTIONS = [
  'Chegou vivo ao fim da sessão?',
  'Tem mais dinheiro que no começo?',
  'Ajudou o bando de alguma forma?',
  'Resolveu o problema de alguém?',
  'Terminou com Carta de Sina?',
];
function SessionEnd() {
  const { character, sheet, update, say } = useSac();
  const [answers, setAnswers] = useState<readonly number[]>([]);
  const kept = character.sina > 0 ? [4] : [];
  const yes = new Set([...answers, ...kept]);
  return (
    <Block title="Fim da sessão">
      <div className="xpq">
        {QUESTIONS.map((question, index) => (
          <label key={question}>
            <input
              type="checkbox"
              checked={yes.has(index)}
              onChange={() =>
                setAnswers(
                  answers.includes(index)
                    ? answers.filter((one) => one !== index)
                    : [...answers, index],
                )
              }
            />
            {question}
          </label>
        ))}
      </div>
      <button
        type="button"
        className="bt mt-2"
        onClick={() => {
          if (yes.size === 0) {
            say('Marque pelo menos um sim.');
            return;
          }
          const xp = character.xp + yes.size;
          const next = LEVELS.filter(([from]) => xp >= from).length;
          update('Fim da sessão', (now) => {
            now.xp = xp;
            now.sina = 0;
          });
          setAnswers([]);
          say(
            !character.ownLevel && next > sheet.level
              ? `+${yes.size} XP. Subiu para o nível ${next}!`
              : `+${yes.size} XP.`,
          );
        }}
      >
        Somar XP
      </button>
    </Block>
  );
}

const REWARD = '+1 Habilidade, +2 de Vida e uma carta a mais na Iniciativa';

/** A trilha de Redenção: escolher, seguir passo a passo ou escrever a própria. */
export function TrailPicker() {
  const { character, library, update } = useSac();
  const { trail } = character;
  const start = (next: OwnTrail) =>
    update('Trilha', (now) => {
      now.trail = next;
    });
  if (trail) return <TrailSteps trail={trail} />;
  return (
    <>
      <p className="mu">
        Escolha a sina que ele carrega. Completar a trilha dá {REWARD.toLowerCase()}.
      </p>
      <div className="trs">
        <button
          type="button"
          className="own"
          onClick={() =>
            start({
              ref: '',
              name: '',
              motto: '',
              steps: Array.from({ length: 4 }, () => ({ text: '', times: 1, done: 0 })),
            })
          }
        >
          <b>Criar a minha própria</b>
          <span>
            Dê nome, escreva os passos e escolha quantos são. Uma boa trilha tem um problema,
            encrenca para a gangue, um sacrifício, alguém que ajuda mas cobra, e um fim.
          </span>
        </button>
        {library.trails.map(({ id, name, motto, steps }) => (
          <button
            key={id}
            type="button"
            onClick={() =>
              start({ ref: id, name, motto, steps: steps.map((step) => ({ ...step, done: 0 })) })
            }
          >
            <b>{name}</b>
            <span>{motto}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function TrailSteps({ trail }: { trail: OwnTrail }) {
  const { character, update, say, ask } = useSac();
  const { steps } = trail;
  const own = !trail.ref;
  const done = steps.filter(isDone).length;
  const change = (label: string, edit: (now: OwnTrail) => void) =>
    update(label, (now) => {
      if (now.trail) edit(now.trail);
    });
  const mark = (index: number, value: number) => {
    const before = isRedeemed(character);
    const step = steps[index];
    if (!step) return;
    const next = structuredClone(trail);
    next.steps[index] = { ...step, done: value };
    change('Passo', (now) => {
      now.steps = next.steps;
    });
    if (!isDone(step) && value >= step.times) {
      say(
        !before && isRedeemed({ ...character, trail: next })
          ? 'Redenção alcançada!'
          : 'Passo cumprido. Vale pedir uma Sina ao Juiz.',
      );
    }
  };
  return (
    <>
      <div className="sub">
        {own ? <span>Trilha própria</span> : <h3 className="!text-[32px]">{trail.name}</h3>}
        <span>
          {done} de {steps.length} passos
        </span>
      </div>
      {own ? (
        <div className="grid gap-[7px]">
          <TextInput
            aria-label="Nome da Redenção"
            placeholder="Nome da Redenção"
            value={trail.name}
            onChange={(value) =>
              change('campo trilha', (now) => {
                now.name = value;
              })
            }
          />
          <TextInput
            area
            rows={2}
            aria-label="O que move o personagem"
            placeholder="O que ele fez, ou o que fizeram com ele?"
            value={trail.motto}
            onChange={(value) =>
              change('campo mote', (now) => {
                now.motto = value;
              })
            }
          />
        </div>
      ) : (
        <p className="mu">{trail.motto}</p>
      )}
      <ol className="pss">
        {steps.map((step, index) => {
          const locked = isLocked(trail, index);
          return (
            <li key={index} className={isDone(step) ? 'f' : locked ? 'tr' : ''}>
              <b>{index + 1}</b>
              {own || step.own ? (
                <TextInput
                  aria-label={`Passo ${index + 1}`}
                  placeholder={
                    index === steps.length - 1 ? 'Como tudo termina?' : 'Escreva o passo'
                  }
                  value={step.text}
                  onChange={(value) =>
                    change(`campo passo ${index + 1}`, (now) => {
                      const one = now.steps[index];
                      if (one) one.text = value;
                    })
                  }
                />
              ) : (
                <span>{step.text}</span>
              )}
              <Dots
                className="ds"
                label={`Passo ${index + 1}`}
                value={step.done}
                total={step.times}
                disabled={locked}
                onChange={(value) => mark(index, value)}
              />
              {own && (
                <div className="ctl">
                  <span className="flex items-center gap-1.5">
                    Vezes
                    <Stepper
                      className="mini"
                      label={`vezes do passo ${index + 1}`}
                      value={step.times}
                      min={1}
                      max={5}
                      onChange={(times) =>
                        change('Vezes', (now) => {
                          const one = now.steps[index];
                          if (one) Object.assign(one, { times, done: Math.min(one.done, times) });
                        })
                      }
                    />
                  </span>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      className="lk"
                      onClick={() =>
                        change('Tirar passo', (now) => {
                          now.steps.splice(index, 1);
                        })
                      }
                    >
                      Tirar passo
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {isRedeemed(character) && (
        <p className="fim">Redenção alcançada. {REWARD} já estão na ficha.</p>
      )}
      <div className="acs">
        {steps.length < 12 && (
          <button
            type="button"
            className="bt"
            onClick={() =>
              change('Somar passo', (now) => {
                now.steps.splice(own ? now.steps.length : -1, 0, {
                  text: '',
                  times: 1,
                  done: 0,
                  own: true,
                });
              })
            }
          >
            Somar um passo
          </button>
        )}
        {!own && steps.some((step) => step.own) && (
          <button
            type="button"
            className="bt"
            onClick={() =>
              change('Tirar passo', (now) => {
                now.steps.splice(
                  now.steps.findLastIndex((step) => step.own),
                  1,
                );
              })
            }
          >
            Tirar o passo somado
          </button>
        )}
        {!own && (
          <button
            type="button"
            className="bt"
            onClick={() =>
              change('Editar trilha', (now) => {
                now.ref = '';
              })
            }
          >
            Editar do meu jeito
          </button>
        )}
        <button
          type="button"
          className="bt"
          onClick={() =>
            void ask({
              title: 'Trocar de trilha?',
              message: 'O progresso desta trilha se perde. Dá para desfazer logo depois.',
              confirm: 'Trocar',
            }).then((yes) => {
              if (yes)
                update('Trilha', (now) => {
                  now.trail = null;
                });
            })
          }
        >
          Trocar de trilha
        </button>
      </div>
    </>
  );
}
