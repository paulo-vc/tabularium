import {
  defaultValue,
  FRESH_TURN,
  sideOf,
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
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { useSheetTurn } from '@/components/live/use-sheet-turn';
import { PortraitPicker } from '../Portrait';
import { useBoarding } from '../use-boarding';
import { AbilitiesPage } from './Abilities';
import { BandPage } from './BandPage';
import { libraryOf, valueOf } from './book';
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
import { CombatPage } from './Combat';
import { SacContext, useSac, type Question, type SacramentoContext, type Tab } from './context';
import { CreationsPage } from './Creations';
import type { DuelState } from './duel';
import { DuelPage } from './DuelPage';
import { GearPage } from './Gear';
import { Guide } from './Guide';
import { lookOf } from './look';
import { MountPage } from './Mount';
import { Paper, TextInput, Window } from './parts';
import { PersonPage } from './Person';
import { Preferences } from './Preferences';
import { RollCards } from './RollCard';
import { cardOf, endCombat, isBlank, sheetOf } from './rules';
import { Store } from './Store';
import { ACTION_SLOTS, MOVE_SLOTS, textOf } from './template-id';
import { WhoColumn } from './Who';
import './sacramento.css';

const TABS: readonly (readonly [Tab, string, string])[] = [
  ['ficha', 'Ficha', 'M2 19q6 3 8 1l1-11q3-4 5-1 2-3 5 1l1 11q3 2 8-1-4 7-14 7T2 19z'],
  ['montaria', 'Montaria', 'M6 29V14a10 10 0 0 1 20 0v15h-6V15a4 5 0 0 0-8 0v14z'],
  ['catalogo', 'Catálogo', 'M3 6q7-3 12 1v20q-5-4-12-1zM29 6q-7-3-12 1v20q5-4 12-1z'],
  ['duelo', 'Duelo', 'M4 7l13-4 6 21-13 4zM22 6l6 2-5 18-1-2zM12 10l5 5-3 6-5-5z'],
  ['bando', 'Bando', 'M15 5 2 28h9l4-9 4 9h11L17 5l3-4h-2l-2 3-2-3h-2zM15 12l1 0-1 3z'],
  ['historia', 'História', 'M27 3Q12 5 8 20L4 29h3l3-6q12-1 15-10l-5 1 6-4q1-4 1-7z'],
  ['criacoes', 'Criações', 'M13 3h6v7h7l-4 5h5v14H5V15h5L6 10h7zM10 19v3h12v-3z'],
];
const THEME_ICON = 'M8 3h16v12H8zM10 17h12v4h-4v8h-4v-8h-4z';
const UNDO_ICON = 'M12 5v6q14 0 15 15-5-8-15-8v6L3 14.500z';
const RailIcon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 32 32" aria-hidden>
    <path fillRule="evenodd" d={path} />
  </svg>
);

const UNDO_MAX = 60;
/** Mudanças seguidas no mesmo campo se desfazem de uma vez. */
const SAME_CHANGE_MS = 1500;
interface Undo {
  label: string;
  before: Changes;
  at: number;
}
const undoStep = (label: string, before: Changes): Undo => ({ label, before, at: Date.now() });

