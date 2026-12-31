import {
  defaultValue,
  FRESH_TURN,
  toggleAction,
  type CompiledTemplate,
  type DerivedValues,
  type FieldValue,
  type Portrait,
  type SheetValues,
  type TurnSpent,
} from '@tabula/domain';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useInitiativeRoll } from '@/components/live/use-initiative-roll';
import { useSheetTurn } from '@/components/live/use-sheet-turn';
import { useDraft } from '../use-draft';
import { PortraitPicker } from '../Portrait';
import { libraryOf } from './book';
import {
  changesFrom,
  homebrewText,
  isTooLong,
  readCharacter,
  readHomebrew,
  writeCharacter,
  writeHomebrew,
  type Changes,
} from './character';
import { ChoiceDialog, ClassSkillsDialog } from './Choices';
import { Codex, CODEX_PARTS, type CodexPart } from './Codex';
import { CombatTab } from './CombatTab';
import {
  DndContext,
  useDnd,
  type DndSheet as Context,
  type Question,
  type Tab,
  type TurnPart,
} from './context';
import { Guide } from './Guide';
import { ClassIcon } from './ClassIcon';
import { Icon, type IconName } from './icons';
import { ItemsTab } from './ItemsTab';
import { LevelUp } from './LevelUp';
import { lookOf, OWN_THEME, themeId, THEMES } from './look';
import { OriginDialog } from './Origin';
import { IconButton, Window } from './parts';
import { PowersTab } from './PowersTab';
import { RollCards } from './RollCard';
import { classLine, mirrorOf, sheetOf } from './rules';
import { SheetTab } from './SheetTab';
import { SpellsTab } from './Spells';
import { StoryTab } from './StoryTab';
import { numberOf } from './template-id';
import './dnd.css';

const TABS: readonly (readonly [Exclude<Tab, 'codice'>, string, IconName])[] = [
  ['ficha', 'Ficha', 'd20'],
  ['combate', 'Combate', 'espadas'],
  ['magias', 'Magias', 'livro'],
  ['itens', 'Itens', 'mochila'],
  ['poderes', 'Poderes', 'raio'],
  ['historia', 'História', 'pena'],
];
const PAGES: Record<Exclude<Tab, 'codice'>, () => ReactNode> = {
  ficha: SheetTab,
  combate: CombatTab,
  magias: SpellsTab,
  itens: ItemsTab,
  poderes: PowersTab,
  historia: StoryTab,
};
const isCodexPart = (id: string): id is CodexPart => CODEX_PARTS.some(([one]) => one === id);

/** O lugar de cada parte do turno na conta de ações da mesa. */
const SLOTS = { acao: 0, bonus: 1 } as const;
const UNDO_MAX = 60;
/** Mudanças seguidas no mesmo campo se desfazem de uma vez. */
const SAME_CHANGE_MS = 1500;
interface Undo {
  label: string;
  before: Changes;
  at: number;
}

const undoStep = (label: string, before: Changes): Undo => ({ label, before, at: Date.now() });

