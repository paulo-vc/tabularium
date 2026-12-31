import { Dialog as DialogPrimitive } from 'radix-ui';
import { Fragment, useContext, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useDraft } from '../use-draft';
import { cardName, suitOf, valueOf, type Ability } from './book';
import { SacContext } from './context';
import { art, lookOf } from './look';

/** As peças da folha: papel rasgado, círculos, cartas, janelas e campos. */

export const Paper = ({
  dark = false,
  label,
  className,
  children,
}: {
  /** Tinta preta em vez de papel. */
  dark?: boolean;
  label?: string;
  className?: string;
  children: ReactNode;
}) => (
  <section aria-label={label} className={cn('pl', dark && 'esc', className)}>
    {children}
  </section>
);

/** Um bloco com filete duplo em cima. */
export const Block = ({
  title,
  end,
  className,
  children,
}: {
  title: string;
  end?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <section aria-label={title} className={cn('blk', className)}>
    <div className="sub">
      <h3>{title}</h3>
      {end}
    </div>
    {children}
  </section>
);

export const Fold = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className="dic">
    <summary>{title}</summary>
    {children}
  </details>
);

export const LifeIcon = ({ className = 'mc' }: { className?: string }) => (
  <img className={className} src={art('caveira')} alt="Círculo de Vida" />
);
export const PainIcon = ({ className = 'mc' }: { className?: string }) => (
  <img className={className} src={art('punho2')} alt="Círculo de Dor" />
);
/** Um texto com os círculos de Vida e de Dor desenhados. */
export const Rich = ({ children }: { children: string }) =>
  children
    .split(/(\{[vd]\})/)
    .map((part, index) => (
      <Fragment key={index}>
        {part === '{v}' ? <LifeIcon /> : part === '{d}' ? <PainIcon /> : part}
      </Fragment>
    ));
/** "2 Vida" vira o número e o desenho. */
export function Damage({ text }: { text: string }) {
  const [, count, kind] = /^(\S+) (Vida|Dor)$/.exec(text) ?? [];
  return kind ? (
    <>
      {count}
      {kind === 'Vida' ? <LifeIcon /> : <PainIcon />}
    </>
  ) : (
    text
  );
}
/** O que a habilidade faz em cada nível, com o de agora aceso. */
export function Levels({ ability, level }: { ability: Ability; level: number }) {
  const { levels } = ability;
  if (!levels) return null;
  const now = levels.filter(([from]) => level >= from).at(-1);
  return (
    <span className="lv">
      {levels.map((one) => (
        <span key={one[0]} className={one === now ? 'z' : ''}>
          Nv {one[0]}: <Rich>{one[1]}</Rich>
        </span>
      ))}
    </span>
  );
}
export const abilityArt = ({ id, base }: Ability) => art(`h-${base ?? id}`) || art('g-violencia');