/** A ficha de Sacramento: papel, tinta e a loja em livro, ligada à mesa. */
export function SacramentoSheet({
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
  campaignId,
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
  /** A campanha da ficha, se ela está em uma. */
  campaignId?: string | undefined;
}) {
  useBoarding(onRename ? campaignId : undefined, sheetName, textOf(values, 'conceito'));
  const [tab, setTab] = useState<Tab>('ficha');
  const [duel, setDuel] = useState<DuelState | null>(null);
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
    const timer = setTimeout(() => setSaid({ text: '', id: 0 }), 3600);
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
    if (Object.keys(changes).length === 0) return true;
    if (isTooLong(changes)) {
      say('Não coube na ficha. Encurte algum texto.');
      return false;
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
    return true;
  };
  const last = undo.at(-1);
  const goBack = () => {
    if (!last) return;
    write(last.before);
    setUndo(undo.slice(0, -1));
  };
  const update: SacramentoContext['update'] = (label, change) => {
    const { values: now, library: book } = latest.current;
    const draft = structuredClone(readCharacter(now));
    change(draft, book);
    apply(label, writeCharacter(draft, book));
  };
  const setHomebrew: SacramentoContext['setHomebrew'] = (change) => {
    const now = latest.current.values;
    const next = change(readHomebrew(homebrewText(now)));
    const book = libraryOf(next);
    // Uma criação mudada muda as contas de quem a usa.
    const done = apply('Criações', {
      ...writeHomebrew(next),
      ...writeCharacter(readCharacter(now), book),
    });
    // A escolha do que acabou de ser criado vem logo depois.
    if (done) latest.current = { ...latest.current, library: book };
  };

  // No combate da mesa, o turno é o da iniciativa; fora dele, fica só nesta tela.
  const table = useSheetTurn(sheetId);
  const [ownTurn, setOwnTurn] = useState(FRESH_TURN);
  const now = table?.turn ?? ownTurn;
  const changeTurn = (change: (turn: TurnSpent) => TurnSpent) =>
    table ? table.change(change) : setOwnTurn(change);
  const turn: SacramentoContext['turn'] = {
    spent: now.spent,
    toggle: (slot) => changeTurn((turn) => toggleAction(turn, slot)),
    waiting: table?.canRoll === true && !table.card,
    says: !table
      ? ''
      : table.canRoll && !table.card
        ? 'Puxe a carta de Iniciativa para entrar na ordem.'
        : table.phase === 'preparando'
          ? 'Carta na mesa. O combate vai começar.'
          : `Rodada ${table.round}. ${
              !table.active
                ? `Vez de ${table.who}.`
                : table.own
                  ? 'É a sua vez!'
                  : `É a vez de ${sheetName}.`
            }`,
    next: table?.active
      ? { label: 'Terminar turno', go: table.pass }
      : !table && now.spent.length > 0
        ? { label: 'Novo turno', go: () => setOwnTurn(FRESH_TURN) }
        : undefined,
  };

  const session = useServices().session;
  const connection = useLiveSession();
  const seated = connection.kind === 'jogador' && connection.sheetId === sheetId;
  const view = seated ? connection.duel : null;
  const [settled, setSettled] = useState('');
  const live: SacramentoContext['live'] = seated
    ? {
        view,
        mine: view && sideOf(view, sheetId),
        act: (action) => session.playDuel(action),
        settled: view !== null && settled === view.id,
        settle: () => setSettled(view?.id ?? ''),
      }
    : null;

  const show = (next: ReactNode) => {
    setOver(null);
    setDialog(next);
  };
  const portraitId = useId();
  const face = portrait ? (
    <img src={portrait.src} alt={`Retrato de ${sheetName}`} />
  ) : (
    <Stranger id={portraitId} />
  );
  const context: SacramentoContext = {
    character,
    sheet,
    library,
    homebrew,
    name: sheetName,
    rename: onRename,
    portrait,
    portraitPicker: onRename ? (
      <PortraitPicker
        sheetId={sheetId}
        name={sheetName}
        portrait={portrait}
        face={face}
        className="block size-full rounded-none"
      />
    ) : (
      face
    ),
    notes,
    look,
    update,
    setHomebrew,
    open: show,
    openOver: setOver,
    /** Fecha a de cima; a de baixo segue onde estava. */
    close: () => (over ? setOver(null) : setDialog(null)),
    go: (next) => {
      setTab(next);
      show(null);
      top.current?.scrollIntoView?.({ block: 'start' });
    },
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
    turn,
    spend: (what, count = 1) => {
      const slots = (what === 'acao' ? ACTION_SLOTS : MOVE_SLOTS).slice(
        0,
        what === 'acao' ? sheet.actions : sheet.moves,
      );
      // Fora da própria vez, a mesa não conta.
      if (table && !table.active) return;
      changeTurn((turn) => ({
        ...turn,
        spent: [
          ...turn.spent,
          ...slots.filter((slot) => !turn.spent.includes(slot)).slice(0, count),
        ],
      }));
    },
    sendCard: (card, spent = false) => {
      if (table?.canPlay(spent)) session.playCard(table.id, card, spent);
    },
    taken: table?.taken ?? [],
    canSend: table?.canPlay(false) === true && !table.card,
    duel,
    setDuel,
    live,
    campaignId,
  };
  // A carta puxada fora da ficha (no painel da mesa, ou pelo Mestre) vem para a mão.
  const dealt = table?.own && table.card ? `${table.card}${table.cardSpent ? '!' : ''}` : '';
  const seen = useRef('');
  useEffect(() => {
    if (dealt === seen.current) return;
    seen.current = dealt;
    if (!dealt) return;
    const spent = dealt.endsWith('!');
    const card = spent ? dealt.slice(0, -1) : dealt;
    if (spent ? character.discard === valueOf(card) : cardOf(character) === card) return;
    update('Iniciativa', (now) => {
      now.discard = spent ? valueOf(card) : '';
      now.hand = spent ? [] : [card];
      now.chosen = -1;
    });
  });
  // O combate acabou na mesa: as cartas voltam para o baralho.
  const fighting = seated && connection.initiative !== null;
  const fought = useRef(false);
  useEffect(() => {
    if (fought.current && !fighting && seated) {
      update('Fim do combate', endCombat);
      say('O combate acabou. As cartas voltaram para o baralho.');
    }
    fought.current = fighting;
  });

  const undoing = last?.label.startsWith('campo ') ? 'último texto' : last?.label;
  const title = TABS.find(([id]) => id === tab)?.[1];
  const clear = () => {
    const book = latest.current.library;
    apply('Limpar ficha', writeCharacter(readCharacter({}), book));
    show(null);
  };

  return (
    <SacContext value={context}>
      <RollCards on={values.rola_na_mesa !== true} look={look}>
        <div ref={top} className="sac sac-folha" {...look}>
          <nav className="rail" aria-label="Telas">
            {TABS.map(([id, name, path]) => (
              <button
                key={id}
                type="button"
                className={tab === id ? 'on' : ''}
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => context.go(id)}
              >
                <RailIcon path={path} />
                {name}
              </button>
            ))}
            <span className="esp" />
            <button
              type="button"
              onClick={() =>
                show(
                  <Preferences
                    values={values}
                    apply={(label, changes) => void apply(label, changes)}
                    clear={clear}
                  />,
                )
              }
            >
              <RailIcon path={THEME_ICON} />
              Tema
            </button>
            <button
              type="button"
              className="larga"
              disabled={!last}
              style={last ? undefined : { opacity: 0.35 }}
              title={last ? `Desfazer: ${undoing}` : 'Nada para desfazer'}
              aria-label={last ? `Desfazer: ${undoing}` : 'Nada para desfazer'}
              onClick={goBack}
            >
              <RailIcon path={UNDO_ICON} />
              Desfazer
            </button>
          </nav>
          <div className="miolo">
            <header className="topo">
              {back}
              <h1>Sacramento RPG</h1>
              <i />
              <h1 className="flex-1">{title}</h1>
              {last && (
                <button
                  type="button"
                  className="lk hidden !text-(--bone) max-[820px]:block"
                  aria-label={`Desfazer: ${undoing}`}
                  onClick={goBack}
                >
                  Desfazer
                </button>
              )}
              {tools}
              {menu}
            </header>
            {view && tab !== 'duelo' && (
              <div className="guia preto" role="status">
                <p>
                  {live?.mine === null
                    ? `${view.sides[0].name} e ${view.sides[1].name} estão em duelo.`
                    : `Duelo: você contra ${view.sides[live?.mine === 0 ? 1 : 0].name}!`}
                </p>
                <button type="button" className="bt cmp" onClick={() => context.go('duelo')}>
                  {live?.mine === null ? 'Assistir' : 'Ir ao duelo'}
                </button>
              </div>
            )}
            {tab === 'ficha' && isBlank(character) && (
              <div className="guia preto">
                <p>Ficha em branco. O guia monta tudo em seis passos, ou sai de um tipo pronto.</p>
                <button type="button" className="bt cmp" onClick={() => show(<Guide />)}>
                  Abrir o guia
                </button>
              </div>
            )}
            {tab === 'ficha' && <SheetPage />}
            {tab === 'montaria' && <MountPage />}
            {tab === 'catalogo' && <Store />}
            {tab === 'duelo' && <DuelPage />}
            {tab === 'bando' && <BandPage />}
            {tab === 'historia' && <StoryPage />}
            {tab === 'criacoes' && <CreationsPage />}
          </div>
          {said.text && (
            <div key={said.id} className="aviso" role="status">
              {said.text}
            </div>
          )}
        </div>
        {dialog}
        {over}
        {question && (
          <Window
            title={question.title}
            width={440}
            onClose={() => question.answer(false)}
            footer={
              <>
                <button type="button" className="bt" onClick={() => question.answer(false)}>
                  Cancelar
                </button>
                <button type="button" className="bt cmp" onClick={() => question.answer(true)}>
                  {question.confirm}
                </button>
              </>
            }
          >
            <p>{question.message}</p>
          </Window>
        )}
      </RollCards>
    </SacContext>
  );
}