/** A ficha de D&D do Estúdio de Fichas: as regras do SRD 5.1 fazem as contas. */
export function DndSheet({
  sheetId,
  sheetName,
  onRename,
  portrait,
  compiled,
  values,
  onChange,
  newItemId,
  notes,
  back,
  tools,
  menu,
}: {
  sheetId: string;
  sheetName: string;
  /** Sem ele (o Mestre vendo a ficha de um jogador), o nome e o retrato ficam só para ver. */
  onRename?: ((next: string) => void) | undefined;
  portrait: Portrait | undefined;
  compiled: CompiledTemplate;
  values: SheetValues;
  derived: DerivedValues;
  onChange: (fieldId: string, value: FieldValue) => void;
  newItemId: () => string;
  notes?: ReactNode | undefined;
  /** Da página: o botão de voltar, os dados e o menu da ficha entram na barra. */
  back: ReactNode;
  tools: ReactNode;
  menu: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>('ficha');
  const [part, setPart] = useState<CodexPart>('classes');
  const [dialog, setDialog] = useState<ReactNode>(null);
  const [over, setOver] = useState<ReactNode>(null);
  const [question, setQuestion] = useState<(Question & { answer: (yes: boolean) => void }) | null>(
    null,
  );
  const [said, setSaid] = useState({ text: '', id: 0 });
  const [undo, setUndo] = useState<Undo[]>([]);
  const top = useRef<HTMLDivElement>(null);

  const saved = homebrewText(values);
  const homebrew = useMemo(() => readHomebrew(saved), [saved]);
  const library = useMemo(() => libraryOf(homebrew), [homebrew]);
  const character = useMemo(() => readCharacter(values), [values]);
  const sheet = useMemo(() => sheetOf(character, library), [character, library]);
  const look = lookOf(values);

  // O resultado de uma rolagem chega depois: vale sobre a ficha daquele momento.
  const latest = useRef({ values, library });
  useLayoutEffect(() => {
    latest.current = { values, library };
  });

  useEffect(() => {
    if (!said.text) return;
    const timer = setTimeout(() => setSaid({ text: '', id: 0 }), 3200);
    return () => clearTimeout(timer);
  }, [said]);
  const say = (text: string) => setSaid(({ id }) => ({ text, id: id + 1 }));

  const write = (changes: Changes) => {
    // Duas mudanças no mesmo toque: a segunda parte da primeira.
    latest.current = { ...latest.current, values: { ...latest.current.values, ...changes } };
    for (const [id, value] of Object.entries(changes)) {
      if (compiled.fieldsById.has(id)) onChange(id, value);
    }
  };
  const apply = (label: string, next: Changes) => {
    const now = latest.current.values;
    const changes = changesFrom(now, next);
    if (Object.keys(changes).length === 0) return;
    if (isTooLong(changes)) {
      say('Não coube na ficha. Encurte algum texto.');
      return;
    }
    const before: Changes = {};
    for (const id of Object.keys(changes)) {
      const field = compiled.fieldsById.get(id);
      const old = now[id] ?? (field && defaultValue(field));
      if (old !== undefined && old !== null) before[id] = old;
    }
    const step = undoStep(label, before);
    setUndo((list) => {
      const last = list.at(-1);
      return last?.label === label && step.at - last.at < SAME_CHANGE_MS
        ? [...list.slice(0, -1), { ...step, before: { ...before, ...last.before } }]
        : [...list.slice(1 - UNDO_MAX), step];
    });
    write(changes);
  };
  const last = undo.at(-1);
  const goBack = () => {
    if (!last) return;
    write(last.before);
    setUndo(undo.slice(0, -1));
  };
  const update: Context['update'] = (label, change) => {
    const { values: now, library: book } = latest.current;
    const draft = structuredClone(readCharacter(now));
    const next = change(draft, book) ?? draft;
    apply(label, { ...writeCharacter(next), ...mirrorOf(next, sheetOf(next, book), book) });
  };
  const setHomebrew: Context['setHomebrew'] = (change) => {
    const now = latest.current.values;
    const next = change(readHomebrew(homebrewText(now)));
    const book = libraryOf(next);
    const same = readCharacter(now);
    apply('Criações', { ...writeHomebrew(next), ...mirrorOf(same, sheetOf(same, book), book) });
    // A escolha do que acabou de ser criado vem logo depois.
    const kept = readHomebrew(homebrewText(latest.current.values));
    latest.current = { ...latest.current, library: libraryOf(kept) };
  };

  // No combate da mesa, o turno é o da iniciativa; fora dele, fica só nesta tela.
  const table = useSheetTurn(sheetId);
  const [ownTurn, setOwnTurn] = useState(FRESH_TURN);
  const turn = table?.turn ?? ownTurn;
  const changeTurn = (change: (now: TurnSpent) => TurnSpent) =>
    table ? table.change(change) : setOwnTurn(change);
  const offTurn = table?.phase === 'combate' && !table.active;
  const spend = (what: TurnPart) =>
    changeTurn((now) => {
      if (what === 'reacao' || offTurn) return { ...now, reaction: true };
      const slot = SLOTS[what];
      return now.spent.includes(slot) ? now : { ...now, spent: [...now.spent, slot] };
    });
  const roll = useInitiativeRoll();
  const { initiative } = sheet;

  const show = (next: ReactNode) => {
    setOver(null);
    setDialog(next);
  };
  /** Fecha a de cima; a de baixo segue onde estava. */
  const close = () => (over ? setOver(null) : setDialog(null));
  const go = (target: string) => {
    const [where = '', ...rest] = target.split(':');
    const what = rest.join(':');
    if (where === 'origem') show(<OriginDialog />);
    else if (where === 'pericias') show(<ClassSkillsDialog id={what} />);
    else if (where === 'escolha') show(<ChoiceDialog id={what} />);
    else if (where === 'nivel') show(sheet.level ? <LevelUp /> : <Guide />);
    else {
      setTab(where as Tab);
      if (isCodexPart(what)) setPart(what);
      show(null);
      top.current?.scrollIntoView?.({ block: 'start' });
    }
  };

  const mainClass = Object.entries(sheet.classes).sort(([, a], [, b]) => b - a)[0]?.[0];
  const face = portrait ? (
    <img src={portrait.src} alt={`Retrato de ${sheetName}`} />
  ) : mainClass ? (
    <ClassIcon id={library.classIcon(mainClass)} size={72} />
  ) : (
    <Icon name="d20" size={72} />
  );
  const context: Context = {
    character,
    sheet,
    library,
    homebrew,
    name: sheetName,
    rename: onRename,
    portrait: face,
    portraitPicker: (
      <span className="por">
        {onRename ? (
          <PortraitPicker
            sheetId={sheetId}
            name={sheetName}
            portrait={portrait}
            face={face}
            className="size-full rounded-full"
          />
        ) : (
          face
        )}
      </span>
    ),
    notes,
    look,
    update,
    setHomebrew,
    open: show,
    openOver: setOver,
    close,
    go,
    say,
    ask: (asked) =>
      new Promise((resolve) => {
        setQuestion({
          ...asked,
          answer: (yes) => {
            setQuestion(null);
            resolve(yes);
          },
        });
      }),
    newId: newItemId,
    rollInitiative: () => void roll(`1d20${initiative < 0 ? initiative : `+${initiative}`}`),
    spend,
  };
  const undoing = last?.label.startsWith('campo ') ? 'último texto' : last?.label;
  const Page = tab === 'codice' ? null : PAGES[tab];
  const rollsHere = values.rola_na_mesa !== true;

  return (
    <DndContext value={context}>
      <RollCards on={rollsHere} look={look}>
        <div ref={top} className="dnd dnd-folha dark" {...look}>
          <header className="bar">
            <div className="mx-auto flex max-w-[1420px] items-center gap-1 px-3">
              {back}
              <button
                type="button"
                className="lk flex min-w-0 flex-1 items-center gap-2 !py-1.5 lg:max-w-[230px] lg:flex-none"
                onClick={() => go('ficha')}
              >
                {portrait && (
                  <img
                    src={portrait.src}
                    alt=""
                    className="size-9 flex-none rounded-full border border-(--ln2) object-cover object-top"
                  />
                )}
                <span className="min-w-0">
                  <span className="fc block truncate leading-tight">{sheetName}</span>
                  <span className="dim block truncate text-[.86rem] leading-tight font-medium">
                    {classLine(sheet, library) || 'Em branco'}
                  </span>
                </span>
              </button>
              <nav className="deskt flex flex-1 justify-center" aria-label="Partes da ficha">
                <Tabs tab={tab} size={18} />
              </nav>
              <span className="ac flex items-center gap-1 px-1 font-bold" title="Vida">
                <Icon name="coracao" size={16} />
                {Math.min(character.hp, sheet.hpMax)}
              </span>
              <span
                className="hidden items-center gap-1 px-1 font-bold min-[440px]:flex"
                title="CA"
              >
                <Icon name="escudo" size={16} />
                {sheet.ca}
              </span>
              <IconButton
                icon="volta"
                label={last ? `Desfazer: ${undoing}` : 'Nada para desfazer'}
                disabled={!last}
                onClick={goBack}
              />
              <button
                type="button"
                className={`ib ${tab === 'codice' ? 'ac' : ''}`}
                title="Códice"
                aria-label="Códice"
                aria-pressed={tab === 'codice'}
                onClick={() => go('codice')}
              >
                <Icon name="codice" size={20} />
              </button>
              <IconButton
                icon="cor"
                label="Cores e guia"
                onClick={() => setDialog(<Preferences values={values} apply={apply} />)}
              />
              {tools}
              {menu}
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1420px] px-3 py-5 sm:px-5">
            {tab === 'ficha' && sheet.level === 0 && (
              <div className="pan mb-5 flex flex-wrap items-center gap-3">
                <p className="min-w-[200px] flex-1">
                  Ficha em branco. O guia monta tudo em sete passos.
                </p>
                <button type="button" className="b p" onClick={() => setDialog(<Guide />)}>
                  Abrir o guia
                </button>
              </div>
            )}
            {(table || tab === 'combate') && (
              <section className="pan turno" aria-label="Turno">
                {(
                  [
                    ['Ação', 0],
                    ['Ação bônus', 1],
                  ] as const
                ).map(([name, slot]) => (
                  <TurnPip
                    key={name}
                    name={name}
                    spent={turn.spent.includes(slot)}
                    onClick={() => changeTurn((now) => toggleAction(now, slot))}
                  />
                ))}
                <TurnPip
                  name="Reação"
                  spent={turn.reaction}
                  onClick={() => changeTurn((now) => ({ ...now, reaction: !now.reaction }))}
                />
                <p role="status">
                  {!table
                    ? 'Atacar e conjurar gastam sozinhos.'
                    : table.phase === 'preparando'
                      ? 'O combate vai começar.'
                      : `Rodada ${table.round}. ${
                          !table.active
                            ? `Vez de ${table.who}.`
                            : table.own
                              ? 'É a sua vez!'
                              : `É a vez de ${sheetName}.`
                        }`}
                </p>
                {(!table || table.canRoll) && (
                  <button
                    type="button"
                    className={`b s ${table ? 'p' : ''}`}
                    onClick={context.rollInitiative}
                  >
                    Rolar iniciativa
                  </button>
                )}
                {table?.active && (
                  <button type="button" className="b s p" onClick={table.pass}>
                    Terminar turno
                  </button>
                )}
                {!table && (
                  <button
                    type="button"
                    className="b s"
                    disabled={!turn.reaction && turn.spent.length === 0}
                    onClick={() => setOwnTurn(FRESH_TURN)}
                  >
                    Novo turno
                  </button>
                )}
              </section>
            )}
            {Page ? <Page /> : <Codex part={part} onPart={setPart} />}
          </main>
          <nav className="nav" aria-label="Partes da ficha">
            <Tabs tab={tab} size={22} low />
          </nav>
          {said.text && (
            <div key={said.id} className="toast" role="status">
              {said.text}
            </div>
          )}
        </div>
        {dialog}
        {over}
        {question && (
          <Window
            title={question.title}
            width={420}
            onClose={() => question.answer(false)}
            footer={
              <>
                <button type="button" className="b" onClick={() => question.answer(false)}>
                  Cancelar
                </button>
                <button type="button" className="b p" onClick={() => question.answer(true)}>
                  {question.confirm}
                </button>
              </>
            }
          >
            <p>{question.message}</p>
          </Window>
        )}
      </RollCards>
    </DndContext>
  );
}

