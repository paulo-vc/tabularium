import {
  defaultValue,
  type FieldOf,
  type ListItem,
  type ListItemFieldDef,
  type PrimitiveValue,
  type SheetValues,
} from '@tabula/domain';
import { useMemo, useState, type ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { formatNumber } from '../format';
import { PrimitiveInput } from '../fields';
import { useBook, type Book } from './catalog';
import { ActionGlyph, ClassCard } from './icons';
import type { Look } from './look';
import type { Choice } from './ProgressionView';
import { ANCESTRY_TEXTS, CLASS_TEXTS, COMMON_ANCESTRIES, EASY_CLASSES } from './resumos';
import {
  ANCESTRIES,
  ancestryOf,
  attributeName,
  BACKGROUNDS,
  CLASSES,
  classOf,
  creationsOf,
  plain,
  skillName,
  textOf,
  VERSATILE_HERITAGES,
  type AncestryData,
  type BackgroundData,
  type ClassData,
  type CreationKind,
} from './rules';

/** Janela nas cores da ficha (ela abre fora da folha, então leva o tema junto). */
export function Shell({
  theme,
  title,
  aside,
  wide = false,
  onClose,
  children,
}: {
  theme: Look;
  title: string;
  aside?: string | undefined;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        {...theme}
        className={cn('dark pf-cores pf-janela', wide && 'pf-janela-larga')}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className={aside ? 'mut' : 'sr-only'}>
            {aside ?? title}
          </DialogDescription>
        </DialogHeader>
        <div className="pf-janela-corpo">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

const Search = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) => (
  <input
    type="search"
    className="busca"
    aria-label={label}
    placeholder={label}
    value={value}
    onChange={(event) => onChange(event.target.value)}
  />
);

// ---------- Ancestralidade, herança, antecedente e classe ----------

const CHOICES: Record<Choice, readonly [title: string, aside: string]> = {
  ancestralidade: ['Escolha a ancestralidade', 'O povo do personagem.'],
  heranca: ['Escolha a herança', 'As versáteis servem para qualquer povo.'],
  antecedente: ['Escolha o antecedente', 'O que ele fazia antes de se aventurar.'],
  classe: ['Escolha a classe', 'O que ele faz numa aventura.'],
  caminho: ['Escolha o caminho', 'Cada um muda o jeito de jogar a classe.'],
};
/** O campo da ficha de cada escolha. */
export const CHOICE_FIELDS: Record<Choice, string> = {
  ancestralidade: 'ancestralidade',
  heranca: 'heranca',
  antecedente: 'formacao',
  classe: 'classe',
  caminho: 'subclasse',
};
/** As escolhas que têm editor próprio. Herança e caminho são só um nome. */
const CREATED: Partial<Record<Choice, readonly [kind: CreationKind, title: string, text: string]>> =
  {
    ancestralidade: [
      'ancestralidades',
      'Criar uma ancestralidade',
      'Vida, atributos, sentidos e heranças do seu jeito.',
    ],
    antecedente: [
      'antecedentes',
      'Criar um antecedente',
      'Com atributos, perícia, saber e talento.',
    ],
    classe: ['classes', 'Criar uma classe', 'A partir de uma pronta, mudando o que quiser.'],
  };

/** O cartão de criar, junto do que já dá para escolher. */
export const CreateCard = ({
  title,
  text,
  onClick,
}: {
  title: string;
  text: string;
  onClick: () => void;
}) => (
  <button type="button" className="criar" onClick={onClick}>
    <i aria-hidden>+</i>
    <span>
      <b>{title}</b>
      <small>{text}</small>
    </span>
  </button>
);

export interface ChoiceActions {
  onAncestry: (entry: AncestryData) => void;
  onBackground: (entry: BackgroundData) => void;
  onClass: (entry: ClassData) => void;
  /** Herança ou caminho, ou um nome escrito à mão. */
  onName: (what: Choice, name: string) => void;
  /** Abre o editor. Sem ele (sistema antigo), só dá para escrever o nome. */
  onCreate?: ((kind: CreationKind, what: Choice) => void) | undefined;
  onEdit: (kind: CreationKind, entry: { nome: string }) => void;
}
interface Row {
  name: string;
  text: string;
  /** O que a busca também encontra. */
  also?: string;
  /** Aparece antes de "Ver todas". */
  first?: boolean;
  emblem?: string;
  own?: { nome: string } | undefined;
  pick: () => void;
}
const boostText = (one: AncestryData) =>
  [
    ...one.aumentos.map((id) => `+${attributeName(id)}`),
    ...(one.livres > 0 ? [one.livres === 1 ? '+1 livre' : `+${one.livres} livres`] : []),
    ...one.falha.map((id) => `−${attributeName(id)}`),
  ].join(' ');
function choiceRows(what: Choice, values: SheetValues, actions: ChoiceActions): Row[] {
  const own = creationsOf(values);
  switch (what) {
    case 'ancestralidade':
      return [...own.ancestralidades, ...ANCESTRIES].map((one) => ({
        name: one.nome,
        text: [
          one.texto || ANCESTRY_TEXTS[one.id],
          `${one.pv} PV, ${formatNumber(one.deslocamento)} m, ${one.sentidos.toLowerCase()}, ${boostText(one)}`,
        ]
          .filter(Boolean)
          .join(' '),
        first: one.own === true || COMMON_ANCESTRIES.includes(one.id),
        own: one.own && one,
        pick: () => actions.onAncestry(one),
      }));
    case 'heranca': {
      const ancestry = ancestryOf(values);
      return [
        ...(ancestry?.herancas ?? []).map((name) => ({ name, text: ancestry?.nome ?? '' })),
        ...VERSATILE_HERITAGES.map((name) => ({ name, text: 'Versátil, para qualquer povo' })),
      ].map((row) => ({ ...row, first: true, pick: () => actions.onName(what, row.name) }));
    }
    case 'antecedente':
      return [...own.antecedentes, ...BACKGROUNDS].map((one) => ({
        name: one.nome,
        also: one.en,
        text: [
          one.texto,
          one.atributos.map(attributeName).join(' ou '),
          skillName(one.pericia),
          one.saber,
          one.talento && `talento ${one.talento}`,
        ]
          .filter(Boolean)
          .join(', '),
        first: true,
        own: one.own && one,
        pick: () => actions.onBackground(one),
      }));
    case 'classe':
      return [...own.classes, ...CLASSES].map((one) => ({
        name: one.nome,
        also: one.en,
        text: one.texto || CLASS_TEXTS[one.id] || '',
        emblem: one.emblema ?? one.id,
        first: one.own === true || EASY_CLASSES.includes(one.id),
        own: one.own && one,
        pick: () => actions.onClass(one),
      }));
    case 'caminho':
      return (classOf(values)?.subclasse?.opcoes ?? []).map((name) => ({
        name,
        text: '',
        first: true,
        pick: () => actions.onName(what, name),
      }));
  }
}

/** Uma escolha de quem o personagem é, na janela dela ou dentro do guia. */
export function ChoiceList({
  what,
  values,
  actions,
}: {
  what: Choice;
  values: SheetValues;
  actions: ChoiceActions;
}) {
  const [search, setSearch] = useState('');
  const [all, setAll] = useState(false);
  const [name, setName] = useState('');
  const wanted = plain(search);
  const current = textOf(values, CHOICE_FIELDS[what]);
  const rows = choiceRows(what, values, actions);
  const found = rows.filter(
    (row) => !wanted || plain(`${row.name} ${row.also ?? ''} ${row.text}`).includes(wanted),
  );
  const shown =
    wanted || all ? found : found.filter((row) => row.first === true || row.name === current);
  const hidden = found.length - shown.length;
  const chosen = rows.find((row) => row.name === current);
  const created = CREATED[what];
  const { onCreate } = actions;
  return (
    <div className="grid gap-3">
      {rows.length > 12 && <Search label="Buscar" value={search} onChange={setSearch} />}
      {created && onCreate && (
        <CreateCard
          title={created[1]}
          text={created[2]}
          onClick={() => onCreate(created[0], what)}
        />
      )}
      {what === 'classe' && !wanted && !all && <p className="mut">Estas são boas para começar.</p>}
      {what === 'classe' ? (
        <div className="gal">
          {shown.map((row) => (
            <button
              key={`${row.name}:${row.own ? 'sua' : ''}`}
              type="button"
              aria-pressed={row.name === current}
              onClick={row.pick}
            >
              <span>
                <ClassCard id={row.emblem ?? ''} />
              </span>
              <b>{row.name}</b>
              <small>
                {row.own && 'Sua. '}
                {row.text}
              </small>
            </button>
          ))}
        </div>
      ) : (
        shown.length > 0 && (
          <div className="opcoes">
            {shown.map((row) => (
              <button
                key={`${row.name}:${row.own ? 'sua' : ''}`}
                type="button"
                aria-pressed={row.name === current}
                onClick={row.pick}
              >
                <b>
                  {row.name}
                  {row.own && <em>sua</em>}
                </b>
                {row.text && <small>{row.text}</small>}
              </button>
            ))}
          </div>
        )
      )}
      {found.length === 0 && wanted && <p className="mut">Nada com esse nome no livro.</p>}
      <div className="linha">
        {hidden > 0 && (
          <button type="button" className="btn" onClick={() => setAll(true)}>
            Ver todas, mais {hidden}
          </button>
        )}
        {created && chosen?.own && (
          <button
            type="button"
            className="btn"
            onClick={() => chosen.own && actions.onEdit(created[0], chosen.own)}
          >
            Editar {chosen.name}
          </button>
        )}
      </div>
      {(!created || !onCreate) && (
        <form
          className="linha"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) actions.onName(what, name.trim());
          }}
        >
          <input
            className="busca flex-1"
            aria-label="Escrever um próprio"
            placeholder="Ou escreva um próprio"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" className="btn" disabled={!name.trim()}>
            Usar
          </button>
        </form>
      )}
      {what === 'classe' && <p className="mut">Emblemas de game-icons.net, CC BY 3.0.</p>}
    </div>
  );
}
export const ChoiceDialog = ({
  theme,
  what,
  values,
  actions,
  onClose,
}: {
  theme: Look;
  what: Choice;
  values: SheetValues;
  actions: ChoiceActions;
  onClose: () => void;
}) => (
  <Shell theme={theme} title={CHOICES[what][0]} aside={CHOICES[what][1]} wide onClose={onClose}>
    <ChoiceList what={what} values={values} actions={actions} />
  </Shell>
);

