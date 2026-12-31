import {
  defaultValue,
  FRESH_TURN,
  initiativeExpression,
  spendActions,
  toggleAction,
  type CompiledTemplate,
  type DerivedValues,
  type FieldOf,
  type FieldValue,
  type ListItem,
  type Portrait,
  type PrimitiveValue,
  type RollResult,
  type SheetValues,
  type TurnSpent,
} from '@tabula/domain';
import { PaletteIcon } from 'lucide-react';
import { toast } from 'sonner';
import {
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { BonusAllies } from '../Allies';
import type { AllyGives } from '../ally';
import { BonusContext } from '../Bonuses';
import { formatNumber } from '../format';
import { PortraitPicker } from '../Portrait';
import { RollContext } from '../roll-context';
import {
  actionText,
  featItem,
  gearItem,
  spellItem,
  TRADITION_LETTERS,
  ownEntries,
  weaponItem,
  type ArmorEntry,
  type FeatEntry,
  type GearEntry,
  type SpellEntry,
  type WeaponEntry,
} from './catalog';
import { CreationEditor, CreationShelf, entriesOf, entryName, type Entry } from './Creations';
import {
  BookList,
  CHOICE_FIELDS,
  ChoiceDialog,
  ItemDialog,
  PickerDialog,
  type ChoiceActions,
} from './dialogs';
import {
  featStep,
  guideOf,
  GUIDE_FIELD,
  meets,
  pickAncestry,
  pickBackground,
  pickClass,
  stepsOf,
  withGuide,
} from './guide';
import { GuideDialog, screenOf, screensOf, summaryOf, type Screen } from './GuideDialog';
import { Header } from './Header';
import { kitChanges } from './kit';
import type { FeatSlot } from './level-parts';
import { ActionGlyph, ClassCard, Icon, type IconName } from './icons';
import { useInitiativeRoll } from '@/components/live/use-initiative-roll';
import { useSheetTurn, useTurnEdges } from '@/components/live/use-sheet-turn';
import { lookOf } from './look';
import { useTextSize } from './use-text-size';
import { Dots, Field, Num, Ranks, Section, Slot, Stepper } from './parts';
import { ProgressionView, type Choice } from './ProgressionView';
import {
  ATTRIBUTES,
  cantripRank,
  ancestryOf,
  castSpell,
  classOf,
  computedOf,
  CONDITIONS,
  conditionValue,
  criticalDamage,
  currentOf,
  creationsOf,
  featureText,
  focusMax,
  hasCondition,
  heal,
  heightened,
  itemFlag,
  itemNumber,
  itemText,
  levelChanges,
  levelGains,
  levelOf,
  listOf,
  maxOf,
  multipleAttack,
  numberOf,
  plain,
  PROFICIENCY_NAMES,
  rankOf,
  recovery,
  rest,
  setValued,
  SKILLS,
  slotsOf,
  strike,
  strikeDamage,
  strikePenalty,
  takeDamage,
  textOf,
  toggleCondition,
  VALUED_CONDITIONS,
  wearArmor,
  withStrikes,
  writeCreations,
  type AncestryData,
  type BackgroundData,
  type Changes,
  type ClassData,
  type CreationKind,
  type ProficiencyId,
} from './rules';
import { SAVES, SideBar, type LifeChange } from './SideBar';
import { ThemePanel } from './ThemePanel';

type Tab =
  | 'combate'
  | 'personagem'
  | 'progressao'
  | 'habilidades'
  | 'equipamento'
  | 'grimorio'
  | 'historia'
  | 'codice';
const TABS: readonly (readonly [Tab, string, IconName])[] = [
  ['personagem', 'Ficha', 'brasao'],
  ['combate', 'Combate', 'espada'],
  ['grimorio', 'Magias', 'brilho'],
  ['equipamento', 'Itens', 'bolsa'],
  ['habilidades', 'Poderes', 'mente'],
  ['historia', 'História', 'pena'],
  ['codice', 'Criações', 'livro'],
];
/** Na tela estreita, as outras ficam no botão Mais. */
const FIXED_TABS = 4;
type ListId = 'ataques' | 'magias' | 'talentos' | 'equipamento' | 'saberes';
type OpenDialog =
  | { kind: 'arma' | 'armadura' | 'item' }
  | { kind: 'escolher'; what: Choice }
  | { kind: 'magia'; rank: number | 'foco' }
  | { kind: 'talento'; slot: FeatSlot }
  | { kind: 'editar'; title: string; list: ListId; item: ListItem | null; start?: Values };
type Values = Record<string, PrimitiveValue>;
/** O editor de uma criação, por cima do que estiver aberto. */
interface OpenEditor {
  kind: CreationKind;
  old?: Entry | undefined;
  start?: Partial<FeatEntry> | Partial<SpellEntry> | undefined;
  /** O que fazer com ela depois de guardada. Sem ele, só guarda. */
  use?: 'escolher' | 'pegar' | undefined;
}
/** As criações que são também uma escolha de quem o personagem é. */
const CHOICE_OF: Partial<Record<CreationKind, Choice>> = {
  ancestralidades: 'ancestralidade',
  antecedentes: 'antecedente',
  classes: 'classe',
};
const FIST: Values = {
  nome: 'Punho',
  auto: true,
  categoria: 'desarmado',
  atributo: 'acuidade',
  dado: '1d4',
  tipo: 'contundente',
  tracos: 'ágil, acuidade, não letal, desarmado',
};
const SCHOOLS = [
  ['a', 'Arcana'],
  ['d', 'Divina'],
  ['o', 'Ocultista'],
  ['p', 'Primal'],
  ['', 'Todas'],
] as const;
/** As magias de cada tradição: cada classe conjura de uma. */
const SchoolChips = ({
  value,
  own,
  onChange,
}: {
  value: string;
  /** A tradição do personagem. */
  own: string;
  onChange: (value: string) => void;
}) => (
  <div className="chips" role="group" aria-label="Tradição da magia">
    {SCHOOLS.map(([id, name]) => (
      <button key={name} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
        {name}
        {own !== '' && own === id && ', a sua'}
      </button>
    ))}
  </div>
);
/** O que a folha mostra depois de um golpe ou de uma magia: o total e o dano para rolar. */
interface Shown {
  title: string;
  total?: number;
  /** O d20 puro: 20 e 1 mudam o grau do resultado. */
  die?: number;
  text?: string;
  damage?: { label: string; expression: string }[];
}

const FEAT_NAMES: Record<string, string> = {
  ancestralidade: 'Talento de ancestralidade',
  classe: 'Talento de classe',
  pericia: 'Talento de perícia',
  geral: 'Talento geral',
  formacao: 'Do antecedente',
  outro: 'Exclusiva',
};
/** Ações comuns do combate: a perícia que rolam, e o que fazem. */
const ACTIONS: readonly (readonly [name: string, cost: string, skill: string, text: string])[] = [
  ['Andar', '1', '', 'Move até o seu Deslocamento.'],
  ['Passo', '1', '', '1,5 m sem provocar reações.'],
  ['Agarrar', '1', 'atletismo', 'Contra a Fortitude. Precisa de uma mão livre. Conta como ataque.'],
  ['Derrubar', '1', 'atletismo', 'Contra os Reflexos. O alvo fica Caído. Conta como ataque.'],
  [
    'Empurrar',
    '1',
    'atletismo',
    'Contra a Fortitude. 1,5 m, ou 3 m no crítico. Conta como ataque.',
  ],
  ['Desarmar', '1', 'atletismo', 'Contra os Reflexos. Conta como ataque.'],
  ['Desmoralizar', '1', 'intimidacao', 'Contra a Vontade, até 9 m. O alvo fica Amedrontado 1.'],
  ['Fintar', '1', 'enganacao', 'Contra a Percepção. O alvo fica Desprevenido contra você.'],
  ['Acrobacia no Espaço', '1', 'acrobatismo', 'Contra os Reflexos: passa pelo espaço do inimigo.'],
  ['Esconder-se', '1', 'furtividade', 'Contra a Percepção de quem procura.'],
  [
    'Tratar Ferimentos',
    '10 min',
    'medicina',
    'CD 15: 2d8 de cura. Uma vez por hora em cada pessoa.',
  ],
];
const ATTACK_ACTIONS = new Set(['Agarrar', 'Derrubar', 'Empurrar', 'Desarmar']);
const COINS = [
  ['pl', 'Platina'],
  ['po', 'Ouro'],
  ['pp', 'Prata'],
  ['pc', 'Cobre'],
] as const;
const PROFICIENCY_LISTS: readonly (readonly [string, readonly ProficiencyId[]])[] = [
  ['Ataques', ['desarmado', 'simples', 'marcial', 'avancada']],
  ['Defesas', ['sem', 'leve', 'media', 'pesada']],
  ['Classe e magia', ['classe', 'magia']],
];
const STRIKE_ALLY = 'aliado_ataque';
const ALLY_GIVES: AllyGives = [
  ['Perícias', SKILLS.map(({ id, name }) => [id, name] as const)],
  [
    'Números',
    [
      ['percepcao', 'Percepção e iniciativa'],
      [STRIKE_ALLY, 'Golpes'],
      ['fortitude', 'Fortitude'],
      ['reflexos', 'Reflexos'],
      ['vontade', 'Vontade'],
      ['ca', 'CA'],
      ['cd_classe', 'CD de classe'],
      ['ataque_magia', 'Ataque de magia'],
      ['cd_magia', 'CD de magia'],
    ],
  ],
];
const d20 = (bonus: number) => `1d20${bonus < 0 ? bonus : `+${bonus}`}`;
const sentence = (parts: readonly (string | false | undefined)[]) =>
  parts.filter(Boolean).join('. ');
const isDice = (text: string) => /^\d*d\d+(\s*[+-]\s*(\d*d)?\d+)*$/i.test(text.trim());

const ACTIONS_PER_TURN = 3;

export function PathfinderSheet({
  sheetId,
  sheetName,
  onRename,
  portrait,
  compiled,
  values,
  derived,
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
  /** Da página: o botão de voltar, os dados, os bônus e o menu da ficha entram na barra. */
  back: ReactNode;
  tools: ReactNode;
  menu: ReactNode;
}) {
  const roller = useContext(RollContext);
  const [tab, setTab] = useState<Tab>(() => (textOf(values, 'classe') ? 'combate' : 'personagem'));
  // Uma ficha em branco de quem joga já abre no guia que monta o personagem.
  const [guideAt, setGuideAt] = useState<Screen | null>(() =>
    onRename && !textOf(values, 'classe') && !textOf(values, 'ancestralidade')
      ? 'ancestralidade'
      : null,
  );
  const [editor, setEditor] = useState<OpenEditor | null>(null);
  /** A tradição que a lista de magias mostra; `null` é a do personagem. */
  const [school, setSchool] = useState<string | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [colors, setColors] = useState(false);
  const [sideOpen, setSideOpen] = useState(false);
  const [moreTabs, setMoreTabs] = useState(false);
  const [said, setSaid] = useState('');
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const [shelf, setShelf] = useState<'talentos' | 'magias' | 'armas' | 'armaduras' | 'itens'>(
    'talentos',
  );
  const [onlyAllowed, setOnlyAllowed] = useState(true);
  const [archetypes, setArchetypes] = useState(false);
  const [undo, setUndo] = useState<Changes[]>([]);
  const [shown, setShown] = useState<Shown | null>(null);
  // No combate da mesa, o turno é o da iniciativa; fora dele, fica só nesta tela.
  const table = useSheetTurn(sheetId);
  const [ownTurn, setOwnTurn] = useState(FRESH_TURN);
  const turn = table?.turn ?? ownTurn;
  const changeTurn = (change: (now: TurnSpent) => TurnSpent) =>
    table ? table.change(change) : setOwnTurn(change);
  // Fora da própria vez, o golpe é uma reação e sai sem penalidade.
  const offTurn = table?.phase === 'combate' && !table.active;
  /** Fora da mesa, quem joga diz quando o turno começa e termina. */
  const inTurn = turn.started === true && !turn.ended;
  const actionsLeft = ACTIONS_PER_TURN - turn.spent.length;
  const attacksMade = offTurn ? 0 : Math.min(2, turn.attacks);

  // O resultado de uma rolagem chega depois (a pessoa arremessa os dados): vale sobre a ficha
  // daquele momento, não a de quando o botão foi tocado.
  const latest = useRef({ values, derived });
  useLayoutEffect(() => {
    latest.current = { values, derived };
  });

  const initiative = initiativeExpression(compiled, values, derived);
  const rollInitiative = useInitiativeRoll();

  const textSize = useTextSize();
  const theme = lookOf(values);
  const look = {
    ...theme,
    style: { ...theme.style, '--zoom': textSize / 100 } as CSSProperties,
  };
  const level = levelOf(values);
  const entry = classOf(values);
  const ancestry = ancestryOf(values);
  const life = currentOf(values, 'pv');
  const maxLife = maxOf(derived, 'pv');
  const calc = (id: string) => computedOf(derived, id);
  // Sistemas de uma versão antiga (uma campanha ainda não atualizada) não têm estes campos.
  const has = (id: string) => compiled.fieldsById.has(id);

  const write = (changes: Changes) => {
    for (const [id, value] of Object.entries(changes)) if (has(id)) onChange(id, value);
  };
  const apply = (changes: Changes) => {
    const now = latest.current.values;
    // Nível, atributo ou proficiência mudou: os golpes que contam sozinhos acompanham.
    const all = withStrikes(now, changes);
    const before: Changes = {};
    for (const id of Object.keys(all)) {
      const field = compiled.fieldsById.get(id);
      const old = now[id] ?? (field && defaultValue(field));
      if (old !== undefined && old !== null) before[id] = old;
    }
    setUndo((list) => [...list.slice(-29), before]);
    write(all);
  };
  const goBack = () => {
    const last = undo.at(-1);
    if (!last) return;
    write(last);
    setUndo(undo.slice(0, -1));
    setSaid('');
  };
  const close = () => setDialog(null);
  const roll = (label: string, expression: string, onResult?: (result: RollResult) => void) =>
    roller?.roll(label, expression, onResult);
  const check = (label: string, bonus: number) => roll(label, d20(bonus));
  const spend = (actions: number, attacks = 0) =>
    changeTurn((now) =>
      offTurn
        ? { ...now, reaction: true }
        : {
            ...spendActions(now, actions, ACTIONS_PER_TURN),
            attacks: Math.min(2, now.attacks + attacks),
          },
    );
  const addItem = (list: ListId, item: Values) =>
    apply({ [list]: [...listOf(latest.current.values, list), { id: newItemId(), values: item }] });
  const edit = (title: string, list: ListId, item: ListItem | null, start?: Values) =>
    setDialog({ kind: 'editar', title, list, item, ...(start && { start }) });
  const updateItem = (list: ListId, id: string, changes: Values) =>
    apply({
      [list]: listOf(values, list).map((item) =>
        item.id === id ? { ...item, values: { ...item.values, ...changes } } : item,
      ),
    });

  // ---------- Turno, golpes e magias ----------

  const startTurn = () => {
    const stunned = conditionValue(values, 'atordoado');
    const lost = Math.min(ACTIONS_PER_TURN, conditionValue(values, 'lento') + stunned);
    // Na mesa, o turno já começa limpo, e algo pode ter sido gasto antes de a ficha abrir.
    changeTurn((now) => ({
      ...spendActions(table ? now : FRESH_TURN, lost, ACTIONS_PER_TURN),
      started: true,
    }));
    setShown(null);
    // O escudo erguido vale até o começo do turno seguinte.
    const changes: Changes = {
      ...(stunned > 0 && setValued(values, 'atordoado', 0)),
      ...(values.escudo_erguido === true && { escudo_erguido: false }),
    };
    if (Object.keys(changes).length > 0) apply(changes);
  };
  const endTurn = () => {
    const fear = conditionValue(values, 'amedrontado');
    if (fear > 0) apply(setValued(values, 'amedrontado', fear - 1));
    changeTurn((now) => ({ ...now, ...(!table && { spent: [0, 1, 2] }), ended: true }));
  };
  useTurnEdges(table, startTurn, endTurn);
  const showAttack = (title: string, damage: Shown['damage']) => (result: RollResult) => {
    const die = result.terms.flatMap((term) =>
      term.kind === 'dados'
        ? term.results.filter((one) => !one.dropped).map(({ value }) => value)
        : [],
    )[0];
    setShown({ title, total: result.total, ...(die && { die }), damage: damage ?? [] });
  };
  // O que os aliados somam nos golpes, que não são um campo da ficha.
  const helped = useContext(BonusContext).get(STRIKE_ALLY)?.total ?? 0;
  const attack = (weapon: ListItem) => {
    const name = itemText(weapon, 'nome') || 'Golpe';
    const bonus =
      strike(values, weapon).bonus +
      helped +
      strikePenalty(values, derived, weapon) +
      multipleAttack(weapon, attacksMade);
    const damage = strikeDamage(values, weapon);
    const extra = itemText(weapon, 'extra').match(/\d*d\d+(?:\s*\+\s*\d+)?/i)?.[0];
    const traits = itemText(weapon, 'tracos');
    const options = isDice(damage)
      ? [
          { label: 'Dano', expression: [damage, extra].filter(Boolean).join('+') },
          {
            label: 'Crítico',
            expression: criticalDamage(
              [damage, extra].filter(Boolean).join('+'),
              traits,
              itemNumber(weapon, 'golpeadora'),
            ),
          },
        ]
      : [];
    roll(name, d20(bonus), (result) => {
      showAttack(name, options)(result);
      spend(1, 1);
    });
  };
  const cast = (spell: ListItem) => {
    const name = itemText(spell, 'nome') || 'Magia';
    const rank = itemNumber(spell, 'nivel');
    const isAttack = /ataque/i.test(`${itemText(spell, 'defesa')} ${itemText(spell, 'tracos')}`);
    // Quem conjura do repertório usa um espaço maior quando os do grau acabam.
    const slot =
      values.espontanea === true
        ? (slotsOf(values).find((one) => one.rank >= rank && one.left > 0)?.rank ?? rank)
        : rank;
    const changes = castSpell(values, spell, slot);
    if (!changes) {
      setShown({
        title: name,
        text: itemFlag(spell, 'foco') ? 'Sem pontos de foco.' : `Sem espaços de ${rank}º grau.`,
      });
      return;
    }
    // O truque cresce com o nível; a magia, com o espaço gasto.
    const damage = heightened(
      itemText(spell, 'dano').trim(),
      itemText(spell, 'descricao'),
      rank === 0 ? cantripRank(level) - 1 : slot - rank,
    );
    const options = isDice(damage)
      ? [
          { label: 'Dano', expression: damage },
          ...(isAttack ? [{ label: 'Crítico', expression: criticalDamage(damage, '') }] : []),
        ]
      : [];
    apply(changes);
    spend(Number(/^\d/.exec(itemText(spell, 'acoes'))?.[0] ?? 0));
    if (isAttack) {
      roll(name, d20(calc('ataque_magia') + (attacksMade > 0 ? -5 * attacksMade : 0)), (result) => {
        showAttack(name, options)(result);
        if (!offTurn) spend(0, 1);
      });
      return;
    }
    const defense = itemText(spell, 'defesa');
    setShown({
      title: name,
      text: sentence([
        defense ? `${defense}, CD ${calc('cd_magia')}` : `CD ${calc('cd_magia')}`,
        slot > rank && `Gastou um espaço de ${slot}º grau`,
      ]),
      damage: options,
    });
  };
  const changeLife = (kind: LifeChange, amount: number) => {
    const { values: now, derived: numbers } = latest.current;
    const changes =
      kind === 'cura'
        ? heal(now, numbers, amount)
        : kind === 'temporario'
          ? { pv_temp: Math.max(numberOf(now, 'pv_temp'), amount) }
          : takeDamage(now, numbers, amount, kind === 'critico');
    const left = currentOf({ ...now, ...changes }, 'pv');
    apply(changes);
    setSaid(
      kind === 'temporario'
        ? `Agora tem ${numberOf({ ...now, ...changes }, 'pv_temp')} PV temporários.`
        : `${kind === 'cura' ? 'Curou' : 'Levou'} ${amount}: de ${currentOf(now, 'pv')} para ${left} PV.`,
    );
  };
  const nightOff = () => {
    const changes = rest(values, derived);
    apply(changes);
    setSaid(
      `Uma noite de descanso: de ${life} para ${currentOf({ ...values, ...changes }, 'pv')} PV. Magias e foco de volta.`,
    );
  };
  const raiseShield = () => {
    const raised = values.escudo_erguido === true;
    if (!raised) spend(1);
    apply({ escudo_erguido: !raised });
  };
  const setLevel = (next: number) => {
    apply(withGuide(values, levelChanges(values, next), guideOf(values)));
    if (next > level) setGuideAt(`nivel-${next}`);
  };
  const recover = () =>
    roll('Teste de recuperação', '1d20', ({ total }) => {
      const { values: now, derived: numbers } = latest.current;
      const changes = recovery(now, numbers, total);
      apply(changes);
      const left = currentOf({ ...now, ...changes }, 'moribundo');
      setShown({
        title: 'Teste de recuperação',
        total,
        text:
          left === 0
            ? 'Estabilizou. Segue inconsciente, com 0 PV.'
            : left >= maxOf(numbers, 'moribundo')
              ? 'Morreu. Um ponto heroico ainda evita, se houver.'
              : `CD ${10 + currentOf(now, 'moribundo')}. Moribundo ${left}.`,
      });
    });

  const face = portrait ? (
    <img src={portrait.src} alt={`Retrato de ${sheetName}`} />
  ) : (
    <ClassCard id={entry?.emblema ?? entry?.id ?? ''} />
  );
  const pending = stepsOf(values).filter(
    ({ id, done }) =>
      !done && (has(GUIDE_FIELD) || !['atributos', 'pericias', 'pericia'].includes(id)),
  );
  const openGuide = () => {
    const [first] = pending;
    setGuideAt(first ? screenOf(first) : 'ancestralidade');
  };
  const blank = !textOf(values, 'classe') && !textOf(values, 'ancestralidade');

  // ---------- Combate ----------

  const strikes = listOf(values, 'ataques');
  const readySpells = listOf(values, 'magias').filter(
    (spell) =>
      itemNumber(spell, 'nivel') === 0 ||
      itemFlag(spell, 'foco') ||
      values.espontanea === true ||
      (itemFlag(spell, 'preparada') && !itemFlag(spell, 'usada')),
  );
  const spellRow = (spell: ListItem, extra?: ReactNode) => {
    const name = itemText(spell, 'nome');
    return (
      <details key={spell.id} className="sp" data-gasta={itemFlag(spell, 'usada') || undefined}>
        <summary>
          <span className="lv">
            {itemFlag(spell, 'foco') ? 'F' : itemNumber(spell, 'nivel') || 'T'}
          </span>
          <b>{name}</b>
          <span className="ac">
            <ActionGlyph cost={itemText(spell, 'acoes')} />
          </span>
          <span className="mut">
            {[itemText(spell, 'defesa'), itemText(spell, 'dano')].filter(Boolean).join(', ')}
          </span>
          {extra}
          <button
            type="button"
            className="btn"
            aria-label={`Conjurar ${name}`}
            onClick={(event) => {
              event.preventDefault();
              cast(spell);
            }}
          >
            Conjurar
          </button>
        </summary>
        <div>
          <p className="mut">
            {sentence([
              actionText(itemText(spell, 'acoes')),
              itemText(spell, 'alcance'),
              itemText(spell, 'area'),
              itemText(spell, 'alvo'),
              itemText(spell, 'duracao'),
              itemText(spell, 'tracos'),
            ])}
          </p>
          <p>{itemText(spell, 'descricao')}</p>
          <button type="button" className="lnk" onClick={() => edit('Magia', 'magias', spell)}>
            Editar
          </button>
        </div>
      </details>
    );
  };
  const active = [
    ...VALUED_CONDITIONS.map((one) => ({ ...one, value: conditionValue(values, one.id) })),
    ...CONDITIONS.map((one) => ({ ...one, value: hasCondition(values, one.id) ? -1 : 0 })),
  ].filter(({ value }) => value !== 0);
  const combat = (
    <>
      <section className="turn" aria-label="Seu turno">
        <div>
          <h2 className="h2">Seu turno</h2>
          <div className="gems" role="group" aria-label={`Ações: restam ${actionsLeft}`}>
            <span className="flex">
              {[0, 1, 2].map((index) => (
                <button
                  key={index}
                  type="button"
                  className="gem"
                  aria-pressed={!turn.spent.includes(index)}
                  aria-label={`Ação ${index + 1}`}
                  onClick={() => changeTurn((now) => toggleAction(now, index))}
                >
                  <i />
                </button>
              ))}
            </span>
            <button
              type="button"
              className="react"
              aria-pressed={!turn.reaction}
              onClick={() => changeTurn((now) => ({ ...now, reaction: !now.reaction }))}
            >
              <ActionGlyph cost="r" size={17} /> Reação
            </button>
          </div>
        </div>
        <div className="turn-b">
          {initiative && (!table || table.canRoll) && (
            <button
              type="button"
              className={table ? 'btn main' : 'btn'}
              onClick={() => void rollInitiative(initiative)}
            >
              Rolar iniciativa
            </button>
          )}
          {!table && !inTurn && (
            <button type="button" className="btn main" onClick={startTurn}>
              Começar turno
            </button>
          )}
          {(table ? table.active : inTurn) && (
            <button type="button" className="btn main" onClick={table ? table.pass : endTurn}>
              Terminar turno
            </button>
          )}
          {table && (
            <p role="status">
              {table.phase === 'preparando'
                ? 'O combate vai começar.'
                : `Rodada ${table.round}. ${
                    !table.active
                      ? `Vez de ${table.who}.`
                      : table.own
                        ? 'É a sua vez!'
                        : `É a vez de ${sheetName}.`
                  }`}
            </p>
          )}
          <p>
            {offTurn
              ? 'Fora da sua vez, um golpe gasta a reação.'
              : !table && !inTurn
                ? 'Comece quando for a sua vez. Na mesa ao vivo, isso acontece sozinho.'
                : actionsLeft === 0
                  ? 'Sem ações até o próximo turno.'
                  : `${actionsLeft === 1 ? 'Resta 1 ação' : `Restam ${actionsLeft} ações`}. Golpes e magias gastam sozinhos.`}
          </p>
        </div>
      </section>

      <Section
        title="Ataques"
        actions={
          <button type="button" className="lnk" onClick={() => setDialog({ kind: 'arma' })}>
            Pôr arma
          </button>
        }
      >
        {strikes.length === 0 && <p className="mut">Nenhuma arma ainda.</p>}
        {strikes.map((weapon) => {
          const base =
            strike(values, weapon).bonus + helped + strikePenalty(values, derived, weapon);
          const name = itemText(weapon, 'nome');
          const damage = strikeDamage(values, weapon);
          return (
            <article key={weapon.id} className="atk">
              <div>
                <h3>
                  <button type="button" onClick={() => edit('Golpe', 'ataques', weapon)}>
                    {name || 'Golpe'}
                  </button>
                </h3>
                <button
                  type="button"
                  className="dm"
                  aria-label={`Rolar o dano de ${name}, ${damage}`}
                  disabled={!isDice(damage)}
                  onClick={() => roll(`Dano: ${name}`, damage)}
                >
                  {damage || 'Sem dano'} {itemText(weapon, 'tipo')}
                </button>
                <p className="mut">
                  {[itemText(weapon, 'tracos'), itemText(weapon, 'alcance')]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <div className="hits" role="group" aria-label="Qual ataque do turno">
                {['1º', '2º', '3º'].map((label, index) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={attacksMade === index}
                    onClick={() => changeTurn((now) => ({ ...now, attacks: index }))}
                  >
                    <small>{label}</small>
                    {formatNumber(base + multipleAttack(weapon, index), true)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn main"
                aria-label={`Atacar com ${name}, ${formatNumber(base + multipleAttack(weapon, attacksMade), true)}`}
                onClick={() => attack(weapon)}
              >
                Golpear
              </button>
            </article>
          );
        })}
      </Section>

      {readySpells.length > 0 && (
        <Section
          title="Magias"
          actions={
            <span className="mut">
              Ataque {formatNumber(calc('ataque_magia'), true)}, CD {calc('cd_magia')}
            </span>
          }
        >
          {readySpells.map((spell) => spellRow(spell))}
        </Section>
      )}

      <Section title="Condições">
        {active.length > 0 ? (
          <div className="conds">
            {active.map(({ id, name, text, value }) => (
              <div key={id}>
                <div>
                  <b>
                    {name}
                    {value > 0 && ` ${value}`}
                  </b>
                  {value > 0 && (
                    <>
                      <button
                        type="button"
                        aria-label={`Baixar ${name}`}
                        onClick={() => apply(setValued(values, id, value - 1))}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        aria-label={`Aumentar ${name}`}
                        disabled={value >= 4}
                        onClick={() => apply(setValued(values, id, value + 1))}
                      >
                        +
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    aria-label={`Tirar ${name}`}
                    onClick={() =>
                      apply(value > 0 ? setValued(values, id, 0) : toggleCondition(values, id))
                    }
                  >
                    ×
                  </button>
                </div>
                <p>{text}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mut">Nenhuma. O que for posto aqui já muda os números da ficha.</p>
        )}
        <details className="dobra">
          <summary>Pôr uma condição</summary>
          <div className="pick">
            {[...VALUED_CONDITIONS, ...CONDITIONS]
              .filter(({ id }) => !active.some((one) => one.id === id))
              .map(({ id, name, text }) => (
                <button
                  key={id}
                  type="button"
                  title={text}
                  onClick={() =>
                    apply(
                      VALUED_CONDITIONS.some((one) => one.id === id)
                        ? setValued(values, id, 1)
                        : toggleCondition(values, id),
                    )
                  }
                >
                  {name}
                </button>
              ))}
          </div>
        </details>
      </Section>

      <Section title="Outras ações">
        <div className="acts">
          {ACTIONS.map(([name, cost, skill, text]) => {
            const bonus = skill
              ? calc(skill) + (ATTACK_ACTIONS.has(name) ? -5 * attacksMade : 0)
              : 0;
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  if (skill) check(name, bonus);
                  if (cost === '1') spend(1, ATTACK_ACTIONS.has(name) ? 1 : 0);
                }}
              >
                <span>
                  <b>{name}</b>
                  {cost === '1' ? <ActionGlyph cost="1" /> : <small className="mut">{cost}</small>}
                  {skill && <em>{formatNumber(bonus, true)}</em>}
                </span>
                <span className="mut">{text}</span>
              </button>
            );
          })}
        </div>
      </Section>
    </>
  );

  // ---------- Personagem ----------

  const line = (id: string, label: string, rows?: number, placeholder?: string) =>
    has(id) && (
      <Field
        label={label}
        value={textOf(values, id)}
        rows={rows}
        placeholder={placeholder}
        onChange={(value) => apply({ [id]: value })}
      />
    );
  const number = (id: string, label: string, max: number) =>
    has(id) && (
      <Stepper
        label={label}
        value={numberOf(values, id)}
        max={max}
        onChange={(value) => apply({ [id]: value })}
      />
    );
  const choose = (what: Choice) => setDialog({ kind: 'escolher', what });
  const identity: (readonly [Choice, IconName, string])[] = [
    ['ancestralidade', 'ancestralidade', 'Ancestralidade'],
    ['heranca', 'ancestralidade', 'Herança'],
    ['antecedente', 'antecedente', 'Antecedente'],
    ['classe', 'classe', 'Classe'],
    ...(entry?.subclasse || textOf(values, 'subclasse')
      ? [['caminho', 'classe', entry?.subclasse?.rotulo ?? 'Caminho da classe'] as const]
      : []),
  ];
  const character = (
    <>
      {pending.length > 0 && (
        <section className="guide" aria-label="Próximo passo">
          <div className="gn">
            <div>
              <h2 className="h2">
                {blank ? 'Ficha em branco' : `Falta escolher ${pending.length}`}
              </h2>
              <p className="mut">
                {blank ? 'O guia faz uma pergunta por vez e preenche a ficha.' : summaryOf(pending)}
              </p>
            </div>
            <button type="button" className="btn main" onClick={openGuide}>
              {blank ? 'Abrir o guia' : 'Continuar'}
            </button>
          </div>
        </section>
      )}
      <Section
        title="Identidade"
        actions={
          pending.length === 0 && (
            <button type="button" className="lnk" onClick={openGuide}>
              Abrir o guia
            </button>
          )
        }
      >
        <div className="ident">
          {onRename ? (
            <PortraitPicker
              sheetId={sheetId}
              name={sheetName}
              portrait={portrait}
              face={face}
              className="retrato"
            />
          ) : (
            <span className="retrato">{face}</span>
          )}
          <div className="grid min-w-0 flex-1 gap-3">
            <div className="grade2">
              {identity.map(([what, icon, label]) => (
                <Slot
                  key={what}
                  icon={icon}
                  label={label}
                  value={textOf(values, CHOICE_FIELDS[what])}
                  onClick={() => choose(what)}
                />
              ))}
            </div>
            <div className="campos">
              {line('jogador', 'Jogador')}
              {line('idiomas', 'Idiomas')}
              {line('tracos', 'Traços e sentidos')}
            </div>
          </div>
        </div>
      </Section>
      <Section title="Atributos">
        <div className="atribs">
          {ATTRIBUTES.map(({ id, name, short }) => (
            <div key={id} data-chave={textOf(values, 'atributo_chave') === id}>
              <span className="orbe">
                <small>{short}</small>
                <Num
                  label={name}
                  value={numberOf(values, id)}
                  min={-5}
                  max={10}
                  signed
                  onChange={(value) => apply({ [id]: value })}
                />
              </span>
              <span className="mut">{name}</span>
            </div>
          ))}
        </div>
      </Section>
      <div className="colunas">
        <div>
          <Section title="Perícias">
            <p className="mut mb-2">
              Toque no nome para rolar. T é treinado, E especialista, M mestre e L lendário.
            </p>
            {[
              ...SAVES.filter(([id]) => id === 'percepcao').map(([id, name]) => ({
                id: id as string,
                name: name as string,
                attribute: 'sab',
              })),
              ...SKILLS,
            ].map(({ id, name, attribute }) => (
              <div key={id} className="per" data-grau={rankOf(values, id)}>
                <button
                  type="button"
                  aria-label={`Rolar ${name}, ${formatNumber(calc(id), true)}`}
                  onClick={() => check(name, calc(id))}
                >
                  {name}
                  <small>{attribute.toUpperCase()}</small>
                </button>
                <Ranks
                  label={name}
                  rank={rankOf(values, id)}
                  onChange={(rank) => apply({ [`prof_${id}`]: rank })}
                />
                <b>{formatNumber(calc(id), true)}</b>
              </div>
            ))}
          </Section>
        </div>
        <div>
          <Section
            title="Saberes"
            actions={
              <button type="button" className="lnk" onClick={() => edit('Saber', 'saberes', null)}>
                Pôr saber
              </button>
            }
          >
            {listOf(values, 'saberes').length === 0 && <p className="mut">Nenhum ainda.</p>}
            {listOf(values, 'saberes').map((lore) => {
              const name = itemText(lore, 'nome');
              const bonus = itemNumber(lore, 'bonus') - calc('pen_mental');
              return (
                <div key={lore.id} className="per">
                  <button
                    type="button"
                    aria-label={`Rolar ${name}, ${formatNumber(bonus, true)}`}
                    onClick={() => check(name, bonus)}
                  >
                    {name}
                  </button>
                  <button
                    type="button"
                    className="lnk"
                    aria-label={`Editar ${name}`}
                    onClick={() => edit('Saber', 'saberes', lore)}
                  >
                    Editar
                  </button>
                  <b>{formatNumber(bonus, true)}</b>
                </div>
              );
            })}
          </Section>
          <details className="dobra">
            <summary>Ajustes finos: proficiências, vida e movimento</summary>
            <Section title="Proficiências">
              {PROFICIENCY_LISTS.flatMap(([, ids]) => ids)
                .filter((id) => has(`prof_${id}`))
                .map((id) => (
                  <div key={id} className="per" data-grau={rankOf(values, id)}>
                    <span className="flex-1">{PROFICIENCY_NAMES[id]}</span>
                    <Ranks
                      label={PROFICIENCY_NAMES[id]}
                      rank={rankOf(values, id)}
                      onChange={(rank) =>
                        apply({
                          [`prof_${id}`]: rank,
                          ...((textOf(values, 'armadura_tipo') || 'sem') === id && {
                            prof_armadura: rank,
                          }),
                        })
                      }
                    />
                  </div>
                ))}
            </Section>
            <Section title="Vida e movimento">
              <div className="contas">
                {number('pv_ancestralidade', 'PV da ancestralidade', 30)}
                {number('pv_classe', 'PV da classe', 20)}
                {number('pv_extra', 'PV extras', 200)}
                <div>
                  <span>Deslocamento</span>
                  <span className="passos" role="group" aria-label="Deslocamento">
                    <button
                      type="button"
                      aria-label="Deslocamento: menos"
                      onClick={() =>
                        apply({ deslocamento: Math.max(0, numberOf(values, 'deslocamento') - 1.5) })
                      }
                    >
                      −
                    </button>
                    <b>{formatNumber(numberOf(values, 'deslocamento'))} m</b>
                    <button
                      type="button"
                      aria-label="Deslocamento: mais"
                      onClick={() =>
                        apply({ deslocamento: numberOf(values, 'deslocamento') + 1.5 })
                      }
                    >
                      +
                    </button>
                  </span>
                </div>
              </div>
            </Section>
          </details>
        </div>
      </div>
    </>
  );

  const showsMagic =
    entry?.magia !== undefined ||
    (!entry && textOf(values, 'classe') !== '') ||
    listOf(values, 'magias').length > 0 ||
    slotsOf(values).some(({ max }) => max > 0);

  // ---------- Habilidades ----------

  const feats = listOf(values, 'talentos');
  const abilities = [
    ...(textOf(values, 'ancestralidade')
      ? [
          {
            group: 'Ancestralidade',
            title: textOf(values, 'ancestralidade'),
            tag: textOf(values, 'heranca') || 'Traços do povo',
            text: sentence([textOf(values, 'tracos'), textOf(values, 'idiomas')]),
            item: null,
          },
        ]
      : []),
    ...(entry
      ? Array.from({ length: level }, (_, index) =>
          levelGains(entry, index + 1).features.map((title) => ({
            group: 'Classe',
            title,
            tag: `Nível ${index + 1}`,
            text: featureText(entry, index + 1, title),
            item: null,
          })),
        ).flat()
      : []),
    ...[...feats]
      .sort((a, b) => itemNumber(a, 'nivel') - itemNumber(b, 'nivel'))
      .map((item) => ({
        group: itemText(item, 'tipo') === 'outro' ? 'Exclusivas' : 'Talentos',
        title: itemText(item, 'nome'),
        tag: `${FEAT_NAMES[itemText(item, 'tipo')] ?? 'Talento'}, nível ${itemNumber(item, 'nivel')}${itemNumber(item, 'nivel') > level ? ', planejado' : ''}`,
        text: itemText(item, 'descricao'),
        item,
      })),
  ];
  const wanted = plain(search);
  const groups = ['Classe', 'Ancestralidade', 'Talentos', 'Exclusivas'];
  const skillful = (
    <>
      <Section
        title="Habilidades do personagem"
        actions={
          <>
            <button type="button" className="btn" onClick={() => setTab('progressao')}>
              Ver nível por nível
            </button>
            {!showsMagic && (
              <button type="button" className="lnk" onClick={() => setTab('grimorio')}>
                Tem magia ou foco
              </button>
            )}
          </>
        }
      >
        <input
          type="search"
          className="busca"
          aria-label="Buscar habilidade ou talento"
          placeholder="Buscar habilidade, talento ou palavra da descrição"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="pick" role="group" aria-label="Mostrar">
          {['', ...groups].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={group === name}
              onClick={() => setGroup(name)}
            >
              {name || 'Tudo'}{' '}
              {name ? abilities.filter((one) => one.group === name).length : abilities.length}
            </button>
          ))}
        </div>
      </Section>
      {abilities.length === 0 && (
        <p className="mut">Nada ainda. O que for escolhido no guia aparece reunido aqui.</p>
      )}
      {groups
        .filter((name) => !group || group === name)
        .map((name) => ({
          name,
          list: abilities.filter(
            (one) =>
              one.group === name &&
              (!wanted || plain(`${one.title} ${one.tag} ${one.text}`).includes(wanted)),
          ),
        }))
        .filter(({ list }) => list.length > 0)
        .map(({ name, list }) => (
          <Section key={name} title={name}>
            <div className="cartoes">
              {list.map(({ title, tag, text, item }, index) => {
                const body = (
                  <>
                    <em>{tag}</em>
                    <b>{title}</b>{' '}
                    {item && <ActionGlyph cost={itemText(item, 'acoes')} size={13} />}
                    {text && <p>{text}</p>}
                  </>
                );
                return item ? (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => edit('Talento', 'talentos', item)}
                  >
                    {body}
                  </button>
                ) : (
                  <div key={`${title}:${index}`}>{body}</div>
                );
              })}
            </div>
          </Section>
        ))}
    </>
  );

  // ---------- Grimório ----------

  const spells = listOf(values, 'magias');
  const slots = slotsOf(values);
  const spontaneous = values.espontanea === true;
  const topRank = Math.max(1, ...slots.filter(({ max }) => max > 0).map(({ rank }) => rank));
  const addSpell = (rank: number | 'foco') => (
    <button
      type="button"
      className="lnk"
      aria-label={
        rank === 'foco'
          ? 'Pôr magia de foco'
          : rank === 0
            ? 'Pôr truque'
            : `Pôr magia de ${rank}º círculo`
      }
      onClick={() => setDialog({ kind: 'magia', rank })}
    >
      Pôr magia
    </button>
  );
  const spellsHere = (rank: number | 'foco') =>
    (rank === 'foco' ? spells.filter((spell) => itemFlag(spell, 'foco')) : ofRank(rank))
      .map((spell) => itemText(spell, 'nome'))
      .join(', ');
  const prepare = (spell: ListItem) =>
    !spontaneous && (
      <button
        type="button"
        className="btn"
        aria-pressed={itemFlag(spell, 'preparada')}
        onClick={(event) => {
          event.preventDefault();
          updateItem('magias', spell.id, {
            preparada: !itemFlag(spell, 'preparada'),
            usada: false,
          });
        }}
      >
        {itemFlag(spell, 'usada') ? 'Gasta' : 'Preparada'}
      </button>
    );
  const ofRank = (rank: number) =>
    spells.filter((spell) => itemNumber(spell, 'nivel') === rank && !itemFlag(spell, 'foco'));
  const circle = (rank: number | 'foco', title: string, list: ReactNode) => (
    <div key={rank}>
      <div className="circulo">
        <h3 className="h3">{title}</h3>
        {addSpell(rank)}
      </div>
      {list}
    </div>
  );
  const grimoire = (
    <>
      <Section title="Conjuração">
        <div className="linha items-end">
          <div className="caixas">
            <button
              type="button"
              className="caixa"
              aria-label={`Rolar ataque de magia, ${formatNumber(calc('ataque_magia'), true)}`}
              onClick={() => check('Ataque de magia', calc('ataque_magia'))}
            >
              Ataque de magia
              <b>{formatNumber(calc('ataque_magia'), true)}</b>
            </button>
            <div className="caixa">
              CD de magia<b>{calc('cd_magia')}</b>
            </div>
          </div>
        </div>
        <details className="dobra" open={textOf(values, 'tradicao') === '' || undefined}>
          <summary>Tradição e jeito de conjurar</summary>
          <div className="linha items-end pt-2">
            <label className="campo">
              Tradição
              <select
                value={textOf(values, 'tradicao')}
                onChange={(event) => apply({ tradicao: event.target.value })}
              >
                <option value="">Nenhuma</option>
                {(
                  compiled.fieldsById.get('tradicao') as FieldOf<'select'> | undefined
                )?.options.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Atributo
              <select
                value={textOf(values, 'atributo_magia')}
                onChange={(event) => apply({ atributo_magia: event.target.value })}
              >
                {ATTRIBUTES.slice(3).map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="ckl">
              <input
                type="checkbox"
                checked={spontaneous}
                onChange={() => apply({ espontanea: !spontaneous })}
              />
              Conjura sem preparar
            </label>
          </div>
        </details>
      </Section>
      <div className="colunas">
        <div>
          <Section title="Magias conhecidas">
            {circle(
              0,
              `Truques, ${cantripRank(level)}º círculo`,
              ofRank(0).map((spell) => spellRow(spell)),
            )}
            {slots
              .filter(({ rank, max }) => max > 0 || rank <= topRank || ofRank(rank).length > 0)
              .map(({ rank }) =>
                circle(
                  rank,
                  `${rank}º círculo`,
                  ofRank(rank).map((spell) => spellRow(spell, prepare(spell))),
                ),
              )}
            {circle(
              'foco',
              'Magias de foco',
              spells.filter((spell) => itemFlag(spell, 'foco')).map((spell) => spellRow(spell)),
            )}
          </Section>
        </div>
        <div>
          <Section title="Espaços de magia">
            {slots
              .filter(({ rank, max }) => max > 0 || rank <= Math.min(10, topRank + 1))
              .map(({ rank, max, left }) => (
                <div key={rank} className="espaco">
                  <b>{rank}º</b>
                  <Stepper
                    label={`Espaços por dia do ${rank}º círculo`}
                    hideLabel
                    value={max}
                    max={10}
                    onChange={(next) =>
                      apply({
                        [`espacos_max_${rank}`]: next,
                        [`espacos_${rank}`]: {
                          current: Math.max(0, Math.min(next, left + next - max)),
                        },
                      })
                    }
                  />
                  <Dots
                    diamonds
                    label={`Espaços do ${rank}º círculo`}
                    value={left}
                    max={max}
                    onChange={(current) => apply({ [`espacos_${rank}`]: { current } })}
                  />
                </div>
              ))}
            <p className="mut">
              Losango cheio está disponível. Truques crescem com o nível e não gastam espaço.
            </p>
          </Section>
          <Section title="Foco">
            {focusMax(values) > 0 || currentOf(values, 'foco') > 0 ? (
              <Dots
                diamonds
                label="Pontos de foco"
                value={currentOf(values, 'foco')}
                max={Math.max(focusMax(values), currentOf(values, 'foco'))}
                onChange={(current) => apply({ foco: { current } })}
              />
            ) : (
              <p className="mut">Cada magia de foco dá um ponto, até três.</p>
            )}
          </Section>
        </div>
      </div>
    </>
  );

  // ---------- Equipamento ----------

  const bulk = calc('volume_total');
  const bulkLimit = calc('limite_volume');
  const equipment = (
    <>
      <Section title="Moedas">
        <div className="moedas">
          {COINS.filter(([id]) => has(id)).map(([id, label]) => (
            <Field
              key={id}
              label={label}
              value={String(numberOf(values, id))}
              onChange={(text) => {
                const amount = Number(text);
                if (Number.isInteger(amount) && amount >= 0) apply({ [id]: amount });
              }}
            />
          ))}
        </div>
      </Section>
      <Section
        title="Armadura e escudo"
        actions={
          <button type="button" className="lnk" onClick={() => setDialog({ kind: 'armadura' })}>
            Vestir do livro
          </button>
        }
      >
        <div className="campos">{line('armadura', 'Vestindo')}</div>
        <div className="contas mt-3">
          {number('bonus_armadura', 'Bônus na CA', 12)}
          {number('limite_des', 'Limite de Destreza', 10)}
          {number('pen_armadura', 'Penalidade em perícias', 5)}
          {number('escudo_ca', 'Escudo, na CA', 4)}
          {number('escudo_dureza', 'Dureza do escudo', 30)}
        </div>
      </Section>
      <Section
        title="Mochila"
        actions={
          <button type="button" className="lnk" onClick={() => setDialog({ kind: 'item' })}>
            Pôr item
          </button>
        }
      >
        <div className="barra" data-cheia={bulk > bulkLimit}>
          <i style={{ width: `${bulkLimit > 0 ? Math.min(100, (bulk / bulkLimit) * 100) : 0}%` }} />
        </div>
        <p className={bulk > bulkLimit ? 'miss' : 'mut'}>
          Volume {formatNumber(bulk)} de {bulkLimit}
          {bulk > bulkLimit && ', sobrecarregado: Desajeitado 1 e 3 m a menos'}. Investidos{' '}
          {calc('investidos')} de 10.
        </p>
        <ul className="itens">
          {listOf(values, 'equipamento').map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => edit('Item', 'equipamento', item)}>
                <b>{itemText(item, 'nome')}</b>
                <small>
                  {sentence([
                    itemNumber(item, 'volume') === 0.1
                      ? 'Volume leve'
                      : itemNumber(item, 'volume') > 0 &&
                        `Volume ${formatNumber(itemNumber(item, 'volume'))}`,
                    itemFlag(item, 'investido') && 'Investido',
                    itemText(item, 'descricao'),
                  ])}
                </small>
              </button>
              <Stepper
                label={`Quantidade de ${itemText(item, 'nome')}`}
                hideLabel
                value={itemNumber(item, 'qtd')}
                max={999}
                onChange={(qtd) => updateItem('equipamento', item.id, { qtd })}
              />
            </li>
          ))}
        </ul>
      </Section>
    </>
  );

  // ---------- História ----------

  const own = feats.filter((item) => itemText(item, 'tipo') === 'outro');
  const story = (
    <>
      <Section
        title="Habilidades exclusivas"
        actions={
          <button
            type="button"
            className="lnk"
            onClick={() =>
              edit('Habilidade', 'talentos', null, { nivel: level, tipo: 'outro', acoes: '1' })
            }
          >
            Criar habilidade
          </button>
        }
      >
        {own.length === 0 && (
          <p className="mut">Um dom, uma maldição, a recompensa que o mestre deu.</p>
        )}
        <div className="cartoes">
          {own.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => edit('Habilidade', 'talentos', item)}
            >
              <b>{itemText(item, 'nome')}</b>{' '}
              <ActionGlyph cost={itemText(item, 'acoes')} size={13} />
              <p>{itemText(item, 'descricao')}</p>
            </button>
          ))}
        </div>
      </Section>
      <Section title={`Quem é ${sheetName}`}>
        <div className="grid gap-4">
          {line('historia', 'História', 9, 'De onde veio, o que perdeu, por que saiu pra estrada.')}
          {line('personalidade', 'Personalidade', 4, 'Manias, medos, o que faz sem pensar.')}
          {line('anotacoes', 'Notas soltas', 5, 'O que não cabe em sessão nenhuma.')}
        </div>
      </Section>
      <Section title="Aliados">
        <BonusAllies gives={ALLY_GIVES} button={(on) => (on ? 'btn main' : 'btn')} />
      </Section>
      {notes && <Section title="Diário da campanha">{notes}</Section>}
    </>
  );

  // ---------- O livro, para ler e para pôr na ficha ----------

  const canCreate = has('criacoes');
  const made = useMemo(
    () => ({
      talentos: ownEntries(values, 'talentos'),
      magias: ownEntries(values, 'magias'),
      armas: ownEntries(values, 'armas'),
      itens: ownEntries(values, 'itens'),
    }),
    [values],
  );
  const weaponView = {
    list: 'armas',
    own: made.armas,
    describe: (weapon: WeaponEntry) =>
      sentence([
        `${PROFICIENCY_NAMES[weapon.category]}, ${weapon.die} ${weapon.damage}`,
        weapon.range,
        weapon.traits.join(', '),
        weapon.price,
      ]),
    onPick: (weapon: WeaponEntry) =>
      addItem('ataques', weaponItem(weapon, numberOf(values, 'for'), numberOf(values, 'des'))),
  } as const;
  const armorView = {
    list: 'armaduras',
    describe: (armor: ArmorEntry) =>
      armor.type === 'escudo'
        ? `Escudo, +${armor.bonus} erguido. Dureza ${armor.hardness}, ${armor.hp} PV`
        : sentence([
            `${armor.type === 'sem' ? 'Sem armadura' : PROFICIENCY_NAMES[armor.type]}, +${armor.bonus} na CA`,
            armor.cap !== null && `Destreza até +${armor.cap}`,
            armor.check > 0 && `−${armor.check} em perícias`,
            armor.strength > 0 && `Força +${armor.strength} tira a penalidade`,
          ]),
    onPick: (armor: ArmorEntry) => apply(wearArmor(values, armor)),
  } as const;
  const gearView = {
    list: 'itens',
    own: made.itens,
    describe: (gear: GearEntry) =>
      sentence([
        gear.level > 0 ? `${gear.kind}, nível ${gear.level}` : gear.kind,
        gear.bulk === 0.1 ? 'volume leve' : gear.bulk > 0 && `volume ${formatNumber(gear.bulk)}`,
        gear.price,
      ]),
    onPick: (gear: GearEntry) => addItem('equipamento', gearItem(gear)),
  } as const;
  const spellView = {
    list: 'magias',
    own: made.magias,
    cost: (spell: SpellEntry) => spell.actions,
    describe: (spell: SpellEntry) =>
      sentence([
        spell.level === 0 ? 'Truque' : `${spell.level}º círculo`,
        spell.focus && 'Foco',
        spell.range,
        spell.defense,
        spell.traits.join(', '),
      ]),
    text: (spell: SpellEntry) => spell.text,
  } as const;
  const putSpell = (spell: SpellEntry, rank: number) => {
    const item = spellItem(spell, true);
    addItem('magias', {
      ...item,
      nivel: rank,
      dano: heightened(String(item.dano), spell.text, rank - spell.level),
    });
  };
  const describeFeat = (one: FeatEntry) => {
    const ok = meets(values, one.needs);
    return (
      <>
        Nível {one.level}
        {one.traits.length > 0 && `, ${one.traits.join(', ')}`}
        {one.needs && (
          <span className={ok === null ? undefined : ok ? 'ok' : 'no'}>
            {'. '}
            {ok === null ? 'Confira: ' : ok ? 'Cumpre: ' : 'Falta: '}
            {one.needs}
          </span>
        )}
      </>
    );
  };
  const tradition = TRADITION_LETTERS[textOf(values, 'tradicao')] ?? '';
  const shownSchool = school ?? tradition;
  const ofSchool = useCallback(
    (one: SpellEntry) => one.own === true || !shownSchool || one.traditions.includes(shownSchool),
    [shownSchool],
  );
  const codex = (
    <>
      {canCreate && (
        <Section title="Suas criações">
          <CreationShelf
            values={values}
            onOpen={(kind, old) => setEditor({ kind, ...(old && { old }) })}
          />
        </Section>
      )}
      <Section title="Livro">
        <div className="kinds" role="tablist" aria-label="Partes do livro">
          {(
            [
              ['talentos', 'Talentos'],
              ['magias', 'Magias'],
              ['armas', 'Armas'],
              ['armaduras', 'Armaduras'],
              ['itens', 'Itens'],
            ] as const
          ).map(([id, name]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={shelf === id}
              onClick={() => setShelf(id)}
            >
              {name}
            </button>
          ))}
        </div>
        <div key={shelf} className="mt-3 grid gap-3">
          {shelf === 'talentos' && (
            <BookList
              list="talentos"
              own={made.talentos}
              action="Pôr"
              cost={(one: FeatEntry) => one.actions}
              describe={describeFeat}
              onPick={(one) => addItem('talentos', featItem(one, level, one.kind))}
            />
          )}
          {shelf === 'magias' && (
            <>
              <SchoolChips value={school ?? tradition} own={tradition} onChange={setSchool} />
              <BookList
                {...spellView}
                keep={ofSchool}
                action="Pôr"
                onPick={(spell) => putSpell(spell, spell.level)}
              />
            </>
          )}
          {shelf === 'armas' && <BookList {...weaponView} action="Pôr" />}
          {shelf === 'armaduras' && <BookList {...armorView} action="Vestir" />}
          {shelf === 'itens' && <BookList {...gearView} action="Pôr" />}
        </div>
      </Section>
    </>
  );

  // ---------- Janelas ----------

  const slot = dialog?.kind === 'talento' ? dialog.slot : null;
  const kind = slot?.kind;
  const slotLevel = slot?.level ?? 0;
  const classTrait = entry?.traco ?? '';
  const lineage = ancestry?.traco ?? '';
  const heritage = plain(textOf(values, 'heranca'));
  const current = plain(slot?.item ? itemText(slot.item, 'nome') : '');
  const owned = useMemo(
    () => new Set(listOf(values, 'talentos').map((item) => plain(itemText(item, 'nome')))),
    [values],
  );
  const keepFeat = useCallback(
    (one: FeatEntry) => {
      if (!kind || one.level > slotLevel) return false;
      // Um talento geral pode ser também um de perícia.
      if (one.kind !== kind && !(kind === 'geral' && one.kind === 'pericia')) return false;
      if (one.own) return true;
      const isArchetype = one.traits.includes('arquétipo');
      if (kind === 'classe' && isArchetype !== archetypes) return false;
      if (kind === 'classe' && !archetypes && classTrait && !one.traits.includes(classTrait)) {
        return false;
      }
      if (
        kind === 'ancestralidade' &&
        lineage &&
        !one.traits.some((trait) => trait === lineage || plain(trait) === heritage)
      ) {
        return false;
      }
      const name = plain(one.name);
      return (
        !onlyAllowed || name === current || (!owned.has(name) && meets(values, one.needs) !== false)
      );
    },
    [
      kind,
      slotLevel,
      archetypes,
      onlyAllowed,
      classTrait,
      lineage,
      heritage,
      current,
      owned,
      values,
    ],
  );
  const knownSpells = useMemo(
    () => new Set(listOf(values, 'magias').map((item) => plain(itemText(item, 'nome')))),
    [values],
  );
  const spellRank = dialog?.kind === 'magia' ? dialog.rank : null;
  const keepSpell = useCallback(
    (one: SpellEntry) => {
      if (knownSpells.has(plain(one.name))) return false;
      if (spellRank === 'foco') {
        return one.focus && (one.own === true || !classTrait || one.traits.includes(classTrait));
      }
      if (one.focus || spellRank === null) return false;
      // Uma magia de grau menor pode ser posta num grau maior; o truque só entra em truques.
      return (
        (spellRank === 0 ? one.level === 0 : one.level > 0 && one.level <= spellRank) &&
        ofSchool(one)
      );
    },
    [spellRank, classTrait, ofSchool, knownSpells],
  );

  // ---------- Escolhas, pelo guia ou por uma janela ----------

  const fist = (): ListItem => ({ id: newItemId(), values: FIST });
  /** Põe na ficha a ancestralidade, o antecedente ou a classe. */
  const choiceChanges = (
    kind: CreationKind,
    one: Entry,
    along?: Parameters<typeof pickAncestry>[2],
  ): Changes => {
    const now = latest.current.values;
    if (kind === 'ancestralidades') return pickAncestry(now, one as AncestryData, along);
    if (kind === 'antecedentes') {
      return pickBackground(now, one as BackgroundData, newItemId, along);
    }
    return pickClass(now, one as ClassData, fist(), along);
  };
  /** Feita a escolha, o guia vai para a pergunta seguinte e a janela fecha. */
  const afterChoice = (changes: Changes) => {
    if (dialog) {
      close();
      return;
    }
    if (!guideAt) return;
    const screens = screensOf({ ...latest.current.values, ...changes }, has(GUIDE_FIELD));
    setGuideAt(screens[screens.indexOf(guideAt) + 1] ?? guideAt);
  };
  const decide = (changes: Changes) => {
    apply(changes);
    afterChoice(changes);
  };
  const choices: ChoiceActions = {
    onAncestry: (one) => decide(choiceChanges('ancestralidades', one)),
    onBackground: (one) => decide(choiceChanges('antecedentes', one)),
    onClass: (one) => decide(choiceChanges('classes', one)),
    onName: (what, name) => {
      const changes = { [CHOICE_FIELDS[what]]: name };
      decide(
        what === 'heranca' || what === 'caminho'
          ? changes
          : withGuide(values, changes, guideOf(values)),
      );
    },
    onCreate: canCreate ? (kind) => setEditor({ kind, use: 'escolher' }) : undefined,
    onEdit: (kind, one) => setEditor({ kind, old: one as Entry }),
  };
  const saveCreation = ({ kind, old, use }: OpenEditor, one: Entry) => {
    const now = latest.current.values;
    const list = entriesOf(now, kind);
    const place = old ? list.findIndex((other) => entryName(other) === entryName(old)) : -1;
    const next = place < 0 ? [...list, one] : list.map((other, at) => (at === place ? one : other));
    const extra = writeCreations({ ...creationsOf(now), [kind]: next });
    if (!extra) {
      toast.error('As criações desta ficha já ocupam o máximo.', {
        description: 'Encurte um texto ou apague uma que não usa.',
      });
      return;
    }
    setEditor(null);
    const what = CHOICE_OF[kind];
    if (what) {
      const inUse = old && plain(textOf(now, CHOICE_FIELDS[what])) === plain(entryName(old));
      if (use !== 'escolher' && !inUse) {
        apply(extra);
        return;
      }
      const changes = choiceChanges(kind, one, { extra, keep: !!inUse });
      apply(changes);
      if (use === 'escolher') afterChoice(changes);
      return;
    }
    if (use !== 'pegar') {
      apply(extra);
      return;
    }
    const add = (listId: ListId, item: Values, without?: string) => ({
      ...extra,
      [listId]: [
        ...listOf(now, listId).filter(({ id }) => id !== without),
        { id: newItemId(), values: item },
      ],
    });
    if (kind === 'talentos' && dialog?.kind === 'talento') {
      const feat = featItem(one as FeatEntry, dialog.slot.level, dialog.slot.kind);
      apply(add('talentos', feat, dialog.slot.item?.id));
    } else if (kind === 'magias') {
      apply(add('magias', spellItem(one as SpellEntry, true)));
    } else if (kind === 'armas') {
      const weapon = weaponItem(one as WeaponEntry, numberOf(now, 'for'), numberOf(now, 'des'));
      apply(add('ataques', weapon));
    } else {
      apply(add('equipamento', gearItem(one as GearEntry)));
    }
    close();
  };
  const deleteCreation = ({ kind, old }: OpenEditor) => {
    const now = latest.current.values;
    const what = CHOICE_OF[kind];
    if (what && old && plain(textOf(now, CHOICE_FIELDS[what])) === plain(entryName(old))) {
      toast.error('Está em uso nesta ficha.', {
        description: 'Escolha outra no lugar antes de apagar.',
      });
      return;
    }
    const next = entriesOf(now, kind).filter((one) => !old || entryName(one) !== entryName(old));
    const changes = writeCreations({ ...creationsOf(now), [kind]: next });
    if (changes) apply(changes);
    setEditor(null);
  };
  /** O cartão de criar de uma lista. Num sistema antigo, escreve direto na ficha. */
  const createCard = (
    title: string,
    text: string,
    kind: CreationKind,
    byHand: () => void,
    start?: OpenEditor['start'],
  ) => ({
    title,
    text,
    onClick: canCreate ? () => setEditor({ kind, use: 'pegar', ...(start && { start }) }) : byHand,
  });

  const renderDialog = () => {
    if (editor) {
      return (
        <CreationEditor
          theme={look}
          kind={editor.kind}
          old={editor.old}
          start={editor.start}
          values={values}
          newId={newItemId}
          onSave={(one) => saveCreation(editor, one)}
          onDelete={editor.old && (() => deleteCreation(editor))}
          onClose={() => setEditor(null)}
        />
      );
    }
    if (!dialog) {
      return (
        guideAt && (
          <GuideDialog
            theme={look}
            screen={guideAt}
            values={values}
            saves={has(GUIDE_FIELD)}
            name={sheetName}
            choices={choices}
            actions={{
              apply,
              goTo: setGuideAt,
              onFeat: (next) => setDialog({ kind: 'talento', slot: next }),
              onEditFeat: (item) => edit('Talento', 'talentos', item),
              onSpell: (rank) => setDialog({ kind: 'magia', rank }),
              onRemove: (list, id) =>
                apply({ [list]: listOf(values, list).filter((item) => item.id !== id) }),
              onKit: () =>
                void kitChanges(values, newItemId).then(apply, () =>
                  toast.error('Não deu para abrir o livro agora. Tente de novo.'),
                ),
              onPicker: (kind) => setDialog({ kind }),
              onRename,
              onClose: () => setGuideAt(null),
              onFinish: () => {
                setGuideAt(null);
                setTab(textOf(values, 'classe') ? 'combate' : 'personagem');
              },
            }}
          />
        )
      );
    }
    const common = { theme: look, onClose: close };
    switch (dialog.kind) {
      case 'escolher':
        return (
          <ChoiceDialog
            {...common}
            key={dialog.what}
            what={dialog.what}
            values={values}
            actions={choices}
          />
        );
      case 'arma':
        return (
          <PickerDialog
            {...common}
            {...weaponView}
            title="Pôr arma"
            aside="O bônus e o dano saem dos seus atributos e proficiências."
            action="Pôr"
            onPick={(weapon) => {
              weaponView.onPick(weapon);
              close();
            }}
            create={createCard('Criar uma arma', 'Dado, traços e proficiência.', 'armas', () =>
              edit('Golpe', 'ataques', null, { auto: true }),
            )}
          />
        );
      case 'armadura':
        return (
          <PickerDialog
            {...common}
            {...armorView}
            title="Armadura e escudo"
            aside="Vestir troca a CA, o limite de Destreza e as penalidades."
            action="Vestir"
            onPick={(armor) => {
              armorView.onPick(armor);
              close();
            }}
            create={{
              title: 'Fazer uma armadura',
              text: 'O nome e os números se escrevem na aba Itens.',
              onClick: () => {
                setTab('equipamento');
                setGuideAt(null);
                close();
              },
            }}
          />
        );
      case 'item':
        return (
          <PickerDialog
            {...common}
            {...gearView}
            title="Pôr item"
            action="Pôr"
            onPick={(gear) => {
              gearView.onPick(gear);
              close();
            }}
            create={createCard('Criar um item', 'Com volume, preço e o que faz.', 'itens', () =>
              edit('Item', 'equipamento', null),
            )}
          />
        );
      case 'magia':
        return (
          <PickerDialog
            {...common}
            {...spellView}
            key={dialog.rank}
            title={
              dialog.rank === 'foco'
                ? 'Pôr magia de foco'
                : dialog.rank === 0
                  ? 'Pôr truque'
                  : `Pôr magia de ${dialog.rank}º círculo`
            }
            aside={
              dialog.rank === 'foco' || dialog.rank === 0
                ? undefined
                : 'Magias de círculo menor entram elevadas.'
            }
            filters={
              dialog.rank !== 'foco' && (
                <SchoolChips value={shownSchool} own={tradition} onChange={setSchool} />
              )
            }
            footer={
              <>
                <button type="button" className="btn main" onClick={close}>
                  Pronto
                </button>
                <span className="mut">{spellsHere(dialog.rank) || 'Escolha quantas quiser.'}</span>
              </>
            }
            action="Pôr"
            keep={keepSpell}
            onPick={(spell) => {
              putSpell(spell, typeof dialog.rank === 'number' ? dialog.rank : spell.level);
            }}
            create={createCard(
              'Criar uma magia',
              'Dano, defesa, alcance e o que faz.',
              'magias',
              () =>
                edit('Magia', 'magias', null, {
                  nivel: dialog.rank === 'foco' ? 1 : dialog.rank,
                  foco: dialog.rank === 'foco',
                  preparada: true,
                }),
              {
                level: dialog.rank === 'foco' ? 1 : dialog.rank,
                focus: dialog.rank === 'foco',
                traditions: dialog.rank === 'foco' ? '' : tradition,
              },
            )}
          />
        );
      case 'talento': {
        const { item } = dialog.slot;
        const others = listOf(values, 'talentos').filter(({ id }) => id !== item?.id);
        return (
          <PickerDialog
            {...common}
            title={`${featStep(dialog.slot.kind)}, nível ${slotLevel}`}
            list="talentos"
            own={made.talentos}
            action="Escolher"
            keep={keepFeat}
            cost={(one: FeatEntry) => one.actions}
            describe={describeFeat}
            filters={
              <>
                {kind === 'classe' && (
                  <div className="seg" role="tablist">
                    {[false, true].map((arch) => (
                      <button
                        key={String(arch)}
                        type="button"
                        role="tab"
                        aria-selected={archetypes === arch}
                        onClick={() => setArchetypes(arch)}
                      >
                        {arch ? 'De arquétipo' : 'Da classe'}
                      </button>
                    ))}
                  </div>
                )}
                <label className="ckl">
                  <input
                    type="checkbox"
                    checked={onlyAllowed}
                    onChange={(event) => setOnlyAllowed(event.target.checked)}
                  />
                  Só os que posso pegar
                </label>
              </>
            }
            footer={
              item && (
                <>
                  <button
                    type="button"
                    className="lnk"
                    onClick={() => edit('Talento', 'talentos', item)}
                  >
                    Editar {itemText(item, 'nome')}
                  </button>
                  <button
                    type="button"
                    className="lnk ruim"
                    onClick={() => {
                      apply({ talentos: others });
                      close();
                    }}
                  >
                    Deixar vazio
                  </button>
                </>
              )
            }
            onPick={(one) => {
              apply({
                talentos: [
                  ...others,
                  { id: newItemId(), values: featItem(one, slotLevel, dialog.slot.kind) },
                ],
              });
              close();
            }}
            create={createCard(
              'Criar um talento',
              'O nome, quanto custa e o que faz.',
              'talentos',
              () => edit('Talento', 'talentos', null, { nivel: slotLevel, tipo: dialog.slot.kind }),
              { level: slotLevel, kind: dialog.slot.kind },
            )}
          />
        );
      }
      case 'editar': {
        const { list, item } = dialog;
        const field = compiled.fieldsById.get(list) as FieldOf<'list'> | undefined;
        if (!field) return null;
        const items = listOf(values, list);
        return (
          <ItemDialog
            {...common}
            title={dialog.title}
            field={field}
            item={item}
            start={dialog.start}
            hidden={['usada']}
            onSave={(next) => {
              apply({
                [list]: item
                  ? items.map((old) => (old.id === item.id ? { ...old, values: next } : old))
                  : [...items, { id: newItemId(), values: next }],
              });
              close();
            }}
            onDelete={() => {
              apply({ [list]: items.filter((old) => old.id !== item?.id) });
              close();
            }}
          />
        );
      }
    }
  };

  const tabs = TABS.filter(([id]) => id !== 'grimorio' || showsMagic || tab === 'grimorio');
  // Os níveis são uma página dentro de Poderes.
  const tabHere = tab === 'progressao' ? 'habilidades' : tab;
  const tabName = TABS.find(([id]) => id === tabHere)?.[1];
  const strip = [
    ['CA', calc('ca'), false],
    ['Fort', calc('fortitude'), true],
    ['Refl', calc('reflexos'), true],
    ['Vont', calc('vontade'), true],
    ['Perc', calc('percepcao'), true],
  ] as const;
  return (
    <div className="pf-ficha">
      <div className="pf-palco">
        <div {...look} className="dark pf-cores pf-folha">
          <div className="fb">
            {back}
            <div className="fb-ferramentas">
              {tools}
              <button
                type="button"
                className="fb-bt fb-so-icone"
                aria-expanded={colors}
                onClick={() => setColors(!colors)}
              >
                <PaletteIcon aria-hidden /> <span>Cores</span>
              </button>
              {menu}
            </div>
          </div>
          {colors && <ThemePanel values={values} apply={apply} onClose={() => setColors(false)} />}
          <div className="shell">
            <div className="side-wrap" data-aberta={sideOpen}>
              <button type="button" className="side-x" onClick={() => setSideOpen(false)}>
                Fechar
              </button>
              <SideBar
                values={values}
                derived={derived}
                portrait={<span className="sb-art">{face}</span>}
                said={said}
                apply={apply}
                onLife={changeLife}
                onCheck={check}
                onRecover={recover}
                onRest={nightOff}
                onRaise={raiseShield}
              />
            </div>
            <div className="page">
              <Header
                values={values}
                name={sheetName}
                onRename={onRename}
                apply={apply}
                onLevelUp={() => setLevel(level + 1)}
              />
              <div className="cabeca">
                <button
                  type="button"
                  className="strip"
                  aria-label={`${life} de ${maxLife} PV. Abrir vida, defesas e condições`}
                  onClick={() => setSideOpen(true)}
                >
                  <span>
                    <small>PV</small>
                    <b>
                      {life} <em>de {maxLife}</em>
                    </b>
                    <i>
                      <u
                        data-baixa={life <= maxLife / 4}
                        style={{
                          width: `${maxLife > 0 ? Math.min(100, (life / maxLife) * 100) : 0}%`,
                        }}
                      />
                    </i>
                  </span>
                  {strip.map(([label, value, signed]) => (
                    <span key={label}>
                      <small>{label}</small>
                      <b>{formatNumber(value, signed)}</b>
                    </span>
                  ))}
                </button>
                <nav className="tabs" aria-label="Partes da ficha">
                  <span className="now" aria-hidden>
                    {tabName}
                  </span>
                  <div data-mais={moreTabs}>
                    {tabs.map(([id, name, icon], index) => (
                      <button
                        key={id}
                        type="button"
                        className={index >= FIXED_TABS ? 'resto' : undefined}
                        title={name}
                        aria-label={
                          id === 'personagem' && pending.length > 0
                            ? `${name}, falta ${pending.length}`
                            : name
                        }
                        aria-current={tabHere === id ? 'page' : undefined}
                        onClick={() => {
                          setTab(id);
                          setShown(null);
                          setMoreTabs(false);
                        }}
                      >
                        <Icon name={icon} size={21} />
                        <span>{name}</span>
                        {id === 'personagem' && pending.length > 0 && <em>{pending.length}</em>}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="mais"
                      aria-expanded={moreTabs}
                      data-aqui={tabs.findIndex(([id]) => id === tabHere) >= FIXED_TABS}
                      onClick={() => setMoreTabs(!moreTabs)}
                    >
                      <Icon name={moreTabs ? 'fechar' : 'mais'} size={21} />
                      <span>Mais</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    className="undo"
                    aria-label="Desfazer a última mudança"
                    title="Desfazer"
                    disabled={undo.length === 0}
                    onClick={goBack}
                  >
                    ↶
                  </button>
                </nav>
              </div>
              <div className="body">
                <div className="pilha">
                  {tab === 'combate' && combat}
                  {tab === 'personagem' && character}
                  {tab === 'habilidades' && skillful}
                  {tab === 'equipamento' && equipment}
                  {tab === 'grimorio' && grimoire}
                  {tab === 'historia' && story}
                  {tab === 'codice' && codex}
                </div>
                {tab === 'progressao' && (
                  <>
                    <button
                      type="button"
                      className="lnk mb-4"
                      onClick={() => setTab('habilidades')}
                    >
                      Voltar para Poderes
                    </button>
                    <ProgressionView
                      values={values}
                      saves={has(GUIDE_FIELD)}
                      apply={apply}
                      onChoose={choose}
                      onFeat={(next) => setDialog({ kind: 'talento', slot: next })}
                      onEditFeat={(item, at) =>
                        edit(
                          'Talento',
                          'talentos',
                          item,
                          item ? undefined : { nivel: at, tipo: 'outro' },
                        )
                      }
                      onLevel={setLevel}
                    />
                  </>
                )}
              </div>
            </div>
          </div>
          {shown && (
            <div className="pf-resultado" role="status">
              <button type="button" aria-label="Fechar" onClick={() => setShown(null)}>
                ×
              </button>
              <p className="mut">{shown.title}</p>
              {shown.total !== undefined && (
                <p className="pf-total" data-dado={shown.die}>
                  {shown.total}
                  {shown.die === 20 && <small>20 natural: um grau melhor</small>}
                  {shown.die === 1 && <small>1 natural: um grau pior</small>}
                </p>
              )}
              {shown.text && <p>{shown.text}</p>}
              {shown.damage && shown.damage.length > 0 && (
                <div className="linha">
                  {shown.damage.map(({ label, expression }) => (
                    <button
                      key={label}
                      type="button"
                      className="btn"
                      onClick={() =>
                        roll(`${label}: ${shown.title}`, expression, ({ total }) =>
                          setShown({ title: `${label}: ${shown.title}`, total, text: expression }),
                        )
                      }
                    >
                      {label} {expression}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {renderDialog()}
    </div>
  );
}
