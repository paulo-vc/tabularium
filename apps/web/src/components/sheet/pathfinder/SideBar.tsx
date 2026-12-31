import type { DerivedValues, SheetValues } from '@tabula/domain';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { formatNumber } from '../format';
import { Icon } from './icons';
import { Dots, Field, Num, Ranks, Shield } from './parts';
import {
  computedOf,
  CONDITIONS,
  conditionValue,
  currentOf,
  hasCondition,
  levelOf,
  maxOf,
  numberOf,
  rankOf,
  setValued,
  textOf,
  toggleCondition,
  VALUED_CONDITIONS,
  type Changes,
} from './rules';

export type LifeChange = 'dano' | 'critico' | 'cura' | 'temporario';
export const SAVES = [
  ['fortitude', 'Fortitude'],
  ['reflexos', 'Reflexos'],
  ['vontade', 'Vontade'],
  ['percepcao', 'Percepção'],
] as const;
export const speedOf = (values: SheetValues) =>
  Math.max(1.5, numberOf(values, 'deslocamento') - numberOf(values, 'pen_deslocamento'));

function moodOf(life: number, max: number, dead: boolean) {
  if (dead) return 'Morto';
  if (life <= 0) return 'Caído';
  if (life >= max) return 'Inteiro';
  if (life > max / 2) return 'De pé';
  return life > max / 4 ? 'Machucado' : 'Por um fio';
}