// ---------- O livro ----------

const PAGE = 60;
/** Como uma lista do livro aparece. */
export interface BookView<K extends keyof Book> {
  list: K;
  /** O que entra na lista. */
  keep?: ((entry: Book[K]) => boolean) | undefined;
  /** A linha embaixo do nome. */
  describe: (entry: Book[K]) => ReactNode;
  /** O custo em ações. */
  cost?: ((entry: Book[K]) => string) | undefined;
  /** O texto inteiro, que abre com um toque no nome. */
  text?: ((entry: Book[K]) => string) | undefined;
  action: string;
  onPick: (entry: Book[K]) => void;
  /** O que a pessoa criou para esta lista: vem antes. */
  own?: readonly Book[K][] | undefined;
}
/** Uma lista do livro com busca, por nome nas duas línguas. */
export function BookList<K extends keyof Book>({
  list,
  keep,
  describe,
  cost,
  text,
  action,
  filters,
  onPick,
  own,
}: BookView<K> & {
  /** Os filtros, acima da lista. */
  filters?: ReactNode | undefined;
}) {
  const book = useBook(list);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState('');
  const wanted = plain(search);
  const found = useMemo(() => {
    if (!Array.isArray(book)) return [];
    const hits = [...(own ?? []), ...book].filter(
      (entry) =>
        (!keep || keep(entry)) &&
        (!wanted || plain(entry.name).includes(wanted) || plain(entry.en).includes(wanted)),
    );
    // Quem começa com o que foi escrito vem antes.
    const rank = (entry: Book[K]) =>
      plain(entry.name).startsWith(wanted) || plain(entry.en).startsWith(wanted) ? 0 : 1;
    return wanted ? hits.sort((a, b) => rank(a) - rank(b)) : hits;
  }, [book, own, keep, wanted]);
  return (
    <>
      <Search
        label="Buscar em português ou inglês"
        value={search}
        onChange={(next) => {
          setSearch(next);
          setShown(PAGE);
        }}
      />
      <div className="cnt">
        {filters}
        <span className="mut">
          {book === null ? 'abrindo…' : Array.isArray(book) && `${found.length} no livro`}
        </span>
      </div>
      {book === 'erro' && (
        <p className="miss">Não deu para abrir a lista. Feche e tente de novo, com internet.</p>
      )}
      {Array.isArray(book) && found.length === 0 && (
        <p className="mut">Nada com esses filtros por aqui.</p>
      )}
      <div className="fl">
        {found.slice(0, shown).map((entry, index) => {
          const id = `${entry.name}:${index}`;
          const body = text?.(entry) ?? '';
          const price = cost?.(entry) ?? '';
          return (
            <article key={id} className="fr">
              <button
                type="button"
                className="nm"
                aria-expanded={body ? open === id : undefined}
                onClick={() => (body ? setOpen(open === id ? '' : id) : onPick(entry))}
              >
                <b>
                  {entry.name}
                  {entry.own ? (
                    <em>seu</em>
                  ) : (
                    entry.en !== entry.name && <em lang="en">{entry.en}</em>
                  )}{' '}
                  <ActionGlyph cost={price} size={13} />
                </b>
                <small>{describe(entry)}</small>
              </button>
              <button
                type="button"
                className="btn"
                aria-label={`${action} ${entry.name}`}
                onClick={() => onPick(entry)}
              >
                {action}
              </button>
              {open === id && <p>{body}</p>}
            </article>
          );
        })}
      </div>
      {found.length > shown && (
        <button type="button" className="btn" onClick={() => setShown(shown + PAGE)}>
          Mostrar mais, faltam {found.length - shown}
        </button>
      )}
    </>
  );
}
/** Escolher uma coisa do livro para a ficha. */
export function PickerDialog<K extends keyof Book>({
  theme,
  title,
  aside,
  footer,
  create,
  onClose,
  ...view
}: BookView<K> & {
  theme: Look;
  title: string;
  aside?: string | undefined;
  filters?: ReactNode | undefined;
  footer?: ReactNode | undefined;
  /** O cartão de criar um que não está no livro. */
  create: { title: string; text: string; onClick: () => void };
  onClose: () => void;
}) {
  return (
    <Shell theme={theme} title={title} aside={aside} wide onClose={onClose}>
      <CreateCard {...create} />
      <BookList {...(view as unknown as BookView<K>)} />
      {footer && <div className="linha pf-rodape">{footer}</div>}
    </Shell>
  );
}

