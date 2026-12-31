import {
  spendActions,
  toggleAction,
  type CompiledTemplate,
  type DerivedValues,
  type FieldOf,
  type FieldValue,
  type ListItem,
  type ListItemFieldDef,
  type Portrait,
  type RollResult,
  type SheetValues,
} from '@tabula/domain';
import {
  BatteryMediumIcon,
  BedDoubleIcon,
  BinocularsIcon,
  BiohazardIcon,
  BriefcaseMedicalIcon,
  CpuIcon,
  CrosshairIcon,
  DropletIcon,
  DumbbellIcon,
  FootprintsIcon,
  ForkliftIcon,
  GlassWaterIcon,
  HandFistIcon,
  HeartPulseIcon,
  MegaphoneIcon,
  MessagesSquareIcon,
  PaletteIcon,
  RadiationIcon,
  RocketIcon,
  SnowflakeIcon,
  TentIcon,
  UtensilsIcon,
  WindIcon,
  type LucideIcon,
} from 'lucide-react';
import {
  useContext,
  useLayoutEffect,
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
import { turnKitOf } from '@/components/live/turn-kit';
import { useInitiativeRoll } from '@/components/live/use-initiative-roll';
import { useSheetTurn } from '@/components/live/use-sheet-turn';
import { RollContext } from '../roll-context';
import { SheetBar } from '../SheetBar';
import { useBoarding } from '../use-boarding';
import { GEAR, PLACES, TALENTS, WEAPONS } from './catalog';
import { CreatorDialog } from './CreatorDialog';
import { CrewShip } from './CrewShip';
import { lookOf } from './look';
import { Cells, Heartbeat, Helmet, Measure, Panel, Stepper, TextLine } from './parts';
import { RollCard, type Shown, type TestResult } from './RollCard';
import {
  addSupply,
  applyDamage,
  applyPanic,
  armorDice,
  ATTRIBUTES,
  attributeOf,
  calm,
  careerOf,
  causesPanic,
  computedOf,
  CONDITIONS,
  currentOf,
  diceOf,
  gearItem,
  healDay,
  injuryExpression,
  injuryItem,
  isBlank,
  isSynthetic,
  itemNumber,
  itemText,
  listOf,
  maxLifeOf,
  modifiersOf,
  numberOf,
  panicExpression,
  panicOf,
  poolExpression,
  pushCost,
  pushesOf,
  pushExpression,
  radiationDice,
  rest,
  setCondition,
  skillName,
  SKILLS,
  sleep,
  spendSupply,
  stressChange,
  stressOf,
  SUPPLIES,
  supplyExpression,
  talentItem,
  textOf,
  traumaItem,
  weaponItem,
  type Changes,
  type ConditionId,
  type SkillId,
  type SupplyId,
} from './rules';
import { ShipDeck } from './ShipDeck';
import {
  AppearanceDialog,
  DamageDialog,
  FieldsDialog,
  ImproveDialog,
  ItemDialog,
  PanicDialog,
  PickerDialog,
  SessionDialog,
  TestDialog,
  TimeDialog,
  type DrawAction,
  type ReadyTest,
  type TestRequest,
} from './VacuoDialogs';

type Side = 'ficha' | 'nave' | 'anotacoes';

type OpenDialog =
  | { kind: 'criar' | 'dano' | 'panico' | 'tempo' | 'sessao' | 'melhorar' | 'lugar' }
  | { kind: 'teste'; request: TestRequest }
  | { kind: 'campos'; title: string; ids: readonly string[] }
  | { kind: 'escolher'; list: 'armas' | 'equipamento' | 'talentos' }
  | { kind: 'item'; title: string; list: string; item: ListItem | null; aside?: string };

const SKILL_ICONS: Record<SkillId, LucideIcon> = {
  maquinario: ForkliftIcon,
  corpo: HandFistIcon,
  resistencia: DumbbellIcon,
  distancia: CrosshairIcon,
  mobilidade: FootprintsIcon,
  pilotagem: RocketIcon,
  observacao: BinocularsIcon,
  sobrevivencia: TentIcon,
  tecnologia: CpuIcon,
  comando: MegaphoneIcon,
  manipulacao: MessagesSquareIcon,
  medicina: BriefcaseMedicalIcon,
};
const SUPPLY_ICONS: Record<SupplyId, LucideIcon> = {
  ar: WindIcon,
  energia: BatteryMediumIcon,
  comida: UtensilsIcon,
  agua: DropletIcon,
};
const CONDITION_ICONS: Record<ConditionId, LucideIcon> = {
  faminto: UtensilsIcon,
  desidratado: GlassWaterIcon,
  exausto: BedDoubleIcon,
  congelando: SnowflakeIcon,
};
const RANGES: Record<string, string> = {
  encostado: 'encostado',
  curto: 'curto',
  medio: 'médio',
  longo: 'longo',
  extremo: 'extremo',
};
const PICKERS = {
  armas: {
    title: 'Pôr arma',
    single: 'Arma',
    options: WEAPONS.map((weapon) => ({
      name: weapon.name,
      text: [
        `Bônus ${formatNumber(weapon.bonus, true)}, dano ${weapon.damage}, ${RANGES[weapon.range]}`,
        weapon.text,
      ]
        .filter(Boolean)
        .join('. '),
    })),
    item: weaponItem,
  },
  equipamento: {
    title: 'Pôr item',
    single: 'Item',
    options: GEAR.map(({ name, armor, text }) => ({
      name,
      text: [armor > 0 && `Armadura ${armor}`, text].filter(Boolean).join('. '),
    })),
    item: gearItem,
  },
  talentos: {
    title: 'Pôr talento',
    single: 'Talento',
    options: TALENTS.map(([name, text]) => ({ name, text })),
    item: talentItem,
  },
} as const;
const UNARMED_DAMAGE = 1;

const ALLY_GIVES: AllyGives = [
  ['Perícias', SKILLS.map(([id, name]) => [id, name] as const)],
  ['Atributos', ATTRIBUTES.map(([id, name]) => [`${id}_total`, name] as const)],
  ['Outros', [['armadura', 'Armadura']]],
];

export function VacuoSheet({
  sheetId,
  sheetName,
  onRename,
  portrait,
  compiled,
  values,
  derived,
  onChange,
  newItemId,
  campaignId,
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
  /** A campanha em que a ficha joga: a nave passa a ser a de toda a tripulação. */
  campaignId?: string | undefined;
  notes?: ReactNode | undefined;
  /** Da página: o botão de voltar, os dados, os bônus e o menu da ficha entram na barra. */
  back: ReactNode;
  tools: ReactNode;
  menu: ReactNode;
}) {
  const roller = useContext(RollContext);
  const [side, setSide] = useState<Side>('ficha');
  const [direction, setDirection] = useState<1 | -1>(1);
  // Uma ficha em branco, do próprio jogador, já abre na criação do personagem.
  const [dialog, setDialog] = useState<OpenDialog | null>(() =>
    onRename && isBlank(values) ? { kind: 'criar' } : null,
  );
  const [shown, setShown] = useState<Shown | null>(null);
  const [editing, setEditing] = useState(false);

  // O resultado de uma rolagem chega depois (a pessoa arremessa os dados): vale sobre a ficha
  // daquele momento, não a de quando o botão foi tocado.
  const latest = useRef({ values, derived });
  useLayoutEffect(() => {
    latest.current = { values, derived };
  });

  const effects = useContext(BonusContext);
  const table = useSheetTurn(sheetId);
  const rollInitiative = useInitiativeRoll();

  const theme = lookOf(values);
  const synthetic = isSynthetic(values);
  const stress = stressOf(values);
  const life = currentOf(values, 'vida');
  const maxLife = maxLifeOf(derived);
  const radiation = currentOf(values, 'radiacao');
  const career = careerOf(values);
  const calc = (id: string) => computedOf(derived, id);
  // Quem embarca é o dono da ficha, não o Mestre que a abriu.
  useBoarding(onRename ? campaignId : undefined, sheetName, textOf(values, 'carreira'));

  const apply = (changes: Changes) => {
    for (const [id, value] of Object.entries(changes)) onChange(id, value);
  };
  const setCurrent = (id: string, current: number) =>
    onChange(id, { ...(values[id] as { current: number } | undefined), current });
  const say = (label: string, text: string) => setShown({ kind: 'aviso', label, text });
  const close = () => setDialog(null);
  const roll = (label: string, expression: string, onResult: (result: RollResult) => void) =>
    roller?.roll(label, expression, onResult);

  // ---------- Testes ----------

  const showTest = (test: TestResult) => {
    setShown(test);
    if (!test.weaponId || !causesPanic(test.dice)) return;
    // Um 1 no Estresse atirando: a arma esvazia.
    onChange(
      'armas',
      listOf(latest.current.values, 'armas').map((item) =>
        item.id === test.weaponId && item.values.usa_municao === true
          ? { ...item, values: { ...item.values, vazia: true } }
          : item,
      ),
    );
  };
  const rollTest = ({ label, skill, dice, burst, weaponId, damage }: ReadyTest) => {
    close();
    const stressDice = synthetic ? 0 : Math.min(10, stress + (burst ? 1 : 0));
    roll(label, poolExpression(dice, stressDice), (result) => {
      if (burst) apply(stressChange(latest.current.values, 1));
      // Atacar na própria vez é a ação lenta.
      if (weaponId && table?.active) table.change((now) => spendActions(now, 1, 1));
      showTest({
        kind: 'teste',
        label,
        skill,
        dice: diceOf(result),
        pushed: 0,
        story: 0,
        weaponId,
        damage,
      });
    });
  };
  const push = (test: TestResult) =>
    roll(`${test.label} (forçado)`, pushExpression(test.dice), (result) => {
      apply(pushCost(latest.current.values, test.skill, test.pushed));
      showTest({
        ...test,
        pushed: test.pushed + 1,
        dice: [...test.dice.filter(({ face }) => face === 6), ...diceOf(result)],
      });
    });
  /** O teste de pânico, sozinho ou por causa de um teste que está à mostra. */
  const panic = (test?: TestResult) => {
    close();
    roll('Teste de pânico', panicExpression(values), ({ total: rolled }) => {
      const total = Math.max(1, rolled);
      const outcome = { total, result: panicOf(total) };
      apply(applyPanic(latest.current.values, total));
      setShown(test ? { ...test, panic: outcome } : { kind: 'panico', ...outcome });
    });
  };
  const spendStory = (test: TestResult) => {
    onChange('historia', Math.max(0, numberOf(values, 'historia') - 1));
    setShown({ ...test, story: test.story + 1 });
  };
  const ask = (request: TestRequest) => setDialog({ kind: 'teste', request });
  const editItem = (title: string, list: string, item: ListItem | null, aside?: string) =>
    setDialog({ kind: 'item', title, list, item, ...(aside && { aside }) });

  // ---------- Dano, suprimentos e tempo ----------

  const takeDamage = (damage: number, factor: number) => {
    close();
    const finish = (blocked: number, dice: number) => {
      const { values: now } = latest.current;
      const changes = applyDamage(now, damage, blocked);
      apply(changes);
      const before = currentOf(now, 'vida');
      const left = 'vida' in changes ? currentOf({ ...now, ...changes }, 'vida') : before;
      const taken = Math.max(0, damage - blocked);
      const text = `${dice > 0 ? `A armadura segurou ${blocked}. ` : ''}${
        taken > 0 ? `${taken} de dano` : 'Nenhum dano passou'
      }. Vida ${left}.`;
      if (left === 0 && taken > 0) {
        editItem('Ferimento crítico', 'ferimentos', null, `${text} Role um ferimento.`);
      } else say('Dano', text);
    };
    const dice = armorDice(derived, factor);
    if (dice === 0) finish(0, 0);
    else roll('Armadura', poolExpression(dice, 0), ({ total }) => finish(total, dice));
  };
  const rollSupply = (id: SupplyId, name: string, empty: string) =>
    roll(`${name}: gasto`, supplyExpression(numberOf(values, id)), ({ total }) => {
      const { values: now } = latest.current;
      const changes = spendSupply(now, id, total);
      apply(changes);
      const left = Number(changes[id]);
      say(
        name,
        `${total === 0 ? 'Não gastou nada' : `Gastou ${total}`}. ${left === 0 ? empty : `Restam ${left}.`}`,
      );
    });
  const receiveRadiation = () => {
    const points = Math.min(10, radiation + 1);
    const dice = radiationDice(values, points);
    const finish = (damage: number) => {
      const { values: now } = latest.current;
      apply({ radiacao: { current: points }, ...applyDamage(now, damage, 0) });
      say('Radiação', `Subiu para ${points}. ${damage > 0 ? `${damage} de dano` : 'Sem dano'}.`);
    };
    if (dice === 0) finish(0);
    else roll('Radiação', poolExpression(dice, 0), ({ total }) => finish(total));
  };
  const passDay = () => {
    const rolled = (['comida', 'agua'] as const).filter((id) => numberOf(values, id) > 0);
    const finish = (result?: RollResult) => {
      let now = latest.current.values;
      let changes: Changes = {};
      const messages: string[] = [];
      for (const [id, name, , condition] of SUPPLIES) {
        if (id !== 'comida' && id !== 'agua') continue;
        const term = result?.terms[rolled.indexOf(id)];
        const step = term
          ? spendSupply(now, id, term.subtotal)
          : condition && !synthetic
            ? setCondition(now, condition, true)
            : {};
        now = { ...now, ...step };
        changes = { ...changes, ...step };
        messages.push(`${name}: ${numberOf(now, id)}`);
      }
      apply({ ...changes, ...healDay(now) });
      say('Um dia depois', `${messages.join('. ')}.`);
    };
    close();
    if (rolled.length === 0) finish();
    else
      roll(
        'Comida e água do dia',
        rolled.map((id) => supplyExpression(numberOf(values, id))).join('+'),
        finish,
      );
  };
  const recovered = (title: string, changes: Changes) => {
    const after = { ...values, ...changes };
    apply(changes);
    close();
    say(
      title,
      [
        currentOf(after, 'vida') > life && `Vida +${currentOf(after, 'vida') - life}`,
        stressOf(after) < stress && `Estresse −${stress - stressOf(after)}`,
        textOf(values, 'panico') && 'O pânico passou',
      ]
        .filter(Boolean)
        .join('. ') || 'Nada a recuperar',
    );
  };
  const checkTrauma = () =>
    roll('Empatia contra o trauma', poolExpression(calc('emp_total'), 0), ({ total }) => {
      const trauma = traumaItem(Math.random);
      apply({
        risco_trauma: false,
        ...(total === 0 && {
          traumas: [
            ...listOf(latest.current.values, 'traumas'),
            { id: newItemId(), values: trauma },
          ],
        }),
      });
      say('Trauma', total > 0 ? 'Aguentou. Sem trauma.' : `${trauma.nome}. ${trauma.efeito}`);
    });

  const reload = (weapon: ListItem) =>
    onChange(
      'armas',
      listOf(values, 'armas').map((item) =>
        item.id === weapon.id
          ? {
              ...item,
              values: {
                ...item.values,
                recargas: Math.max(0, itemNumber(item, 'recargas') - 1),
                vazia: false,
              },
            }
          : item,
      ),
    );
  const wear = (id: string) =>
    onChange(
      'equipamento',
      listOf(values, 'equipamento').map((item) => ({
        ...item,
        values: { ...item.values, vestido: item.id === id },
      })),
    );

  // ---------- Partes da folha ----------

  const text = (id: string, label: string, extra?: { rows?: number; className?: string }) => (
    <TextLine
      label={label}
      value={textOf(values, id)}
      {...extra}
      onChange={(value) => onChange(id, value)}
    />
  );
  const kit = turnKitOf(compiled.template.id);
  const turnStrip = table && kit && (
    <div className="vc-faixa vc-calma vc-vez" data-vez={table.active}>
      <b role="status">
        {table.phase === 'preparando'
          ? 'O combate vai começar.'
          : `Rodada ${table.round}. ${
              !table.active
                ? `Vez de ${table.who}.`
                : table.own
                  ? 'É a sua vez!'
                  : `É a vez de ${sheetName}.`
            }`}
      </b>
      {table.canRoll && kit.initiative && (
        <button
          type="button"
          className="vc-bt"
          onClick={() => void rollInitiative(kit.initiative ?? '')}
        >
          Tirar iniciativa
        </button>
      )}
      {table.phase === 'combate' && (
        <>
          <span className="vc-vez-acoes" role="group" aria-label="Ações do turno">
            {kit.actions.map((action, slot) => (
              <button
                key={action}
                type="button"
                className="vc-bt vc-curto"
                aria-pressed={!table.turn.spent.includes(slot)}
                onClick={() => table.change((now) => toggleAction(now, slot))}
              >
                {action}
              </button>
            ))}
          </span>
          {table.active && (
            <button type="button" className="vc-bt" onClick={table.pass}>
              Terminar turno
            </button>
          )}
        </>
      )}
    </div>
  );
  const warnings = (
    <>
      {life <= 0 && (
        <div className="vc-faixa">
          <b>Caído.</b>
          <span>
            Só se arrasta e fala baixo. Alguém precisa de Ajuda Médica para levantar você.
          </span>
          <button type="button" className="vc-bt" onClick={() => setCurrent('vida', 1)}>
            Fui levantado
          </button>
        </div>
      )}
      {listOf(values, 'ferimentos')
        .filter((item) => itemText(item, 'mata') && item.values.curado !== true)
        .map((item) => (
          <div key={item.id} className="vc-faixa">
            <b>
              {itemText(item, 'nome')}: mata em {itemText(item, 'mata')}.
            </b>
            <span>Teste de Resistência ao fim desse tempo, ou tratamento.</span>
            <button
              type="button"
              className="vc-bt"
              onClick={() =>
                onChange(
                  'ferimentos',
                  listOf(values, 'ferimentos').map((old) =>
                    old.id === item.id ? { ...old, values: { ...old.values, mata: '' } } : old,
                  ),
                )
              }
            >
              Estabilizado
            </button>
          </div>
        ))}
      {textOf(values, 'panico') && (
        <div className="vc-faixa">
          <b>{textOf(values, 'panico')}.</b>
          <span>{textOf(values, 'panico_efeito')}</span>
          <button type="button" className="vc-bt" onClick={() => apply(calm())}>
            Passou
          </button>
        </div>
      )}
    </>
  );

  const vitals = (
    <Panel
      title="Sinais vitais"
      className={stress >= 7 ? 'vc-tenso-3' : stress >= 4 ? 'vc-tenso-2' : undefined}
      actions={
        <button
          type="button"
          className="vc-bt vc-curto"
          onClick={() => setDialog({ kind: 'tempo' })}
        >
          Descansar
        </button>
      }
    >
      <Heartbeat life={life} max={maxLife} stress={stress} />
      <Measure icon={HeartPulseIcon} label="Vida" value={life} of={maxLife}>
        <button
          type="button"
          className="vc-bt vc-curto"
          onClick={() => setDialog({ kind: 'dano' })}
        >
          Dano
        </button>
      </Measure>
      <Cells
        label="Vida"
        kind="vida"
        value={life}
        max={maxLife}
        onChange={(value) => setCurrent('vida', value)}
      />
      {synthetic ? (
        <p className="vc-mudo">Sintético: sem Estresse, sem pânico e sem forçar teste.</p>
      ) : (
        <>
          <Measure icon={BiohazardIcon} label="Estresse" value={stress}>
            <button
              type="button"
              className="vc-bt vc-curto"
              onClick={() => setDialog({ kind: 'panico' })}
            >
              Pânico
            </button>
          </Measure>
          <Cells
            label="Estresse"
            kind="estresse"
            value={stress}
            max={10}
            onChange={(value) => setCurrent('estresse', value)}
          />
        </>
      )}
      <Measure icon={RadiationIcon} label="Radiação" value={radiation}>
        <button type="button" className="vc-bt vc-curto" onClick={receiveRadiation}>
          Receber
        </button>
      </Measure>
      <Cells
        label="Radiação"
        kind="radiacao"
        value={radiation}
        max={10}
        onChange={(value) => setCurrent('radiacao', value)}
      />
    </Panel>
  );

  const supplies = (
    <Panel title="Condições e suprimentos">
      <div className="vc-condicoes">
        {CONDITIONS.map(([id, label, effect]) => {
          const Icon = CONDITION_ICONS[id];
          const on = values[id] === true;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => apply(setCondition(values, id, !on))}
            >
              <i aria-hidden />
              <span>
                <b>{label}</b>
                <small>{effect}</small>
              </span>
              <Icon aria-hidden />
            </button>
          );
        })}
      </div>
      <div className="vc-suprimentos">
        {SUPPLIES.map(([id, label, empty]) => {
          const Icon = SUPPLY_ICONS[id];
          const amount = numberOf(values, id);
          return (
            <div key={id}>
              <span className="vc-rotulo">
                <Icon aria-hidden /> {label}
              </span>
              <Stepper
                label={label}
                hideLabel
                value={amount}
                max={20}
                onChange={(next) => apply(next > amount ? addSupply(values, id) : { [id]: next })}
              />
              <button
                type="button"
                className="vc-bt vc-curto"
                aria-label={`Rolar ${label}`}
                disabled={amount <= 0}
                onClick={() => rollSupply(id, label, empty)}
              >
                Rolar
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  );

  const list = (id: string, title: string, line: (item: ListItem) => string, done?: string) => (
    <ul className="vc-lista">
      {listOf(values, id).map((item) => (
        <li key={item.id} data-feito={done ? item.values[done] === true : undefined}>
          <button type="button" className="vc-item" onClick={() => editItem(title, id, item)}>
            <b>{itemText(item, 'nome')}</b>
            {line(item) && <small>{line(item)}</small>}
          </button>
        </li>
      ))}
    </ul>
  );
  const injuries = (
    <Panel
      title="Ferimentos"
      actions={
        <button
          type="button"
          className="vc-bt vc-curto"
          onClick={() => editItem('Ferimento crítico', 'ferimentos', null)}
        >
          Novo
        </button>
      }
    >
      {listOf(values, 'ferimentos').length === 0 && (
        <p className="vc-mudo">Inteiro, por enquanto.</p>
      )}
      {list(
        'ferimentos',
        'Ferimento crítico',
        (item) =>
          item.values.curado === true
            ? 'Curado'
            : [
                itemText(item, 'efeito').replace(/\.$/, ''),
                itemText(item, 'mata') && `Mata em ${itemText(item, 'mata')}`,
                itemNumber(item, 'dias') > 0 &&
                  `${itemNumber(item, 'dias')} ${itemNumber(item, 'dias') === 1 ? 'dia' : 'dias'} para curar`,
              ]
                .filter(Boolean)
                .join('. '),
        'curado',
      )}
      {listOf(values, 'traumas').length > 0 && <p className="vc-rotulo">Traumas</p>}
      {list('traumas', 'Trauma', (item) =>
        [itemText(item, 'gatilho'), itemText(item, 'efeito')].filter(Boolean).join(': '),
      )}
      <button type="button" className="vc-link" onClick={() => editItem('Trauma', 'traumas', null)}>
        Anotar um trauma
      </button>
    </Panel>
  );

  const face = portrait ? <img src={portrait.src} alt={`Retrato de ${sheetName}`} /> : <Helmet />;
  const identity = (
    <section className="vc-identidade" aria-label="Personagem">
      {onRename ? (
        <PortraitPicker
          sheetId={sheetId}
          name={sheetName}
          portrait={portrait}
          face={face}
          className="vc-foto retrato-da-folha"
        />
      ) : (
        <span className="vc-foto retrato-da-folha">{face}</span>
      )}
      <div className="vc-cracha">
        <TextLine
          label="Nome"
          className="vc-nome"
          value={sheetName}
          readOnly={!onRename}
          onChange={(next) => next.trim() && onRename?.(next)}
        />
        {text('carreira', 'Carreira')}
        {text('aparencia', 'Aparência')}
        {text('personalidade', 'Personalidade')}
        {text('origem', 'De onde veio')}
        <div className="vc-linha">
          <span className="vc-rotulo">Onde está</span>
          <button type="button" className="vc-valor" onClick={() => setDialog({ kind: 'lugar' })}>
            {PLACES[theme['data-tema']]?.name ?? 'Cargueiro'}
          </button>
        </div>
      </div>
    </section>
  );

  const attribute = ([id, label]: (typeof ATTRIBUTES)[number]) => (
    <div key={id} className="vc-atributo" data-atributo={id}>
      <h3>{label}</h3>
      {editing ? (
        <Stepper
          label={label}
          hideLabel
          value={numberOf(values, id, 3)}
          min={1}
          max={8}
          onChange={(value) => onChange(id, value)}
        />
      ) : (
        <button
          type="button"
          className="vc-octogono"
          aria-label={`Testar ${label}, ${calc(`${id}_total`)}`}
          onClick={() => ask({ label, target: id })}
        >
          <span>{calc(`${id}_total`)}</span>
        </button>
      )}
    </div>
  );
  const skill = (id: SkillId) => {
    const Icon = SKILL_ICONS[id];
    const label = skillName(id);
    const helped = effects.get(id)?.total ?? 0;
    const value = numberOf(values, id) + (editing ? 0 : helped);
    const penalty = modifiersOf(values, id).reduce(
      (sum, modifier) => sum + (modifier.optional ? 0 : modifier.value),
      0,
    );
    if (editing) {
      return (
        <div key={id} className="vc-pericia vc-editando">
          <span>{label}</span>
          <Stepper
            label={label}
            hideLabel
            value={value}
            max={5}
            onChange={(next) => onChange(id, next)}
          />
        </div>
      );
    }
    return (
      <button
        key={id}
        type="button"
        className="vc-pericia"
        data-carreira={career?.skills.includes(id)}
        data-penalidade={penalty < 0}
        aria-label={`Testar ${label}, ${value}${penalty < 0 ? `, com ${formatNumber(penalty)}` : ''}`}
        onClick={() => ask({ label, target: id })}
      >
        <span>
          <Icon aria-hidden /> {label}
        </span>
        <span className="vc-octogono">
          <span>{value}</span>
        </span>
      </button>
    );
  };
  const attributes = (
    <section className="vc-atributos" aria-label="Atributos e perícias">
      <button type="button" className="vc-link vc-editar" onClick={() => setEditing(!editing)}>
        {editing ? 'Pronto' : 'Editar atributos'}
      </button>
      <div className="vc-losango">
        <svg aria-hidden viewBox="0 0 280 236" preserveAspectRatio="none">
          <path d="M140 40L244 118L140 196L36 118Z" />
          <path d="M140 72L200 118L140 164L80 118Z" opacity=".4" />
        </svg>
        {ATTRIBUTES.map(attribute)}
        <em>{editing ? 'Editando' : 'Toque para testar'}</em>
      </div>
      {ATTRIBUTES.map(([id]) => (
        <div key={id} className="vc-pericias" data-atributo={id}>
          {SKILLS.filter(([, , owner]) => owner === id).map(([owned]) => skill(owned))}
        </div>
      ))}
    </section>
  );

  const attackDice = (target: SkillId, bonus: number) =>
    calc(`${attributeOf(target)}_total`) + numberOf(values, target) + bonus;
  const gear = listOf(values, 'equipamento');
  const worn = gear.find((item) => item.values.vestido === true);
  const weapons = (
    <Panel
      title="Armas e armadura"
      actions={
        <button
          type="button"
          className="vc-bt vc-forte vc-curto"
          onClick={() => setDialog({ kind: 'escolher', list: 'armas' })}
        >
          Pôr arma
        </button>
      }
    >
      <div className="vc-armadura">
        <span className="vc-escudo" role="img" aria-label={`Armadura ${calc('armadura')}`}>
          {calc('armadura')}
        </span>
        <label className="vc-linha">
          <span className="vc-rotulo">Armadura vestida</span>
          <select value={worn?.id ?? ''} onChange={(event) => wear(event.target.value)}>
            <option value="">Nenhuma</option>
            {gear
              .filter((item) => itemNumber(item, 'armadura') > 0 || item.id === worn?.id)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {itemText(item, 'nome')}
                </option>
              ))}
          </select>
        </label>
      </div>
      <ul className="vc-lista">
        {listOf(values, 'armas').map((item) => {
          const target = itemText(item, 'pericia') === 'corpo' ? 'corpo' : 'distancia';
          const name = itemText(item, 'nome');
          const bonus = itemNumber(item, 'bonus');
          const damage = itemNumber(item, 'dano', 1);
          const empty = item.values.vazia === true;
          const reloads = itemNumber(item, 'recargas');
          return (
            <li key={item.id} className="vc-arma">
              <button
                type="button"
                className="vc-item"
                onClick={() => editItem('Arma', 'armas', item)}
              >
                <b>{name}</b>
                <small>
                  Bônus {formatNumber(bonus, true)}, dano {damage},{' '}
                  {RANGES[itemText(item, 'alcance')] ?? 'médio'}
                  {itemText(item, 'descricao') && `. ${itemText(item, 'descricao')}`}
                </small>
              </button>
              {item.values.usa_municao === true && (
                <button
                  type="button"
                  className="vc-bt vc-curto"
                  data-vazia={empty}
                  aria-label={`Recarregar ${name}. ${reloads === 1 ? 'Resta' : 'Restam'} ${reloads}`}
                  disabled={reloads <= 0}
                  onClick={() => reload(item)}
                >
                  {empty ? 'Vazia' : 'Recargas'} {reloads}
                </button>
              )}
              <button
                type="button"
                className="vc-bt vc-forte vc-curto"
                aria-label={`Atacar com ${name}, ${attackDice(target, bonus)} dados`}
                onClick={() => ask({ label: name, target, weapon: item, damage })}
              >
                Atacar {attackDice(target, bonus)}
              </button>
            </li>
          );
        })}
        <li className="vc-arma">
          <span className="vc-item">
            <b>Mãos vazias</b>
            <small>Bônus 0, dano {UNARMED_DAMAGE}, encostado</small>
          </span>
          <button
            type="button"
            className="vc-bt vc-forte vc-curto"
            aria-label={`Atacar com as mãos vazias, ${attackDice('corpo', 0)} dados`}
            onClick={() => ask({ label: 'Mãos vazias', target: 'corpo', damage: UNARMED_DAMAGE })}
          >
            Atacar {attackDice('corpo', 0)}
          </button>
        </li>
      </ul>
    </Panel>
  );

  const load = calc('carga');
  const loadMax = calc('carga_max');
  const belongings = (
    <Panel
      title="Equipamento"
      actions={
        <button
          type="button"
          className="vc-bt vc-forte vc-curto"
          onClick={() => setDialog({ kind: 'escolher', list: 'equipamento' })}
        >
          Pôr item
        </button>
      }
    >
      <div className="vc-carga" data-pesado={load > loadMax}>
        <b>Carga</b>
        <i
          aria-hidden
          style={
            {
              '--cheio': loadMax > 0 ? Math.min(1, Math.max(0, load / loadMax)) : 0,
            } as CSSProperties
          }
        />
        <span>
          {formatNumber(load)} de {formatNumber(loadMax)}
        </span>
      </div>
      {load > loadMax && <p className="vc-alerta">Pesado: teste Resistência para correr.</p>}
      {list('equipamento', 'Item', (item) => {
        const amount = itemNumber(item, 'qtd', 1);
        return [
          amount !== 1 && `${formatNumber(amount)} unidades`,
          item.values.vestido === true && 'Vestido',
          itemText(item, 'descricao'),
          itemNumber(item, 'peso') > 0 && `Peso ${formatNumber(itemNumber(item, 'peso') * amount)}`,
        ]
          .filter(Boolean)
          .join('. ');
      })}
      {text('minusculos', 'Itens minúsculos, sem peso', { rows: 2 })}
      <div className="vc-dupla">
        {text('especial', 'Item especial')}
        <div className="vc-linha">
          <span className="vc-rotulo">Dinheiro</span>
          <button
            type="button"
            className="vc-valor"
            aria-label={`Dinheiro: ${formatNumber(numberOf(values, 'dinheiro'))}. Alterar`}
            onClick={() => setDialog({ kind: 'campos', title: 'Dinheiro', ids: ['dinheiro'] })}
          >
            {formatNumber(numberOf(values, 'dinheiro'))}
          </button>
        </div>
      </div>
    </Panel>
  );

  const talents = (
    <Panel
      title="Talentos"
      actions={
        <button
          type="button"
          className="vc-bt vc-forte vc-curto"
          onClick={() => setDialog({ kind: 'escolher', list: 'talentos' })}
        >
          Pôr talento
        </button>
      }
    >
      {listOf(values, 'talentos').length === 0 && <p className="vc-mudo">Nenhum ainda.</p>}
      {list('talentos', 'Talento', (item) => itemText(item, 'descricao'))}
    </Panel>
  );

  const progress = (
    <Panel
      title="Experiência e história"
      actions={
        <button
          type="button"
          className="vc-bt vc-curto"
          disabled={numberOf(values, 'xp') < 5}
          onClick={() => setDialog({ kind: 'melhorar' })}
        >
          Melhorar
        </button>
      }
    >
      <p className="vc-rotulo">Experiência: 5 pontos, uma melhoria</p>
      <Cells
        label="Experiência"
        kind="pontos"
        value={numberOf(values, 'xp')}
        max={10}
        onChange={(value) => onChange('xp', value)}
      />
      <p className="vc-rotulo">Pontos de história: cada um vale um sucesso</p>
      <Cells
        label="Pontos de história"
        kind="pontos"
        value={numberOf(values, 'historia')}
        max={3}
        onChange={(value) => onChange('historia', value)}
      />
    </Panel>
  );

  const allies = (
    <Panel title="Aliados">
      <BonusAllies gives={ALLY_GIVES} button={() => 'vc-bt vc-curto'} />
    </Panel>
  );

  const relations = (
    <Panel title="Meta e relações">
      {text('meta', 'Meta pessoal, em segredo', { rows: 3 })}
      {text('camarada', 'Camarada')}
      {text('rival', 'Rival')}
    </Panel>
  );

  // ---------- Janela aberta ----------

  const drawFor = (id: string): DrawAction | undefined => {
    switch (id) {
      case 'ferimentos':
        return {
          label: 'Rolar na tabela',
          run: (set) =>
            roll('Ferimento crítico', injuryExpression, ({ total }) =>
              set(injuryItem(latest.current.values, total)),
            ),
        };
      case 'traumas':
        return { label: 'Sortear trauma', run: (set) => set(traumaItem(Math.random)) };
      default:
        return undefined;
    }
  };
  const renderDialog = () => {
    if (!dialog) return null;
    const common = { theme, onClose: close };
    switch (dialog.kind) {
      case 'criar':
        return (
          <CreatorDialog
            {...common}
            name={sheetName}
            values={values}
            derived={derived}
            newId={newItemId}
            apply={apply}
            onRename={onRename}
          />
        );
      case 'teste':
        return (
          <TestDialog
            {...common}
            request={dialog.request}
            values={values}
            derived={derived}
            onRoll={rollTest}
            onReload={reload}
          />
        );
      case 'dano':
        return <DamageDialog {...common} armor={calc('armadura')} onApply={takeDamage} />;
      case 'panico':
        return <PanicDialog {...common} values={values} onRoll={() => panic()} />;
      case 'lugar':
        return (
          <AppearanceDialog {...common} values={values} compiled={compiled} onChange={onChange} />
        );
      case 'tempo':
        return (
          <TimeDialog
            {...common}
            values={values}
            onRest={(turns) => recovered('Descanso', rest(values, derived, turns))}
            onSleep={() => recovered('Turno longo', sleep(values, derived))}
            onKeepsake={() =>
              recovered(textOf(values, 'especial') || 'Item especial', {
                especial_usado: true,
                ...stressChange(values, -1),
              })
            }
            onDay={passDay}
            onAct={() => onChange('especial_usado', false)}
            onDecontaminate={() => setCurrent('radiacao', Math.max(0, radiation - 1))}
          />
        );
      case 'sessao':
        return (
          <SessionDialog
            {...common}
            values={values}
            onTrauma={checkTrauma}
            onFinish={(experience, story) => {
              apply({
                xp: numberOf(values, 'xp') + experience,
                xp_total: numberOf(values, 'xp_total') + experience,
                ...(story && { historia: Math.min(3, numberOf(values, 'historia') + 1) }),
                especial_usado: false,
                ...calm(),
              });
              close();
            }}
          />
        );
      case 'melhorar': {
        const spend = (changes: Changes) => {
          apply({ ...changes, xp: numberOf(values, 'xp') - 5 });
          close();
        };
        return (
          <ImproveDialog
            {...common}
            values={values}
            onSkill={(id) => spend({ [id]: numberOf(values, id) + 1 })}
            onTalent={(name) =>
              spend({
                talentos: [
                  ...listOf(values, 'talentos'),
                  { id: newItemId(), values: talentItem(name) },
                ],
              })
            }
          />
        );
      }
      case 'escolher': {
        const picker = PICKERS[dialog.list];
        return (
          <PickerDialog
            {...common}
            key={dialog.list}
            title={picker.title}
            options={picker.options}
            onPick={(name) => {
              const item = picker.item(name);
              if (item) {
                onChange(dialog.list, [
                  ...listOf(values, dialog.list),
                  { id: newItemId(), values: item },
                ]);
              }
              close();
            }}
            onWrite={() => editItem(picker.single, dialog.list, null)}
          />
        );
      }
      case 'campos':
        return (
          <FieldsDialog
            {...common}
            title={dialog.title}
            fields={dialog.ids.flatMap((id) => {
              const field = compiled.fieldsById.get(id);
              return field && !['list', 'resource', 'computed'].includes(field.type)
                ? [field as ListItemFieldDef]
                : [];
            })}
            values={values}
            onChange={onChange}
          />
        );
      case 'item': {
        const { list: id, item } = dialog;
        const field = compiled.fieldsById.get(id) as FieldOf<'list'> | undefined;
        if (!field) return null;
        const items = listOf(values, id);
        return (
          <ItemDialog
            {...common}
            title={dialog.title}
            aside={dialog.aside}
            field={field}
            item={item}
            draw={item ? undefined : drawFor(id)}
            onSave={(next) => {
              onChange(
                id,
                item
                  ? items.map((old) => (old.id === item.id ? { ...old, values: next } : old))
                  : [...items, { id: newItemId(), values: next }],
              );
              close();
            }}
            onDelete={() => {
              onChange(
                id,
                items.filter((old) => old.id !== item?.id),
              );
              close();
            }}
          />
        );
      }
    }
  };

  const sides: readonly (readonly [Side, string])[] = [
    ['ficha', 'Ficha'],
    ['nave', 'Nave'],
    ...(notes ? ([['anotacoes', 'Anotações']] as const) : []),
  ];
  const test = shown?.kind === 'teste' ? shown : null;
  return (
    <div className="vc-ficha">
      <div className="vc-palco">
        <div {...theme} className="dark vc-cores vc-folha">
          <SheetBar
            back={back}
            sides={sides}
            side={side}
            onSide={(next, towards) => {
              setDirection(towards);
              setSide(next);
            }}
            modes={[]}
            mode={undefined}
            onMode={() => undefined}
          >
            {tools}
            <button
              type="button"
              className="fb-bt fb-so-icone"
              onClick={() => setDialog({ kind: 'lugar' })}
            >
              <PaletteIcon aria-hidden /> <span>Aparência</span>
            </button>
            {menu}
          </SheetBar>
          <div
            role="tabpanel"
            className="vc-corpo"
            data-lado={side}
            style={{ '--fb-lado': direction } as CSSProperties}
          >
            {turnStrip}
            <div key={side} className="fb-entra">
              {side === 'ficha' && (
                <>
                  {warnings}
                  <div className="vc-colunas">
                    <div>
                      {vitals}
                      {supplies}
                      {injuries}
                    </div>
                    <div>
                      {identity}
                      {attributes}
                      {weapons}
                    </div>
                    <div>
                      {belongings}
                      {talents}
                      {progress}
                      {relations}
                      {allies}
                    </div>
                  </div>
                  <div className="vc-botoes vc-fim">
                    <button
                      type="button"
                      className="vc-bt"
                      onClick={() => setDialog({ kind: 'criar' })}
                    >
                      Criar personagem
                    </button>
                    <button
                      type="button"
                      className="vc-bt"
                      onClick={() => setDialog({ kind: 'sessao' })}
                    >
                      Fim da sessão
                    </button>
                  </div>
                </>
              )}
              {side === 'nave' && campaignId && (
                <CrewShip
                  campaignId={campaignId}
                  theme={theme}
                  compiled={compiled}
                  sheet={values}
                  newItemId={newItemId}
                  say={say}
                  onTest={ask}
                />
              )}
              {side === 'nave' && !campaignId && (
                <ShipDeck
                  theme={theme}
                  compiled={compiled}
                  values={values}
                  canShape={compiled.fieldsById.has('nave_planta')}
                  onChange={onChange}
                  newItemId={newItemId}
                  say={say}
                  onTest={ask}
                />
              )}
              {side === 'anotacoes' && <div className="vc-notas">{notes}</div>}
            </div>
          </div>
          {shown && (
            <RollCard
              shown={shown}
              canPush={
                test !== null &&
                !test.panic &&
                !causesPanic(test.dice) &&
                stress < 10 &&
                test.pushed < pushesOf(values, test.skill) &&
                test.dice.some(({ face }) => face !== 6)
              }
              storyPoints={test ? numberOf(values, 'historia') : 0}
              onPush={() => test && push(test)}
              onStory={() => test && spendStory(test)}
              onPanic={() => test && panic(test)}
              onClose={() => setShown(null)}
            />
          )}
        </div>
      </div>
      {renderDialog()}
    </div>
  );
}
