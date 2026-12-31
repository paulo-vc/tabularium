import { Dialog as DialogPrimitive } from 'radix-ui';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useDraft } from '../use-draft';
import { signed } from './book';
import { useDnd, useRolls } from './context';
import { Stroke, type StrokeName } from './icons';

/** As peças da folha: faixa e painel, campos, janelas, listas e bolinhas. */

export function IconButton({
  icon,
  label,
  onClick,
  disabled,
  className,
}: {
  icon: StrokeName;
  label: string;
  onClick: () => void;
  disabled?: boolean | undefined;
  className?: string | undefined;
}) {
  return (
    <button
      type="button"
      className={cn('ib', className)}
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Stroke name={icon} />
    </button>
  );
}

export function Section({
  title,
  end,
  className,
  children,
}: {
  title: string;
  end?: ReactNode;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <section className={className} aria-label={title}>
      <div className={cn('fx', end && 'has')}>
        <h2 className="fc">{title}</h2>
        {end && <div className="end">{end}</div>}
      </div>
      <div className="pan">{children}</div>
    </section>
  );
}

export function Labeled({
  label,
  className,
  children,
}: {
  label: string;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="lab">{label}</span>
      {children}
    </label>
  );
}

/** Um texto que se grava quando a pessoa para de escrever. */
export function TextInput({
  value,
  onChange,
  area = false,
  delay = 400,
  rows,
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
  list?: string;
  'aria-label'?: string;
}) {
  const draft = useDraft(value, onChange, delay);
  const props = {
    ...rest,
    value: draft.draft,
    onBlur: draft.blur,
    onChange: (event: { target: { value: string } }) => draft.change(event.target.value),
  };
  return area ? (
    <textarea rows={rows} maxLength={9000} {...props} />
  ) : (
    <input maxLength={400} {...props} />
  );
}

/** Um número. Dá para apagar e escrever outro: só vale o que cabe entre os limites. */
export function NumberInput({
  value,
  onChange,
  min = 0,
  max = 99_999,
  step = 1,
  ...rest
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
} & Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'min' | 'max' | 'step' | 'type'>) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      type="text"
      inputMode={step < 1 ? 'decimal' : min < 0 ? 'text' : 'numeric'}
      value={typed ?? String(value).replace('.', ',')}
      onFocus={(event) => event.target.select()}
      onBlur={() => setTyped(null)}
      onChange={(event) => {
        const text = event.target.value;
        setTyped(text);
        const number = Number.parseFloat(text.replace(',', '.').replace('−', '-'));
        if (Number.isNaN(number) && text !== '') return;
        const whole = step < 1 ? number || 0 : Math.trunc(number || 0);
        onChange(Math.max(min, Math.min(max, whole)));
      }}
      {...rest}
    />
  );
}

export function Select<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
  label?: string;
  className?: string;
}) {
  return (
    <select
      aria-label={label}
      className={className}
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
/** Uma escolha que começa vazia. */
export const Choose = ({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  onChange: (value: string) => void;
}) => (
  <Labeled label={label}>
    <Select value={value} options={[['', 'Escolha'], ...options]} onChange={onChange} />
  </Labeled>
);

export function SearchBox({
  value,
  onChange,
  label = 'Buscar em português ou inglês',
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  return (
    <div className="relative flex-[1_1_270px]">
      <span className="dim pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2">
        <Stroke name="busca" size={18} />
      </span>
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        style={{ paddingLeft: '2.2rem' }}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

/** Uma lista comprida, aos poucos. Troque a `key` para voltar ao começo. */
export function MoreList<T>({
  items,
  start = 40,
  empty = 'Nada encontrado.',
  children,
}: {
  items: readonly T[];
  start?: number;
  empty?: string;
  children: (item: T, index: number) => ReactNode;
}) {
  const [shown, setShown] = useState(start);
  if (items.length === 0) return <p className="dim py-3">{empty}</p>;
  return (
    <>
      {items.slice(0, shown).map(children)}
      {items.length > shown && (
        <button type="button" className="b mt-2 w-full" onClick={() => setShown(shown + 60)}>
          Mostrar mais ({items.length - shown})
        </button>
      )}
    </>
  );
}

/** Os usos de algo: cheia, dá para gastar. */
export const Pips = ({
  label,
  max,
  used,
  onChange,
}: {
  label: string;
  max: number;
  used: number;
  onChange: (used: number) => void;
}) => (
  <div className="flex flex-wrap gap-1.5">
    {Array.from({ length: max }, (_, index) => {
      const spent = index >= max - used;
      return (
        <button
          key={index}
          type="button"
          className={cn('pip', spent && 'u')}
          aria-label={spent ? `${label}: recuperar` : `${label}: gastar`}
          onClick={() => onChange(spent ? used - 1 : used + 1)}
        />
      );
    })}
  </div>
);

/** Um número que rola ao toque, se os dados da ficha estão ligados. */
export function Check({
  name,
  value,
  disadvantage,
  why,
  className = 'lk',
  title,
  children,
}: {
  name: string;
  value: number;
  disadvantage?: boolean | undefined;
  why?: string | undefined;
  className?: string;
  title?: string | undefined;
  children: ReactNode;
}) {
  const { check, on } = useRolls();
  if (!on) {
    return (
      <span className={className} title={title}>
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={className}
      title={title ?? `Rolar ${name}`}
      aria-label={`${name} ${signed(value)}, rolar`}
      onClick={() => check(name, value, { disadvantage, why })}
    >
      {children}
    </button>
  );
}

export const OptionCard = ({
  title,
  text,
  tag,
  icon,
  selected = false,
  disabled,
  onClick,
}: {
  title: string;
  text?: ReactNode;
  tag?: string | undefined;
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    className={cn('opt', selected && 'sel')}
    aria-pressed={selected}
    onClick={onClick}
    disabled={disabled}
  >
    {icon}
    <span className="min-w-0 flex-1">
      <b>{title}</b>
      {tag && <span className="tag ml-2">{tag}</span>}
      {text && <span className="dim block text-[.95rem]">{text}</span>}
    </span>
    {selected && (
      <span className="ac">
        <Stroke name="ok" />
      </span>
    )}
  </button>
);

/** A janela da folha, com as cores dela. Fechar sem `onClose` fecha a janela aberta na ficha. */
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
  /** Ocupa a altura toda, e só o x fecha. */
  full?: boolean;
  onClose?: () => void;
  children: ReactNode;
}) {
  const { look, close } = useDnd();
  const shut = onClose ?? close;
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && shut()}>
      <DialogPrimitive.Portal>
        <div className="dnd dark" {...look}>
          <DialogPrimitive.Overlay className="mbg">
            <DialogPrimitive.Content
              className="mod"
              aria-describedby={undefined}
              style={{ maxWidth: width, ...(full && { height: 'min(92dvh, 900px)' }) }}
              onPointerDownOutside={(event) => {
                // O resultado da rolagem fica por cima, e tem botões.
                const card = event.target instanceof Element && event.target.closest('.rc');
                if (full || card) event.preventDefault();
              }}
            >
              <header>
                <DialogPrimitive.Title className="fc">{title}</DialogPrimitive.Title>
                <IconButton icon="x" label="Fechar" onClick={shut} />
              </header>
              <div className="bd">{children}</div>
              {footer && <footer>{footer}</footer>}
            </DialogPrimitive.Content>
          </DialogPrimitive.Overlay>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
