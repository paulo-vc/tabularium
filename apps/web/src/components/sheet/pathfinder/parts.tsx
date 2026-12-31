import { useId, useState, type ReactNode } from 'react';
import { formatNumber } from '../format';
import { useDraft } from '../use-draft';
import { Icon, Medal, type IconName } from './icons';
import { RANK_NAMES, RANKS, type Rank } from './rules';
import './pathfinder.css';

/** Uma parte da página: título, e o que se faz nela ao lado. */
export const Section = ({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) => (
  <section aria-label={title}>
    <div className="h2row">
      <h2 className="h2">{title}</h2>
      {actions}
    </div>
    {children}
  </section>
);

/** O número grande da folha: um toque e ele vira campo. */
export function Num({
  label,
  value,
  min = 0,
  max = 9999,
  signed = false,
  width = 3,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  signed?: boolean;
  /** Largura do campo, em algarismos. */
  width?: number;
  onChange: (value: number) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  const finish = () => {
    if (text !== null && /^[+-]?\d{1,4}$/.test(text.trim())) {
      const next = Math.max(min, Math.min(max, Number(text)));
      if (next !== value) onChange(next);
    }
    setText(null);
  };
  if (text === null) {
    return (
      <button
        type="button"
        className="num"
        aria-label={`${label}: ${value}. Editar`}
        onClick={() => setText(String(value))}
      >
        {formatNumber(value, signed)}
      </button>
    );
  }
  return (
    <input
      autoFocus
      inputMode={min < 0 ? 'text' : 'numeric'}
      className="num"
      aria-label={label}
      style={{ width: `${width}ch` }}
      value={text}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setText(event.target.value)}
      onBlur={finish}
      onKeyDown={(event) => {
        if (event.key === 'Enter') finish();
        if (event.key === 'Escape') setText(null);
      }}
    />
  );
}

/** Menos, valor, mais. */
export function Stepper({
  label,
  value,
  min = 0,
  max = 99,
  hideLabel = false,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  hideLabel?: boolean;
  onChange: (value: number) => void;
}) {
  const buttons = (
    <span className="passos" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`${label}: menos`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <b>{formatNumber(value)}</b>
      <button
        type="button"
        aria-label={`${label}: mais`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </span>
  );
  if (hideLabel) return buttons;
  return (
    <div>
      <span aria-hidden>{label}</span>
      {buttons}
    </div>
  );
}

/** Marcas que se acendem com um toque; tocar na última acesa a apaga. */
export const Dots = ({
  label,
  value,
  max,
  diamonds = false,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  /** Losangos, para espaços de magia e foco. */
  diamonds?: boolean;
  onChange: (value: number) => void;
}) => (
  <div
    className={diamonds ? 'losangos' : 'dots'}
    role="group"
    aria-label={`${label}: ${value} de ${max}`}
  >
    {Array.from({ length: Math.max(0, max) }, (_, index) => (
      <button
        key={index}
        type="button"
        className={diamonds ? undefined : 'dot'}
        aria-pressed={index < value}
        aria-label={`${label}: ${index + 1}`}
        onClick={() => onChange(value === index + 1 ? index : index + 1)}
      >
        {!diamonds && <i />}
      </button>
    ))}
  </div>
);

/** T E M L: o grau aceso; tocar nele de novo tira a proficiência. */
export const Ranks = ({
  label,
  rank,
  onChange,
}: {
  label: string;
  rank: Rank;
  onChange: (rank: (typeof RANKS)[number]) => void;
}) => (
  <div className="rp" role="group" aria-label={`${label}: ${RANK_NAMES[rank]}`}>
    {([1, 2, 3, 4] as const).map((one) => (
      <button
        key={one}
        type="button"
        className={one <= rank ? 'on' : undefined}
        aria-pressed={one === rank}
        aria-label={`${label}: ${RANK_NAMES[one]}`}
        title={RANK_NAMES[one]}
        onClick={() => onChange(RANKS[one === rank ? 0 : one])}
      >
        {RANK_NAMES[one][0]}
      </button>
    ))}
  </div>
);

/** Campo de texto da folha: grava ao parar de digitar. */
export function Field({
  label,
  value,
  rows,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  /** Com linhas, vira um texto longo. */
  rows?: number | undefined;
  placeholder?: string | undefined;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const draft = useDraft(value, onChange, 400);
  const props = {
    id,
    placeholder,
    value: draft.draft,
    onBlur: draft.blur,
    onChange: (event: { target: { value: string } }) => draft.change(event.target.value),
  };
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      {rows ? (
        <textarea rows={rows} maxLength={10_000} {...props} />
      ) : (
        <input maxLength={200} {...props} />
      )}
    </div>
  );
}

/** Uma escolha da progressão: o medalhão, o que foi escolhido e o caminho para trocar. */
export const Slot = ({
  icon,
  label,
  value,
  text,
  onClick,
}: {
  icon: IconName;
  label: string;
  value: string;
  text?: string | undefined;
  onClick: () => void;
}) => (
  <button type="button" className="slot" data-cheio={value !== ''} onClick={onClick}>
    <Medal name={icon} filled={value !== ''} />
    <span>
      <small>{label}</small>
      <b>{value || 'Não selecionado'}</b>
      {text && <em>{text}</em>}
    </span>
    <span>
      <Icon name="abrir" size={16} />
    </span>
  </button>
);

const SHIELD = 'M41 2 78 11v35c0 24-17 39-37 47C21 85 4 70 4 46V11Z';
/** O escudo da CA e o do nível. */
export const Shield = ({ solid = false }: { solid?: boolean }) => (
  <svg aria-hidden viewBox="0 0 82 95">
    <path
      d={SHIELD}
      fill={solid ? 'var(--accent)' : 'var(--field)'}
      stroke="var(--accent)"
      strokeWidth="2.5"
    />
    <path
      d="M41 9 71 16v30c0 19-13 32-30 39C24 78 11 65 11 46V16Z"
      fill="none"
      stroke={solid ? 'var(--accent-ink)' : 'var(--accent)'}
      strokeWidth="1"
      opacity=".5"
    />
  </svg>
);