/** A coluna presa à página: vida, defesas e condições, à vista em todas as abas. */
export function SideBar({
  values,
  derived,
  portrait,
  said,
  apply,
  onLife,
  onCheck,
  onRecover,
  onRest,
  onRaise,
}: {
  values: SheetValues;
  derived: DerivedValues;
  portrait: ReactNode;
  /** O que o último dano, cura ou descanso fez. */
  said: string;
  apply: (changes: Changes) => void;
  onLife: (kind: LifeChange, amount: number) => void;
  onCheck: (label: string, bonus: number) => void;
  onRecover: () => void;
  onRest: () => void;
  /** Erguer ou baixar o escudo. */
  onRaise: () => void;
}) {
  const [text, setText] = useState('');
  const [critical, setCritical] = useState(false);
  const [more, setMore] = useState(false);
  const life = currentOf(values, 'pv');
  const max = maxOf(derived, 'pv');
  const temporary = numberOf(values, 'pv_temp');
  const dying = currentOf(values, 'moribundo');
  const wounded = numberOf(values, 'ferido');
  const deadAt = maxOf(derived, 'moribundo');
  const dead = dying >= deadAt && deadAt > 0;
  const down = life <= 0;
  const amount = /^\d{1,4}$/.test(text.trim()) ? Number(text) : 0;
  const calc = (id: string) => computedOf(derived, id);
  const share = max > 0 ? Math.min(1, life / max) : 0;
  const change = (kind: LifeChange) => {
    onLife(kind, amount);
    setText('');
    setCritical(false);
  };
  // O sistema já vem com +2 escrito: escudo mesmo tem dureza ou PV.
  const shield =
    numberOf(values, 'escudo_dureza') > 0 || currentOf(values, 'escudo_pv') > 0
      ? numberOf(values, 'escudo_ca')
      : 0;
  const raised = values.escudo_erguido === true;
  const shieldMax = maxOf(derived, 'escudo_pv');
  const resistances = textOf(values, 'resistencias_dano');
  const active = [
    ...VALUED_CONDITIONS.map((one) => ({ ...one, value: conditionValue(values, one.id) })),
    ...CONDITIONS.map((one) => ({ ...one, value: hasCondition(values, one.id) ? -1 : 0 })),
  ].filter(({ value }) => value !== 0);
  const isValued = (id: string) => VALUED_CONDITIONS.some((one) => one.id === id);

  return (
    <aside className="side" aria-label="Vida, defesas e condições">
      <div className="sb-id">
        {portrait}
        <div>
          <b>{moodOf(life, max, dead)}</b>
          <small>
            {textOf(values, 'classe') || 'Sem classe'}, nível {levelOf(values)}
          </small>
        </div>
        <button type="button" className="side-btn" onClick={onRest}>
          Descansar
        </button>
      </div>

      <div className={`hpx${share <= 0.25 ? ' low' : share <= 0.5 ? ' mid' : ''}`}>
        <div className="hpn">
          <Num
            label="Pontos de Vida"
            value={life}
            max={max}
            onChange={(current) => apply({ pv: { current } })}
          />
          <small>de {max} PV</small>
          {temporary > 0 && <span className="tp">+{temporary} temporários</span>}
        </div>
        <div className="hpb">
          <i style={{ '--pct': `${share * 100}%` } as CSSProperties} />
        </div>
        <form
          className="hpq"
          onSubmit={(event) => {
            event.preventDefault();
            if (amount > 0) change(critical ? 'critico' : 'dano');
          }}
        >
          <div className="hpi">
            <button
              type="button"
              aria-label="Diminuir a quantidade"
              onClick={() => setText(amount > 1 ? String(amount - 1) : '')}
            >
              −
            </button>
            <input
              inputMode="numeric"
              aria-label="Quantidade"
              placeholder="0"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <button
              type="button"
              aria-label="Aumentar a quantidade"
              onClick={() => setText(String(amount + 1))}
            >
              +
            </button>
            {[5, 10].map((step) => (
              <button key={step} type="button" onClick={() => setText(String(amount + step))}>
                +{step}
              </button>
            ))}
          </div>
          <div className="hpa">
            <button type="submit" className="dm_" disabled={amount === 0}>
              Dano
            </button>
            <button
              type="button"
              className="he_"
              disabled={amount === 0}
              onClick={() => change('cura')}
            >
              Cura
            </button>
            <button type="button" disabled={amount === 0} onClick={() => change('temporario')}>
              Temporário
            </button>
          </div>
          {amount > 0 && (
            <div className="hpo">
              <label>
                <input
                  type="checkbox"
                  checked={critical}
                  onChange={(event) => setCritical(event.target.checked)}
                />
                O dano veio de um crítico
              </label>
            </div>
          )}
        </form>
        <p className="said" role="status">
          {said}
        </p>
        {(down || dying > 0 || wounded > 0 || more) && (
          <div className="death">
            {dead && <p className="side-dead">Morto. Um ponto heroico ainda evita, se houver.</p>}
            <div className="side-row">
              Moribundo
              <Dots
                label="Moribundo"
                value={dying}
                max={deadAt}
                onChange={(current) => apply({ moribundo: { current } })}
              />
            </div>
            <div className="side-row">
              Ferido
              <Dots
                label="Ferido"
                value={wounded}
                max={3}
                onChange={(ferido) => apply({ ferido })}
              />
            </div>
            {dying > 0 && !dead && (
              <button type="button" className="side-btn" onClick={onRecover}>
                Teste de recuperação, CD {10 + dying}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="sb-def">
        <div className="shield">
          <Shield />
          <div>
            <span className="num">{calc('ca')}</span>
            <small>CA</small>
          </div>
        </div>
        <dl>
          <div>
            <dt>Deslocamento</dt>
            <dd>{formatNumber(speedOf(values))} m</dd>
          </div>
          <div>
            <dt>CD de classe</dt>
            <dd>{calc('cd_classe')}</dd>
          </div>
          {rankOf(values, 'magia') > 0 && (
            <div>
              <dt>CD de magia</dt>
              <dd>{calc('cd_magia')}</dd>
            </div>
          )}
        </dl>
      </div>
      {shield > 0 && (
        <div className="esc">
          <div>
            <b>Escudo +{shield}</b>
            <button type="button" className="side-btn" aria-pressed={raised} onClick={onRaise}>
              {raised ? 'Erguido' : 'Erguer'}
            </button>
          </div>
          <div className="eb">
            <i
              style={{
                width: `${shieldMax > 0 ? Math.min(100, (currentOf(values, 'escudo_pv') / shieldMax) * 100) : 100}%`,
              }}
            />
          </div>
          <small>
            <Num
              label="PV do escudo"
              value={currentOf(values, 'escudo_pv')}
              max={shieldMax || 999}
              onChange={(current) =>
                apply({
                  escudo_pv: { ...(values.escudo_pv as { current: number } | undefined), current },
                })
              }
            />{' '}
            PV, dureza {numberOf(values, 'escudo_dureza')}
          </small>
        </div>
      )}

      <div className="g4">
        {SAVES.map(([id, label]) => (
          <div key={id} className="st4">
            <button
              type="button"
              aria-label={`${label}, ${formatNumber(calc(id), true)}. Rolar`}
              onClick={() => onCheck(label, calc(id))}
            >
              <span>
                <Icon name={id} size={15} />
                {label}
              </span>
              <b>{formatNumber(calc(id), true)}</b>
            </button>
            <Ranks
              label={label}
              rank={rankOf(values, id)}
              onChange={(rank) => apply({ [`prof_${id}`]: rank })}
            />
          </div>
        ))}
      </div>

      <div className="sb-c">
        {active.map(({ id, name, text: what, value }) => (
          <span key={id} className="cx" title={what}>
            {name}
            {value > 0 && ` ${value}`}
            {value > 0 && (
              <button
                type="button"
                aria-label={`${name}: menos`}
                onClick={() => apply(setValued(values, id, value - 1))}
              >
                −
              </button>
            )}
            <button
              type="button"
              aria-label={value > 0 ? `${name}: mais` : `Tirar ${name}`}
              disabled={value >= 4}
              onClick={() =>
                apply(value > 0 ? setValued(values, id, value + 1) : toggleCondition(values, id))
              }
            >
              {value > 0 ? '+' : '×'}
            </button>
          </span>
        ))}
        <select
          aria-label="Pôr condição"
          value=""
          onChange={(event) => {
            const id = event.target.value;
            if (id) apply(isValued(id) ? setValued(values, id, 1) : toggleCondition(values, id));
          }}
        >
          <option value="">+ Condição</option>
          {[...VALUED_CONDITIONS, ...CONDITIONS]
            .filter(({ id }) => !active.some((one) => one.id === id))
            .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
            .map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </select>
        {!more && (
          <button type="button" className="cadd" onClick={() => setMore(true)}>
            + Ferido, resistência
          </button>
        )}
      </div>
      {(more || resistances) && (
        <div className="deff">
          <Field
            label="Resistências, fraquezas e imunidades"
            value={resistances}
            onChange={(next) => apply({ resistencias_dano: next })}
          />
        </div>
      )}
    </aside>
  );
}