export function Stepper({
  label,
  value,
  min = 0,
  max,
  onChange,
  className,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  className?: string;
}) {
  return (
    <div className={cn('st', className)} role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`Diminuir ${label}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <b>{String(value).replace('.', ',')}</b>
      <button
        type="button"
        aria-label={`Aumentar ${label}`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
export const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="ln">
    <span>{label}</span>
    {children}
  </div>
);

/** Círculos de Vida ou de Dor: tocar num risca ou recupera até ele. */
export function Circles({
  kind,
  of,
  filled,
  total,
  onChange,
}: {
  kind: 'Vida' | 'Dor';
  /** "da montaria", ou nada para o personagem. */
  of?: string;
  filled: number;
  total: number;
  onChange: (filled: number) => void;
}) {
  return (
    <div className="fila" role="group" aria-label={`Círculos de ${kind}${of ? ` ${of}` : ''}`}>
      {Array.from({ length: total }, (_, index) => {
        const on = index < filled;
        return (
          <button
            key={index}
            type="button"
            aria-pressed={on}
            aria-label={`${kind}${of ? ` ${of}` : ''} ${index + 1} de ${total}`}
            onClick={() => onChange(index + 1 === filled ? index : index + 1)}
          >
            <img
              className={cn('moeda', !on && (kind === 'Vida' ? 'perd' : 'vaz1'))}
              src={art(kind === 'Vida' ? 'caveira' : on ? 'punho2' : 'punho')}
              alt=""
            />
          </button>
        );
      })}
    </div>
  );
}
/** De 1 a 5: tocar no último marcado tira um. */
export function Dots({
  label,
  value,
  total = 5,
  className,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  total?: number;
  className: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className={className} role="group" aria-label={label}>
      {Array.from({ length: total }, (_, index) => (
        <button
          key={index}
          type="button"
          className={index < value ? 'c' : ''}
          aria-pressed={index < value}
          aria-label={`${label}: ${index + 1}`}
          disabled={disabled}
          onClick={() => onChange(index + 1 === value ? index : index + 1)}
        >
          <i />
        </button>
      ))}
    </div>
  );
}

export function PlayingCard({
  card,
  className,
  pressed,
  onClick,
}: {
  card: string;
  className?: string | undefined;
  pressed?: boolean;
  onClick?: (() => void) | undefined;
}) {
  const red = /[♥♦]/.test(card);
  const face = (
    <>
      <b>{valueOf(card)}</b>
      <span>{`${suitOf(card)}\uFE0E`}</span>
    </>
  );
  const classes = cn('crt', red && 'v', className);
  return onClick ? (
    <button
      type="button"
      className={classes}
      aria-pressed={pressed}
      aria-label={cardName(card)}
      onClick={onClick}
    >
      {face}
    </button>
  ) : (
    <div className={classes} role="img" aria-label={cardName(card)}>
      {face}
    </div>
  );
}

/** Um texto que se grava quando a pessoa para de escrever. */
export function TextInput({
  value,
  onChange,
  area = false,
  delay = 400,
  ...rest
}: {
  value: string;
  onChange: (value: string) => void;
  area?: boolean;
  delay?: number;
  rows?: number;
  placeholder?: string;
  maxLength?: number;
  className?: string;
  readOnly?: boolean;
  'aria-label'?: string;
}) {
  const { draft, change, blur } = useDraft(value, onChange, delay);
  const props = {
    maxLength: area ? 9000 : 300,
    ...rest,
    value: draft,
    onBlur: blur,
    onChange: (event: { target: { value: string } }) => change(event.target.value),
  };
  return area ? <textarea {...props} /> : <input type="text" {...props} />;
}
/** Um número. Dá para apagar e escrever outro: só vale o que cabe entre os limites. */
export function NumberInput({
  value,
  onChange,
  min = 0,
  max = 999_999,
  label,
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
  className?: string;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={label}
      className={className}
      value={typed ?? String(value).replace('.', ',')}
      onFocus={(event) => event.target.select()}
      onBlur={() => setTyped(null)}
      onChange={(event) => {
        const text = event.target.value;
        setTyped(text);
        const number = Number.parseFloat(text.replace(/\.(?=\d{3})/g, '').replace(',', '.'));
        if (Number.isNaN(number) && text !== '') return;
        onChange(Math.max(min, Math.min(max, Math.round((number || 0) * 100) / 100)));
      }}
    />
  );
}
export function Pick<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
    >
      {options.map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}
export const Labeled = ({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) => (
  <label className={cn('block', className)}>
    <span className="lb">{label}</span>
    {children}
  </label>
);
/** Escolhas lado a lado, uma acesa. */
export function Segments<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map(([id, name]) => (
        <button
          key={id}
          type="button"
          className={id === value ? 'on' : ''}
          aria-pressed={id === value}
          onClick={() => onChange(id)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function Window({
  title,
  footer,
  width = 640,
  full = false,
  onClose,
  children,
}: {
  title: string;
  footer?: ReactNode;
  width?: number;
  /** Ocupa a altura toda, e tocar fora não fecha. */
  full?: boolean;
  onClose?: () => void;
  children: ReactNode;
}) {
  // Na tela do Juiz não há ficha em volta.
  const sheet = useContext(SacContext);
  const look = sheet?.look ?? lookOf({});
  const shut = () => (onClose ?? sheet?.close)?.();
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && shut()}>
      <DialogPrimitive.Portal>
        <div className="sac" {...look}>
          <DialogPrimitive.Overlay className="cat">
            <DialogPrimitive.Content
              className="pl"
              aria-describedby={undefined}
              style={{ maxWidth: width, ...(full && { height: 'min(94dvh, 860px)' }) }}
              onPointerDownOutside={(event) => {
                // O resultado da rolagem fica por cima, e tem botões.
                const card = event.target instanceof Element && event.target.closest('.rolou');
                if (full || card) event.preventDefault();
              }}
            >
              <header className="cath">
                <DialogPrimitive.Title asChild>
                  <h2>{title}</h2>
                </DialogPrimitive.Title>
                <button type="button" className="bt" onClick={shut}>
                  Fechar
                </button>
              </header>
              <div className="corpo">{children}</div>
              {footer && <footer className="acs">{footer}</footer>}
            </DialogPrimitive.Content>
          </DialogPrimitive.Overlay>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