const TurnPip = ({
  name,
  spent,
  onClick,
}: {
  name: string;
  spent: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    className={`b s ${spent ? '' : 'sel'}`}
    aria-pressed={spent}
    aria-label={`${name}: ${spent ? 'gasta' : 'livre'}`}
    onClick={onClick}
  >
    {name}
  </button>
);

function Tabs({ tab, size, low = false }: { tab: Tab; size: number; low?: boolean }) {
  const { go } = useDnd();
  return TABS.map(([id, name, icon]) => (
    <button
      key={id}
      type="button"
      className={`${low ? '' : 'tab'} ${tab === id ? 'on' : ''}`}
      aria-current={tab === id ? 'page' : undefined}
      aria-label={name}
      title={name}
      onClick={() => go(id)}
    >
      <Icon name={icon} size={size} />
      <span className={low ? '' : 'nome'}>{name}</span>
    </button>
  ));
}

const RAINBOW = {
  background: `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 359]
    .map((hue) => `hsl(${hue} 60% 42%)`)
    .join(', ')})`,
};
/** As cores da folha, se ela rola os dados, e o caminho para o guia. */
function Preferences({
  values,
  apply,
}: {
  values: SheetValues;
  apply: (label: string, changes: Changes) => void;
}) {
  const { open, sheet } = useDnd();
  // A janela guarda o que mudou: os valores dela são os de quando abriu.
  const [theme, setTheme] = useState(() => themeId(values));
  const [physical, setPhysical] = useState(values.rola_na_mesa === true);
  const [hue, setHue] = useState(() => numberOf(values, 'tema_cor', 354));
  const [strength, setStrength] = useState(() => numberOf(values, 'tema_forca', 60));
  const hueDraft = useDraft(
    hue,
    (value) => {
      setHue(value);
      apply('Cor', { tema_cor: value });
    },
    120,
  );
  const strengthDraft = useDraft(
    strength,
    (value) => {
      setStrength(value);
      apply('Força da cor', { tema_forca: value });
    },
    120,
  );
  const range = (
    label: string,
    { draft, change, blur }: typeof hueDraft,
    max: number,
    style?: CSSProperties,
  ) => (
    <label>
      <span className="lab">{label}</span>
      <input
        type="range"
        min={0}
        max={max}
        value={draft}
        style={style}
        onChange={(event) => change(Number(event.target.value))}
        onBlur={blur}
      />
    </label>
  );
  return (
    <Window title="Cores e guia" width={440}>
      <button type="button" className="b w-full" onClick={() => open(<Guide />)}>
        {sheet.level ? 'Rever o guia de criação' : 'Abrir o guia de criação'}
      </button>
      <h3 className="fc mt-5 mb-2">Cor</h3>
      <div className="flex flex-wrap gap-1.5">
        {[...THEMES, [OWN_THEME, 'Sua cor', hueDraft.draft, strengthDraft.draft] as const].map(
          ([id, name, tint, force]) => (
            <button
              key={id}
              type="button"
              className={`b s ${theme === id ? 'sel' : ''}`}
              aria-pressed={theme === id}
              onClick={() => {
                setTheme(id);
                apply('Cor', { tema: id });
              }}
            >
              <span
                className="size-[13px] rounded-full border border-white/30"
                style={{ background: `hsl(${tint} ${force}% 42%)` }}
              />
              {name}
            </button>
          ),
        )}
      </div>
      {theme === OWN_THEME && (
        <div className="mt-3 grid grid-cols-2 gap-4">
          {range('Cor', hueDraft, 359, RAINBOW)}
          {range('Força da cor', strengthDraft, 85)}
        </div>
      )}
      <h3 className="fc mt-5 mb-2">Dados</h3>
      <button
        type="button"
        className={`b s ${physical ? '' : 'sel'}`}
        aria-pressed={!physical}
        onClick={() => {
          setPhysical(!physical);
          apply('Dados', { rola_na_mesa: !physical });
        }}
      >
        {physical ? 'Rolando na mesa' : 'Rolando na ficha'}
      </button>
      <p className="dim mt-2 text-[.95rem]">
        Desligue se a mesa usa dado de verdade: os números param de rolar.
      </p>
    </Window>
  );
}