function TabbedPaper({
  label,
  className,
  pages,
}: {
  label: string;
  className?: string;
  pages: readonly (readonly [string, () => ReactNode])[];
}) {
  const [at, setAt] = useState(0);
  const Page = pages[at]?.[1];
  return (
    <div className="col">
      <Paper label={label} {...(className && { className })}>
        <div className="tabs" role="tablist" aria-label={label}>
          {pages.map(([name], index) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={index === at}
              className={index === at ? 'on' : ''}
              onClick={() => setAt(index)}
            >
              {name}
            </button>
          ))}
        </div>
        {Page && <Page />}
      </Paper>
    </div>
  );
}
const MIDDLE = [
  ['Combate', CombatPage],
  ['Personagem', PersonPage],
] as const;
const RIGHT = [
  ['Habilidades', AbilitiesPage],
  ['Equipamento', GearPage],
] as const;
const SheetPage = () => (
  <main className="meu">
    <WhoColumn />
    <TabbedPaper label="Combate e personagem" className="mei" pages={MIDDLE} />
    <TabbedPaper label="Habilidades e equipamento" pages={RIGHT} />
  </main>
);

function StoryPage() {
  const { character, notes, update } = useSac();
  return (
    <div className="mont">
      <Paper label="História">
        <h2>História</h2>
        <TextInput
          area
          rows={16}
          aria-label="História"
          placeholder="De onde veio, quem deixou para trás e por que ainda anda armado"
          value={character.story}
          onChange={(value) =>
            update('campo história', (now) => {
              now.story = value;
            })
          }
        />
      </Paper>
      {notes && (
        <Paper dark label="Anotações">
          <h2>Anotações</h2>
          {notes}
        </Paper>
      )}
    </div>
  );
}

/** Um desconhecido de chapéu, enquanto não há retrato. */
const Stranger = ({ id }: { id: string }) => (
  <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <defs>
      <radialGradient id={id} cy=".42">
        <stop offset="0" stopColor="#b9a679" />
        <stop offset=".7" stopColor="#6f6148" />
        <stop offset="1" stopColor="#2e2619" />
      </radialGradient>
    </defs>
    <rect width="200" height="250" fill={`url(#${id})`} />
    <path
      fill="#1c1610"
      d="M0 250Q8 186 70 176L73 154Q58 138 60 108H140Q142 138 127 154L130 176Q192 186 200 250Z"
    />
    <path
      fill="#120d09"
      d="M10 98Q42 110 61 98Q63 60 79 54Q100 65 121 54Q137 60 139 98Q158 110 190 98Q164 124 100 120Q36 124 10 98Z"
    />
    <path
      fill="#3a2f20"
      d="M70 178L100 206L130 178L121 170Q100 182 79 170ZM62 90Q100 101 138 90L139 98Q100 109 61 98Z"
    />
  </svg>
);
