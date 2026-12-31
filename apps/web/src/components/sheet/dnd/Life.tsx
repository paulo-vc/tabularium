import { useState } from 'react';
import { signed } from './book';
import { useDnd, useRolls } from './context';
import { Icon } from './icons';
import { NumberInput, Pips, Section } from './parts';
import { damage, heal } from './rules';

/** A barra de vida, com os pontos temporários por cima. */
export function LifeBar({
  value,
  max,
  temp = 0,
  className,
}: {
  value: number;
  max: number;
  temp?: number;
  className?: string;
}) {
  const part = (amount: number) => `scaleX(${max > 0 ? Math.min(1, amount / max) : 0})`;
  return (
    <div
      className={`vb ${className ?? ''}`}
      role="img"
      aria-label={`${value} de ${max} pontos de vida${temp ? ` e ${temp} temporários` : ''}`}
    >
      <div>
        <i style={{ transform: part(value) }} />
        {temp > 0 && <i className="t" style={{ transform: part(temp) }} />}
      </div>
      <span>
        {value} / {max}
        {temp > 0 && ` + ${temp}`}
      </span>
    </div>
  );
}

export function Life({ full = false }: { full?: boolean }) {
  const { character, sheet, update, say } = useDnd();
  const { check, on } = useRolls();
  const [amount, setAmount] = useState(0);
  const { hpMax } = sheet;
  const hp = Math.min(character.hp, hpMax);
  const { tempHp, concentration, deathFailures, deathSuccesses } = character;
  return (
    <Section title="Vida">
      <div className="flex items-center gap-3">
        <span className="ac">
          <Icon name="coracao" size={38} />
        </span>
        <LifeBar className="flex-1" value={hp} max={hpMax} temp={tempHp} />
      </div>
      <div className="mt-3 flex items-stretch gap-2">
        <button
          type="button"
          className="b flex-1"
          disabled={!amount}
          onClick={() => {
            if (concentration && hp + tempHp > amount) {
              const dc = Math.max(10, Math.floor(amount / 2));
              say(`Concentração em ${concentration}: Constituição CD ${dc}`);
            }
            update('Dano', (now) => damage(now, hpMax, amount));
            setAmount(0);
          }}
        >
          Dano
        </button>
        <NumberInput
          value={amount}
          onChange={setAmount}
          aria-label="Quantidade de dano ou cura"
          style={{ width: 84, textAlign: 'center', fontWeight: 700, fontSize: '1.15rem' }}
        />
        <button
          type="button"
          className="b flex-1"
          disabled={!amount}
          onClick={() => {
            update('Cura', (now) => heal(now, hpMax, amount));
            setAmount(0);
          }}
        >
          Cura
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2">
          <span className="dim">Temporários</span>
          <NumberInput
            value={tempHp}
            max={999}
            aria-label="PV temporários"
            style={{ width: 62, textAlign: 'center' }}
            onChange={(value) =>
              update('PV temporários', (now) => {
                now.tempHp = value;
              })
            }
          />
        </label>
        <span className="dim">
          Dados de Vida{' '}
          <b className="text-(--ink)">
            {sheet.hitDice
              .map(
                ({ class: id, count, die }) =>
                  `${Math.max(0, count - (character.hitDice[id] ?? 0))}/${count}d${die}`,
              )
              .join(', ') || 'nenhum'}
          </b>
        </span>
        <button
          type="button"
          className={`b s ${character.inspiration ? 'sel' : ''}`}
          aria-pressed={character.inspiration}
          title="Gaste para ter vantagem num d20"
          onClick={() =>
            update('Inspiração', (now) => {
              now.inspiration = !now.inspiration;
            })
          }
        >
          <Icon name="estrela" size={16} />
          Inspiração
        </button>
      </div>
      {hp === 0 && sheet.level > 0 && (
        <div className="row mt-3 pt-3">
          <div className="mb-2 flex items-center gap-2">
            <Icon name="caveira" size={24} />
            <b className="flex-1">
              {deathFailures >= 3
                ? 'Morto'
                : deathSuccesses >= 3
                  ? 'Estável, com 0 PV'
                  : 'Testes contra a morte'}
            </b>
            {on && deathFailures < 3 && deathSuccesses < 3 && (
              <button
                type="button"
                className="b s p"
                onClick={() =>
                  check('Teste contra a morte', 0, {
                    why: '10 ou mais é sucesso. 1 conta duas falhas, 20 volta com 1 PV.',
                  })
                }
              >
                Rolar
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="lab">Sucessos</span>
              <Pips
                label="Sucesso"
                max={3}
                used={3 - deathSuccesses}
                onChange={(used) =>
                  update('Morte', (now) => {
                    now.deathSuccesses = 3 - used;
                  })
                }
              />
            </div>
            <div>
              <span className="lab">Falhas</span>
              <Pips
                label="Falha"
                max={3}
                used={3 - deathFailures}
                onChange={(used) =>
                  update('Morte', (now) => {
                    now.deathFailures = 3 - used;
                  })
                }
              />
            </div>
          </div>
        </div>
      )}
      {full && sheet.resistances.length > 0 && (
        <p className="dim mt-3">
          Resistência a {sheet.resistances.join(', ')}. O dano cai pela metade.
        </p>
      )}
    </Section>
  );
}
export const hitDieText = (die: number, bonus: number) =>
  `1d${die}${bonus ? signed(bonus).replace('−', '-') : ''}`;