// ---------- Editar um item de lista ----------

export function ItemDialog({
  theme,
  title,
  field,
  item,
  start,
  hidden = [],
  onSave,
  onDelete,
  onClose,
}: {
  theme: Look;
  title: string;
  field: FieldOf<'list'>;
  item: ListItem | null;
  /** Com o que um item novo começa. */
  start?: Record<string, PrimitiveValue> | undefined;
  hidden?: readonly string[];
  onSave: (values: Record<string, PrimitiveValue>) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Record<string, PrimitiveValue>>(() => ({
    ...Object.fromEntries(
      field.itemFields.map((entry) => [entry.id, defaultValue(entry) as PrimitiveValue]),
    ),
    ...start,
    ...item?.values,
  }));
  const skip = (id: string) =>
    hidden.includes(id) ||
    // O golpe que conta sozinho esconde o resultado; o escrito à mão esconde a conta.
    (field.id === 'ataques' &&
      (draft.auto === true
        ? ['bonus', 'dano']
        : ['categoria', 'soma_for', 'dado', 'potencia', 'golpeadora']
      ).includes(id));
  const row = (entry: ListItemFieldDef) => {
    const id = `pf-item-${entry.id}`;
    return (
      <div
        key={entry.id}
        className="campo"
        data-largo={entry.type === 'longtext' || undefined}
        data-tipo={entry.type}
      >
        <label htmlFor={id}>{entry.label}</label>
        <PrimitiveInput
          id={id}
          field={entry}
          value={draft[entry.id] ?? ''}
          onChange={(value) => setDraft((now) => ({ ...now, [entry.id]: value }))}
        />
        {entry.description && <small>{entry.description}</small>}
      </div>
    );
  };
  return (
    <Shell theme={theme} title={title} wide onClose={onClose}>
      <div className="campos">{field.itemFields.filter(({ id }) => !skip(id)).map(row)}</div>
      <div className="linha pf-rodape">
        <button type="button" className="btn main" onClick={() => onSave(draft)}>
          Guardar
        </button>
        {item && (
          <button type="button" className="lnk ruim" onClick={onDelete}>
            Apagar
          </button>
        )}
      </div>
    </Shell>
  );
}
