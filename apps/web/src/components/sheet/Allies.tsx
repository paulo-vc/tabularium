import { BONUS_LIMIT, type Bonus } from '@tabula/domain';
import { useContext } from 'react';
import { BonusEditorContext } from './Bonuses';
import './allies.css';
import { ALLIES_MAX, AMOUNT_MAX, NEW_ALLY, type Ally, type AllyGives } from './ally';
import { formatNumber } from './format';
import { useDraft } from './use-draft';

function Draft({
  value,
  onChange,
  area = false,
  ...rest
}: {
  value: string;
  onChange: (value: string) => void;
  area?: boolean;
  'aria-label': string;
  placeholder: string;
  maxLength: number;
}) {
  const { draft, change, blur } = useDraft(value, onChange, 400);
  const field = {
    ...rest,
    value: draft,
    onBlur: blur,
    onChange: (event: { target: { value: string } }) => change(event.target.value),
  };
  return area ? <textarea rows={2} {...field} /> : <input {...field} />;
}

/** Os aliados de uma ficha. O bônus de quem está junto soma sozinho. */
export function AllyList({
  allies,
  gives,
  button,
  onAdd,
  onChange,
  onRemove,
}: {
  allies: readonly Ally[];
  gives: AllyGives;
  /** A classe dos botões da folha; ligado, quando o aliado está junto. */
  button: (on: boolean) => string;
  onAdd: () => void;
  onChange: (id: string, changes: Partial<Ally>) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="grid gap-3">
      {allies.length === 0 && (
        <p>
          Gente que ajuda o personagem. O bônus que o Mestre der soma sozinho enquanto a pessoa
          estiver junto.
        </p>
      )}
      {allies.length > 0 && (
        <div className="aliados">
          {allies.map((ally) => {
            const name = ally.name || 'aliado';
            return (
              <article key={ally.id} aria-label={name} data-longe={!ally.near}>
                <div className="linha">
                  <Draft
                    aria-label="Nome do aliado"
                    placeholder="Nome"
                    maxLength={80}
                    value={ally.name}
                    onChange={(next) => onChange(ally.id, { name: next })}
                  />
                  <button
                    type="button"
                    className={button(ally.near)}
                    aria-pressed={ally.near}
                    aria-label={`${name} está junto`}
                    onClick={() => onChange(ally.id, { near: !ally.near })}
                  >
                    {ally.near ? 'Está junto' : 'Longe'}
                  </button>
                  <button
                    type="button"
                    className={button(false)}
                    aria-label={`Remover ${name}`}
                    onClick={() => onRemove(ally.id)}
                  >
                    ×
                  </button>
                </div>
                <div className="linha">
                  <select
                    aria-label={`Em que ${name} ajuda`}
                    value={ally.gives}
                    onChange={(event) => onChange(ally.id, { gives: event.target.value })}
                  >
                    <option value="">Nada na conta</option>
                    {gives.map(([title, options]) => (
                      <optgroup key={title} label={title}>
                        {options.map(([id, label]) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {ally.gives && (
                    <span className="conta" role="group" aria-label={`Bônus de ${name}`}>
                      <button
                        type="button"
                        className={button(false)}
                        aria-label={`Menos bônus de ${name}`}
                        disabled={ally.amount <= -AMOUNT_MAX}
                        onClick={() => onChange(ally.id, { amount: ally.amount - 1 })}
                      >
                        −
                      </button>
                      <b>{formatNumber(ally.amount, true)}</b>
                      <button
                        type="button"
                        className={button(false)}
                        aria-label={`Mais bônus de ${name}`}
                        disabled={ally.amount >= AMOUNT_MAX}
                        onClick={() => onChange(ally.id, { amount: ally.amount + 1 })}
                      >
                        +
                      </button>
                    </span>
                  )}
                </div>
                <Draft
                  area
                  aria-label={`Quem é ${name}`}
                  placeholder="Quem é, o que quer em troca"
                  maxLength={600}
                  value={ally.text}
                  onChange={(next) => onChange(ally.id, { text: next })}
                />
              </article>
            );
          })}
        </div>
      )}
      <button
        type="button"
        className={`${button(false)} justify-self-start`}
        disabled={allies.length >= ALLIES_MAX}
        onClick={onAdd}
      >
        Somar um aliado
      </button>
    </div>
  );
}

const allyOf = ({ id, name, active, targets, ally }: Bonus): Ally[] =>
  ally
    ? [
        {
          id,
          name: name === UNNAMED ? '' : name,
          text: ally.text,
          gives: ally.gives,
          amount: targets[0]?.value ?? 1,
          near: active,
        },
      ]
    : [];
const UNNAMED = 'Aliado';
/** O aliado entra na conta pelos bônus que o app já soma a qualquer ficha. */
const bonusOf = ({ id, name, text, gives, amount, near }: Ally): Bonus => ({
  id,
  name: name.trim() || UNNAMED,
  kind: 'outro',
  active: near,
  targets: [{ fieldId: gives || 'aliado', value: amount }],
  ally: { text, gives },
});

/** Os aliados das fichas que usam os bônus do app. */
export function BonusAllies({
  gives,
  button,
}: {
  gives: AllyGives;
  button: (on: boolean) => string;
}) {
  const editor = useContext(BonusEditorContext);
  if (!editor) return null;
  const { bonuses, onChange, newId } = editor;
  return (
    <AllyList
      allies={bonuses.flatMap(allyOf)}
      gives={gives}
      button={button}
      onAdd={() => {
        if (bonuses.length < BONUS_LIMIT) {
          onChange([...bonuses, bonusOf({ ...NEW_ALLY, id: newId() })]);
        }
      }}
      onChange={(id, changes) =>
        onChange(
          bonuses.map((bonus) => {
            const [ally] = bonus.id === id ? allyOf(bonus) : [];
            return ally ? bonusOf({ ...ally, ...changes }) : bonus;
          }),
        )
      }
      onRemove={(id) => onChange(bonuses.filter((bonus) => bonus.id !== id))}
    />
  );
}
