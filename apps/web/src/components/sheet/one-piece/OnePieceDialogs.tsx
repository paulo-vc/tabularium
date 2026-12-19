import {
  defaultValue,
  type FieldOf,
  type FieldValue,
  type ListItem,
  type ListItemFieldDef,
  type PrimitiveValue,
  type ResourceValue,
} from '@tabula/domain';
import { useState, type ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { PrimitiveInput } from '../fields';
import { formatNumber, parseNumber } from '../format';
import { applyToResource } from '../SheetVitals';
import { THEMES } from './rules';

/** Janela nas cores da ficha (ela abre fora da folha, então leva o tema junto). */
export function Shell({
  theme,
  title,
  aside,
  wide = false,
  onClose,
  children,
}: {
  theme: string;
  title: string;
  aside?: string | undefined;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        data-tema={theme}
        className={cn('dark op-cores op-janela', wide && 'op-janela-larga')}
      >
        <DialogHeader>
          <DialogTitle className="op-titulo">{title}</DialogTitle>
          <DialogDescription className={aside ? 'op-mudo' : 'sr-only'}>
            {aside ?? title}
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Quantidade digitada ou mudada de passo em passo. */
function useAmount(initial: number, size = 1) {
  const [draft, setDraft] = useState(String(initial));
  const parsed = parseNumber(draft);
  const amount = parsed !== null && parsed > 0 ? Math.trunc(parsed) : 0;
  const button = (sign: 1 | -1) => (
    <button
      type="button"
      className="op-bt"
      aria-label={`${sign > 0 ? 'Mais' : 'Menos'} ${formatNumber(size)}`}
      onClick={() => setDraft(String(Math.max(0, amount + sign * size)))}
    >
      {sign > 0 ? '+' : '−'}
    </button>
  );
  const input = (
    <div className="op-quantia">
      {button(-1)}
      <input
        aria-label="Quantidade"
        inputMode="numeric"
        autoFocus
        value={draft}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setDraft(event.target.value)}
      />
      {button(1)}
    </div>
  );
  return { amount, input };
}

interface AmountAction {
  label: string;
  run: (amount: number) => void;
  disabled?: boolean;
}

/** Uma quantidade e o que fazer com ela. Enter faz a primeira ação. */
export function AmountDialog({
  theme,
  title,
  aside,
  initial,
  step = 1,
  first,
  second,
  onClose,
}: {
  theme: string;
  title: string;
  aside?: string | undefined;
  initial: number;
  step?: number;
  first: AmountAction;
  second: AmountAction;
  onClose: () => void;
}) {
  const { amount, input } = useAmount(initial, step);
  return (
    <Shell theme={theme} title={title} aside={aside} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (amount > 0 && !first.disabled) first.run(amount);
        }}
      >
        {input}
        <div className="op-dupla">
          <button
            type="submit"
            className="op-bt op-forte"
            disabled={amount === 0 || first.disabled === true}
          >
            {first.label}
          </button>
          <button
            type="button"
            className="op-bt"
            disabled={amount === 0 || second.disabled === true}
            onClick={() => second.run(amount)}
          >
            {second.label}
          </button>
        </div>
      </form>
    </Shell>
  );
}

/** Dano, cura e temporários (ou gasto e recuperação), digitando a quantidade. */
export function VitalDialog({
  theme,
  field,
  value,
  max,
  life,
  onChange,
  onClose,
}: {
  theme: string;
  field: FieldOf<'resource'>;
  value: ResourceValue;
  max: number;
  /** PV: fala em dano e cura, tem temporários e o máximo é digitado. */
  life: boolean;
  onChange: (value: ResourceValue) => void;
  onClose: () => void;
}) {
  const { amount: quantity, input } = useAmount(life ? 10 : 1);
  const [maxDraft, setMaxDraft] = useState(String(value.max ?? 0));
  const save = (next: ResourceValue) => {
    onChange(next);
    onClose();
  };
  const lower = () => {
    if (quantity === 0) return;
    const next = applyToResource(value, quantity, 'dano', max);
    save({ ...next, current: Math.max(0, next.current) });
  };
  const commitMax = () => {
    const next = parseNumber(maxDraft);
    if (next === null || next < 0) return;
    onChange({ ...value, max: Math.trunc(next) });
  };
  return (
    <Shell
      theme={theme}
      title={field.label}
      aside={`${formatNumber(value.current)} de ${formatNumber(max)}`}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          lower();
        }}
      >
        {input}
        <div className="op-dupla">
          <button type="submit" className="op-bt op-forte" disabled={quantity === 0}>
            {life ? 'Dano' : 'Gastar'}
          </button>
          <button
            type="button"
            className="op-bt"
            disabled={quantity === 0}
            onClick={() =>
              save({
                ...value,
                current: Math.max(value.current, Math.min(max, value.current + quantity)),
              })
            }
          >
            {life ? 'Curar' : 'Recuperar'}
          </button>
        </div>
        {life && (
          <button
            type="button"
            className="op-bt op-largo"
            disabled={quantity === 0}
            // Temporários não somam: vale o maior.
            onClick={() => save({ ...value, temp: Math.max(value.temp ?? 0, quantity) })}
          >
            Dar como temporários
          </button>
        )}
      </form>
      {life && (
        <label className="op-linha op-maximo">
          <span>Máximo de PV</span>
          <input
            inputMode="numeric"
            value={maxDraft}
            onChange={(event) => setMaxDraft(event.target.value)}
            onBlur={commitMax}
            onKeyDown={(event) => event.key === 'Enter' && commitMax()}
          />
        </label>
      )}
    </Shell>
  );
}

export function RestDialog({
  theme,
  die,
  dice,
  diceMax,
  energy,
  canSpend,
  onSpend,
  onLong,
  onClose,
}: {
  theme: string;
  /** Ex.: "1d12+3". Sem estilo de combate, não há dado. */
  die: string | null;
  dice: number;
  diceMax: number;
  energy: number;
  canSpend: boolean;
  onSpend: () => void;
  onLong: () => void;
  onClose: () => void;
}) {
  return (
    <Shell theme={theme} title="Descansar" onClose={onClose}>
      <section className="op-descanso">
        <h3>Curto</h3>
        <p className="op-mudo">
          {die
            ? `Cada dado de vida cura ${die}. Restam ${dice} de ${diceMax}.`
            : 'Escolha o estilo de combate para saber o dado de vida.'}
        </p>
        <button type="button" className="op-bt op-largo" disabled={!canSpend} onClick={onSpend}>
          Gastar um dado
        </button>
      </section>
      <section className="op-descanso">
        <h3>Longo</h3>
        <p className="op-mudo">
          PV e Pontos de Usuário voltam ao máximo. Recupera {energy} PE, metade dos dados de vida e
          1 nível de exaustão.
        </p>
        <button type="button" className="op-bt op-forte op-largo" onClick={onLong}>
          Fazer descanso longo
        </button>
      </section>
    </Shell>
  );
}

export function ThemeDialog({
  theme,
  onPick,
  onClose,
}: {
  theme: string;
  onPick: (theme: string) => void;
  onClose: () => void;
}) {
  return (
    <Shell theme={theme} title="Tema" onClose={onClose}>
      <div className="op-dupla">
        {THEMES.map(([id, label, color]) => (
          <button
            key={id}
            type="button"
            className="op-bt op-amostra"
            aria-pressed={theme === id}
            onClick={() => onPick(id)}
          >
            <i aria-hidden style={{ background: color }} />
            {label}
          </button>
        ))}
      </div>
    </Shell>
  );
}

function FieldRow({
  field,
  value,
  onChange,
}: {
  field: ListItemFieldDef;
  value: PrimitiveValue;
  onChange: (value: PrimitiveValue) => void;
}) {
  const id = `op-campo-${field.id}`;
  const inline = field.type === 'boolean';
  return (
    <div
      className={cn(
        'op-campo',
        inline && 'op-campo-linha',
        field.type === 'number' && 'op-campo-numero',
        field.type === 'longtext' && 'op-todo',
      )}
    >
      <Label htmlFor={id}>{field.label}</Label>
      <PrimitiveInput field={field} id={id} label={field.label} value={value} onChange={onChange} />
    </div>
  );
}

/** Edita campos simples da ficha; cada mudança já vale. */
export function FieldsDialog({
  theme,
  title,
  fields,
  valueOf,
  onChange,
  onClose,
}: {
  theme: string;
  title: string;
  fields: readonly ListItemFieldDef[];
  valueOf: (field: ListItemFieldDef) => PrimitiveValue;
  onChange: (fieldId: string, value: FieldValue) => void;
  onClose: () => void;
}) {
  return (
    <Shell theme={theme} title={title} wide onClose={onClose}>
      <div className="op-campos">
        {fields.map((field) => (
          <FieldRow
            key={field.id}
            field={field}
            value={valueOf(field)}
            onChange={(value) => onChange(field.id, value)}
          />
        ))}
      </div>
      <button type="button" className="op-bt op-largo" onClick={onClose}>
        Pronto
      </button>
    </Shell>
  );
}

/** Cria ou edita um item de lista (ataque, técnica, equipamento…). */
export function ItemDialog({
  theme,
  title,
  field,
  item,
  preset,
  adjust,
  onSave,
  onDelete,
  onClose,
}: {
  theme: string;
  title: string;
  field: FieldOf<'list'>;
  item: ListItem | null;
  /** Valores de partida de um item novo (ex.: a origem da técnica). */
  preset?: ListItem['values'] | undefined;
  /** Muda outros campos a partir do que acabou de mudar. */
  adjust?: (values: ListItem['values'], changed: string) => ListItem['values'];
  onSave: (values: ListItem['values']) => void;
  /** Sem isto, o item não pode ser excluído. */
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<ListItem['values']>(() => {
    const initial: ListItem['values'] = {};
    for (const itemField of field.itemFields) {
      const value = defaultValue(itemField);
      if (value !== undefined) initial[itemField.id] = value as PrimitiveValue;
    }
    return { ...initial, ...preset, ...item?.values };
  });
  const named =
    !field.itemFields.some((itemField) => itemField.id === 'nome') ||
    (typeof draft.nome === 'string' && draft.nome.trim() !== '');
  const deletable = item !== null && onDelete !== undefined;
  return (
    <Shell theme={theme} title={title} wide onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (named) onSave(draft);
        }}
      >
        <div className="op-campos">
          {field.itemFields.map((itemField) => (
            <FieldRow
              key={itemField.id}
              field={itemField}
              value={draft[itemField.id] ?? ''}
              onChange={(value) =>
                setDraft((old) => {
                  const next = { ...old, [itemField.id]: value };
                  return adjust ? adjust(next, itemField.id) : next;
                })
              }
            />
          ))}
        </div>
        <div className="op-dupla op-rodape">
          <button type="submit" className="op-bt op-forte" disabled={!named}>
            Salvar
          </button>
          <button type="button" className="op-bt" onClick={deletable ? onDelete : onClose}>
            {deletable ? 'Excluir' : 'Cancelar'}
          </button>
        </div>
      </form>
    </Shell>
  );
}
