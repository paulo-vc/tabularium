import {
  defaultValue,
  parseDice,
  stepDiceExpression,
  type CompiledTemplate,
  type DerivedValues,
  type FieldOf,
  type FieldValue,
  type ListItem,
  type Portrait,
  type ResourceValue,
  type SheetValues,
} from '@tabula/domain';
import {
  ChevronDownIcon,
  DicesIcon,
  MinusIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useHeightVar } from '@/components/use-height-var';
import { sheetImagesChars } from '@/lib/image-processing';
import { cn } from '@/lib/utils';
import { attackExpression, RollContext } from '../roll-context';
import { SheetBar } from '../SheetBar';
import { ResourceVital } from '../SheetVitals';
import { useDraft } from '../use-draft';
import { MysteriumCustomizer } from './MysteriumCustomizer';
import { BandTag, MysteriumDie, MysteriumScene, UmbralSigil } from './MysteriumGlyphs';
import {
  MysteriumImagePicker,
  MysteriumLightbox,
  MysteriumPortraitStage,
  MysteriumThumb,
} from './MysteriumMedia';
import './mysterium.css';
import { MysteriumVerso } from './MysteriumVerso';
import {
  isUmbralElement,
  MYSTERIUM_ATTRS,
  MYSTERIUM_SKILLS,
  PROFILE_META,
  resolveAccent,
  themeById,
  themeVars,
  UMBRAL_ELEMENTS,
  type MysteriumAttrId,
  type MysteriumBandStyle,
  type MysteriumDieFinish,
  type MysteriumFrameStyle,
  type MysteriumPortraitStyle,
} from './themes';

const DICE_STEPS = [
  { value: 'd4', sides: 4 },
  { value: 'd6', sides: 6 },
  { value: 'd8', sides: 8 },
  { value: 'd10', sides: 10 },
  { value: 'd12', sides: 12 },
] as const;

const stepIndexOf = (value: string) =>
  Math.max(
    0,
    DICE_STEPS.findIndex((step) => step.value === value),
  );

const sidesOf = (value: unknown, fallback = 4) => {
  if (typeof value !== 'string') return fallback;
  return DICE_STEPS.find((step) => step.value === value)?.sides ?? fallback;
};

const listOf = (values: SheetValues, id: string): ListItem[] =>
  Array.isArray(values[id]) ? (values[id] as ListItem[]) : [];

const strItem = (item: ListItem, key: string, fallback = '') =>
  typeof item.values[key] === 'string' ? (item.values[key] as string) : fallback;

const numItem = (item: ListItem, key: string, fallback = 0) =>
  typeof item.values[key] === 'number' ? (item.values[key] as number) : fallback;

const derivedNum = (derived: DerivedValues, id: string, fallback = 0) => {
  const entry = derived.computed[id];
  return entry?.ok ? entry.value : fallback;
};

/**
 * A rolagem de uma aptidão extra fica guardada no item: é ela que o Mestre rola e que sai na
 * impressão. Acompanha o dado do atributo base.
 */
const extraRoll = (base: string, dado: string, attrSides: Record<MysteriumAttrId, number>) =>
  `1d${attrSides[base as MysteriumAttrId] ?? 6}+1d${sidesOf(dado)}`;

const withModifier = (modifier: number) =>
  modifier === 0 ? '' : modifier > 0 ? `+${modifier}` : `−${Math.abs(modifier)}`;

type FrontDialog =
  | { kind: 'ataque'; item: ListItem | null }
  | { kind: 'habilidade'; item: ListItem | null }
  | { kind: 'pericia_extra'; item: ListItem | null };

type Side = 'frente' | 'verso' | 'anotacoes';
const SIDES: readonly (readonly [Side, string])[] = [
  ['frente', 'Frente'],
  ['verso', 'Verso'],
  ['anotacoes', 'Anotações'],
];
/** Nos dados de passo, vantagem e desvantagem sobem e descem um dado. */
const STEP_LABELS = [
  ['desvantagem', '−1 passo'],
  ['normal', 'Normal'],
  ['vantagem', '+1 passo'],
] as const;

export function MysteriumSheet({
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
  rest,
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
  /** Da página: voltar, dados e bônus, o menu e o descanso, que aqui ficam na ficha. */
  back: ReactNode;
  tools: ReactNode;
  menu: ReactNode;
  rest: ReactNode;
}) {
  const roller = useContext(RollContext);
  const thumbBar = useHeightVar('--barra-polegar');
  const [view, setView] = useState<Side>('frente');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [training, setTraining] = useState(false);
  const [collapsedHabs, setCollapsedHabs] = useState<Set<string>>(() => new Set());
  const [dialog, setDialog] = useState<FrontDialog | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(sheetName);

  // Personalização visual salva nos campos da ficha
  const themeId = typeof values.tema === 'string' && values.tema ? values.tema : 'hemogeia';
  const customColor = typeof values.cor_tema === 'string' ? values.cor_tema : '';
  const bandStyle = (
    typeof values.estilo_faixa === 'string' && values.estilo_faixa ? values.estilo_faixa : 'auto'
  ) as MysteriumBandStyle;
  const frameStyle = (
    typeof values.moldura === 'string' && values.moldura ? values.moldura : 'dupla'
  ) as MysteriumFrameStyle;
  const portraitStyle = (
    typeof values.estilo_retrato === 'string' && values.estilo_retrato
      ? values.estilo_retrato
      : 'moldura'
  ) as MysteriumPortraitStyle;
  const dieFinishSetting = (
    typeof values.acabamento_dado === 'string' && values.acabamento_dado
      ? values.acabamento_dado
      : 'auto'
  ) as MysteriumDieFinish;
  const retratoZoom = typeof values.retrato_zoom === 'number' ? values.retrato_zoom : 1;
  const retratoX = typeof values.retrato_x === 'number' ? values.retrato_x : 50;
  const retratoY = typeof values.retrato_y === 'number' ? values.retrato_y : 20;
  const retratoFlipH = values.retrato_flip_h === true;
  const retratoFlipV = values.retrato_flip_v === true;

  const theme = themeById(themeId);
  const effectiveAccent = resolveAccent(theme, customColor);
  const resolvedFinish = dieFinishSetting === 'auto' ? theme.finish : dieFinishSetting;

  // Dados principais do agente
  const perfilId = typeof values.perfil === 'string' && values.perfil ? values.perfil : 'executor';
  const profile = PROFILE_META[perfilId] ?? {
    name: 'Executor',
    resource: 'Ímpeto',
    maxBoxes: 3,
    summary: 'Acumula Ímpeto ao falhar; gaste para +1d6 ou +1 passo.',
  };
  const vocacao = typeof values.vocacao === 'string' ? values.vocacao : '';
  const nivel = typeof values.nivel === 'number' ? values.nivel : 2;
  const ac = typeof values.ac === 'number' ? values.ac : 0;
  const armadura = typeof values.armadura === 'number' ? values.armadura : 0;
  const recursoPerfil = typeof values.recurso_perfil === 'number' ? values.recurso_perfil : 0;

  const resourceOf = (id: 'pv' | 'pd'): ResourceValue => {
    const raw = values[id];
    if (raw && typeof raw === 'object' && 'current' in raw) return raw as ResourceValue;
    const field = compiled.fieldsById.get(id);
    return (field ? defaultValue(field) : { current: 12, max: 12 }) as ResourceValue;
  };
  const pv = resourceOf('pv');
  const pd = resourceOf('pd');
  const pvMax = pv.max ?? 12;
  const pdMax = pd.max ?? 12;

  const budgetPvPd = derivedNum(derived, 'orcamento_pv_pd', 24);
  const saldoPvPd = derivedNum(derived, 'pv_pd_saldo', budgetPvPd - (pvMax + pdMax));
  const passosUsados = derivedNum(derived, 'passos_usados', 0);
  const passosLimite = derivedNum(derived, 'passos_limite', 10);
  const passoTeto = derivedNum(derived, 'passo_teto', 8);

  const attrSides: Record<MysteriumAttrId, number> = {
    fisico: sidesOf(values.fisico, 6),
    mente: sidesOf(values.mente, 6),
    emocao: sidesOf(values.emocao, 6),
  };

  const conditionsField = compiled.fieldsById.get('condicoes') as FieldOf<'select'> | undefined;
  const activeConditions = Array.isArray(values.condicoes) ? (values.condicoes as string[]) : [];
  const ataques = listOf(values, 'ataques');
  const habilidades = listOf(values, 'habilidades');
  const periciasExtras = listOf(values, 'pericias_extras');

  // O atributo ou o dado da aptidão pode mudar aqui, pelo Mestre ou num backup.
  useEffect(() => {
    let stale = false;
    const updated = periciasExtras.map((item) => {
      const teste = extraRoll(
        strItem(item, 'base', 'mente') || 'mente',
        strItem(item, 'dado', 'd4'),
        attrSides,
      );
      if (strItem(item, 'teste') === teste) return item;
      stale = true;
      return { ...item, values: { ...item.values, teste } };
    });
    if (stale) onChange('pericias_extras', updated);
  });

  const rollStep = (label: string, sides: number[], modifier = 0) => {
    if (!roller) return;
    const expression = stepDiceExpression(sides, modifier, roller.mode);
    roller.roll(label, expression);
    roller.setMode('normal');
  };

  const stepField = (fieldId: string, currentValue: unknown, delta: -1 | 1) => {
    const idx = stepIndexOf(typeof currentValue === 'string' ? currentValue : 'd4');
    const next = DICE_STEPS[idx + delta];
    if (next) onChange(fieldId, next.value);
  };

  const setResourceCur = (id: 'pv' | 'pd', cur: number, max: number) => {
    const clamped = Math.max(0, Math.min(max, cur));
    const current = id === 'pv' ? pv : pd;
    onChange(id, { ...current, current: clamped, max });
  };

  const setResourceMax = (id: 'pv' | 'pd', max: number) => {
    const nextMax = Math.max(0, Math.min(60, max));
    const current = id === 'pv' ? pv : pd;
    onChange(id, { ...current, max: nextMax, current: Math.min(current.current, nextMax) });
  };

  const toggleCondition = (value: string) => {
    const next = activeConditions.includes(value)
      ? activeConditions.filter((c) => c !== value)
      : [...activeConditions, value];
    onChange('condicoes', next);
  };

  const upsertList = (fieldId: string, id: string | null, nextValues: Record<string, unknown>) => {
    const current = listOf(values, fieldId);
    const cleaned = nextValues as ListItem['values'];
    if (id === null) {
      onChange(fieldId, [...current, { id: newItemId(), values: cleaned }]);
    } else {
      onChange(
        fieldId,
        current.map((item) => (item.id === id ? { ...item, values: cleaned } : item)),
      );
    }
  };

  const removeList = (fieldId: string, id: string) => {
    onChange(
      fieldId,
      listOf(values, fieldId).filter((item) => item.id !== id),
    );
  };

  const toggleCollapseHab = (id: string) => {
    setCollapsedHabs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const cycleProfile = () => {
    const order = ['executor', 'analista', 'vigilante'] as const;
    const idx = order.indexOf(perfilId as (typeof order)[number]);
    const next = order[(idx + 1) % order.length] ?? 'executor';
    onChange('perfil', next);
  };

  const boxes = (
    <>
      <BoxResource
        label="PV"
        current={pv.current}
        max={pvMax}
        color="var(--m-acc)"
        ink="var(--m-ink)"
        budgetInfo={`Orçamento PV + PD: ${budgetPvPd} (falta ${saldoPvPd})`}
        onCurrent={(next) => setResourceCur('pv', next, pvMax)}
        onMax={(next) => setResourceMax('pv', next)}
      />
      <BoxResource
        label="PD"
        current={pd.current}
        max={pdMax}
        color="#2f7fd6"
        ink="#fff"
        budgetInfo={`Orçamento PV + PD: ${budgetPvPd} (falta ${saldoPvPd})`}
        onCurrent={(next) => setResourceCur('pd', next, pdMax)}
        onMax={(next) => setResourceMax('pd', next)}
      />
      <div className="m-linha">
        <strong className="m-num">RD {armadura}</strong>
        <button
          type="button"
          aria-label="Diminuir Armadura RD"
          disabled={armadura <= 0}
          onClick={() => onChange('armadura', Math.max(0, armadura - 1))}
          className="m-bt m-bt-q"
        >
          −
        </button>
        <button
          type="button"
          aria-label="Aumentar Armadura RD"
          disabled={armadura >= 30}
          onClick={() => onChange('armadura', Math.min(30, armadura + 1))}
          className="m-bt m-bt-q"
        >
          +
        </button>
        <div className="m-recurso" title={profile.summary}>
          <span>{profile.resource}</span>
          {Array.from({ length: profile.maxBoxes }, (_, i) => {
            const filled = i < recursoPerfil;
            return (
              <button
                key={i}
                type="button"
                aria-label={`${profile.resource} ${i + 1}`}
                aria-pressed={filled}
                onClick={() =>
                  onChange('recurso_perfil', filled && i + 1 === recursoPerfil ? i : i + 1)
                }
                className="m-hbx"
              />
            );
          })}
        </div>
      </div>
    </>
  );

  const skillsSection = (
    <section className={cn('m-tri', training && 'm-treina')}>
      <Titulo
        action={
          <button
            type="button"
            aria-pressed={training}
            title={`Teto do nível ${nivel}: d${passoTeto}`}
            onClick={() => setTraining((on) => !on)}
            className={cn('m-bt', training && 'm-bt-forte')}
          >
            {training ? 'Pronto' : 'Treinar'}{' '}
            <span className={cn(passosUsados > passosLimite && 'm-estourou')}>
              {passosUsados}/{passosLimite}
            </span>
          </button>
        }
      >
        Atributos e perícias
      </Titulo>
      <div className="m-trio">
        {MYSTERIUM_ATTRS.map((attr) => {
          const raw = typeof values[attr.id] === 'string' ? (values[attr.id] as string) : 'd6';
          const sides = attrSides[attr.id];
          const step = stepIndexOf(raw);
          return (
            <div key={attr.id}>
              <div className="m-atb">
                <button
                  type="button"
                  aria-label={`Rolar ${attr.label}`}
                  title={`Rolar ${attr.label} (d${sides})`}
                  onClick={() => rollStep(attr.label, [sides])}
                  className="m-rol"
                >
                  <MysteriumDie sides={sides} accent finish={resolvedFinish} className="m-dg" />
                  <strong>{attr.label}</strong>
                </button>
                <div className="m-passos">
                  <button
                    type="button"
                    aria-label={`Aumentar ${attr.label}`}
                    disabled={step >= DICE_STEPS.length - 1}
                    onClick={() => stepField(attr.id, raw, 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    aria-label={`Diminuir ${attr.label}`}
                    disabled={step <= 0}
                    onClick={() => stepField(attr.id, raw, -1)}
                  >
                    −
                  </button>
                </div>
              </div>
              <ul>
                {MYSTERIUM_SKILLS[attr.id].map((skill) => {
                  const fieldId = `${skill.id}_dado`;
                  const rawSkill =
                    typeof values[fieldId] === 'string' ? (values[fieldId] as string) : 'd4';
                  const skillSides = sidesOf(rawSkill, 4);
                  const skillStep = stepIndexOf(rawSkill);
                  // O calculado da perícia já traz os bônus ativos da ficha.
                  const bonus = Math.trunc(derivedNum(derived, skill.id));
                  return (
                    <li key={skill.id} className={cn('m-li', skillSides > 4 && 'm-li-treinada')}>
                      <button
                        type="button"
                        aria-label={`Rolar ${skill.label}`}
                        title={`Rolar ${skill.label}: d${sides} + d${skillSides}${withModifier(bonus)}`}
                        onClick={() => rollStep(skill.label, [sides, skillSides], bonus)}
                        className="m-rol"
                      >
                        <span className="m-nm">{skill.label}</span>
                        {bonus !== 0 && <b className="m-num">{withModifier(bonus)}</b>}
                        <MysteriumDie sides={skillSides} accent={false} className="m-dp" />
                        <MysteriumDie
                          sides={sides}
                          accent
                          finish={resolvedFinish}
                          className="m-dp m-do-atributo"
                        />
                      </button>
                      {training && (
                        <span className="m-passos">
                          <button
                            type="button"
                            aria-label={`Diminuir ${skill.label}`}
                            disabled={skillStep <= 0}
                            onClick={() => stepField(fieldId, rawSkill, -1)}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            aria-label={`Aumentar ${skill.label}`}
                            disabled={skillStep >= DICE_STEPS.length - 1}
                            onClick={() => stepField(fieldId, rawSkill, 1)}
                          >
                            +
                          </button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="m-baixo">
        <div>
          <Titulo>Condições</Titulo>
          <div className="m-cond" role="group" aria-label="Condições">
            {(conditionsField?.options ?? []).map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={activeConditions.includes(option.value)}
                onClick={() => toggleCondition(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Titulo
            action={
              <button
                type="button"
                className="m-bt"
                onClick={() => setDialog({ kind: 'pericia_extra', item: null })}
              >
                Nova
              </button>
            }
          >
            Aptidões e extras
          </Titulo>
          {periciasExtras.length === 0 && <p className="m-mudo">Nenhuma ainda.</p>}
          <ul>
            {periciasExtras.map((item) => {
              const nome = strItem(item, 'nome') || 'Aptidão';
              const base = (strItem(item, 'base', 'mente') || 'mente') as MysteriumAttrId;
              const skillSides = sidesOf(strItem(item, 'dado', 'd4'), 4);
              const sides = attrSides[base] ?? 6;
              return (
                <li key={item.id} className={cn('m-li', skillSides > 4 && 'm-li-treinada')}>
                  <button
                    type="button"
                    onClick={() => setDialog({ kind: 'pericia_extra', item })}
                    className="m-nm m-editavel"
                  >
                    {nome}
                  </button>
                  <button
                    type="button"
                    aria-label={`Rolar ${nome}`}
                    onClick={() => rollStep(nome, [sides, skillSides])}
                    className="m-rol m-rol-curto"
                  >
                    <MysteriumDie sides={skillSides} accent={false} className="m-dp" />
                    <MysteriumDie sides={sides} accent finish={resolvedFinish} className="m-dp" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );

  const attacksSection = (
    <section>
      <Titulo
        action={
          <button
            type="button"
            className="m-bt"
            onClick={() => setDialog({ kind: 'ataque', item: null })}
          >
            Nova arma
          </button>
        }
      >
        Ataques
      </Titulo>
      {ataques.length === 0 && <p className="m-mudo">Nenhum ataque ainda.</p>}
      <ul className="m-itens">
        {ataques.map((item) => {
          const nome = strItem(item, 'nome') || 'Ataque';
          const teste = strItem(item, 'teste', '1d6+1d4').trim();
          const dano = strItem(item, 'dano', '1d6').trim();
          const critico = strItem(item, 'critico');
          const foto = strItem(item, 'foto');
          const desc = strItem(item, 'descricao');
          const validRoll = roller && teste !== '' && parseDice(teste, roller.dice).ok;
          const ataque = roller ? attackExpression(roller, teste) : teste;
          const validDmg = roller && dano !== '' && parseDice(dano, roller.dice).ok;
          return (
            <li key={item.id}>
              {foto && (
                <MysteriumThumb
                  src={foto}
                  alt={nome}
                  variant="item"
                  onZoom={(src, title) => setLightbox({ src, title })}
                />
              )}
              <div className="m-item-texto">
                <button
                  type="button"
                  aria-label={`Editar ${nome}`}
                  className="m-editavel"
                  onClick={() => setDialog({ kind: 'ataque', item })}
                >
                  {nome}
                </button>
                {(critico || desc) && (
                  <p className="m-mudo whitespace-pre-line">
                    {[critico && `Crítico ${critico}`, desc].filter(Boolean).join('\n')}
                  </p>
                )}
              </div>
              {validRoll && (
                <div className="m-rolagens">
                  <button
                    type="button"
                    title="Rolar o ataque"
                    className="m-bt m-bt-forte m-num"
                    onClick={() => {
                      roller.rollAll(nome, [{ name: 'ataque', expression: ataque }]);
                      roller.setMode('normal');
                    }}
                  >
                    {ataque}
                  </button>
                  {validDmg && (
                    <button
                      type="button"
                      title="Rolar o ataque e o dano"
                      className="m-bt m-num"
                      onClick={() => {
                        roller.rollAll(nome, [
                          { name: 'ataque', expression: ataque },
                          { name: 'dano', expression: dano },
                        ]);
                        roller.setMode('normal');
                      }}
                    >
                      e dano {dano}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );

  const abilitiesSection = (
    <section>
      <Titulo
        action={
          <button
            type="button"
            className="m-bt"
            onClick={() => setDialog({ kind: 'habilidade', item: null })}
          >
            Nova habilidade
          </button>
        }
      >
        Habilidades
      </Titulo>
      {habilidades.length === 0 && <p className="m-mudo">Nenhuma habilidade ainda.</p>}
      <ul className="m-itens">
        {habilidades.map((item) => {
          const nome = strItem(item, 'nome') || 'Habilidade';
          const custo = strItem(item, 'custo');
          const desc = strItem(item, 'descricao');
          const caixas = numItem(item, 'caixas', 0);
          const elemRaw = strItem(item, 'elemento', 'nenhum');
          const elem = isUmbralElement(elemRaw) ? elemRaw : null;
          const collapsed = collapsedHabs.has(item.id);
          return (
            <li
              key={item.id}
              className={cn(elem && 'm-com-elemento')}
              style={
                elem ? ({ '--m-ec': UMBRAL_ELEMENTS[elem].color } as CSSProperties) : undefined
              }
            >
              <div className="m-item-texto">
                <div className="m-item-topo">
                  <button
                    type="button"
                    aria-expanded={!collapsed}
                    onClick={() => toggleCollapseHab(item.id)}
                    className="m-editavel"
                  >
                    {elem && <UmbralSigil element={elem} size={15} />}
                    {nome}
                    <ChevronDownIcon aria-hidden className="m-seta" />
                  </button>
                  {custo && <span className="m-custo">{custo}</span>}
                  <button
                    type="button"
                    aria-label={`Editar ${nome}`}
                    onClick={() => setDialog({ kind: 'habilidade', item })}
                    className="m-lapis"
                  >
                    <PencilIcon />
                  </button>
                </div>
                {!collapsed && (
                  <>
                    {caixas > 0 && (
                      <div className="m-recurso">
                        <span>Usos</span>
                        {Array.from({ length: Math.min(10, caixas) }, (_, i) => (
                          <i key={i} className="m-hbx" />
                        ))}
                      </div>
                    )}
                    {desc && <p className="m-mudo whitespace-pre-line">{desc}</p>}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );

  const header = (
    <header className="m-top">
      {editingName ? (
        <Input
          aria-label="Editar nome do agente"
          value={nameDraft}
          maxLength={100}
          autoFocus
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={() => {
            setEditingName(false);
            if (nameDraft.trim() && nameDraft.trim() !== sheetName) {
              onRename?.(nameDraft.trim());
            } else {
              setNameDraft(sheetName);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
            if (event.key === 'Escape') {
              setNameDraft(sheetName);
              setEditingName(false);
            }
          }}
          className="m-name-input"
        />
      ) : !onRename ? (
        <h1 className="m-name">{sheetName || 'Sem nome'}</h1>
      ) : (
        <h1 className="m-name">
          <button
            type="button"
            onClick={() => {
              setNameDraft(sheetName);
              setEditingName(true);
            }}
            title="Editar o nome"
          >
            {sheetName || 'Sem nome'}
          </button>
        </h1>
      )}

      <div className="m-meta">
        <button
          type="button"
          onClick={cycleProfile}
          title="Trocar o perfil: Executor, Analista ou Vigilante"
          className="m-bt m-bt-forte"
        >
          {profile.name}
        </button>

        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="m-bt" title="Editar vocação">
              {vocacao || 'Vocação'}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64 space-y-2 p-3">
            <Label htmlFor="m-voc-edit">Vocação (profissão)</Label>
            <Input
              id="m-voc-edit"
              value={vocacao}
              placeholder="Ex.: Investigadora, Médico…"
              onChange={(event) => onChange('vocacao', event.target.value)}
            />
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="m-fato" aria-label={`Nível ${nivel}`}>
              Nível <b className="m-num">{nivel}</b>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-52 space-y-2 p-3">
            <Label>Nível do agente (1 a 10)</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Diminuir nível"
                disabled={nivel <= 1}
                onClick={() => onChange('nivel', Math.max(1, nivel - 1))}
              >
                <MinusIcon />
              </Button>
              <span className="flex-1 text-center text-lg font-bold">{nivel}</span>
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Aumentar nível"
                disabled={nivel >= 10}
                onClick={() => onChange('nivel', Math.min(10, nivel + 1))}
              >
                <PlusIcon />
              </Button>
            </div>
            <p className="text-muted-foreground text-sm">
              Teto das perícias: <strong>d{passoTeto}</strong>
            </p>
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="m-fato" aria-label={`AC ${ac}%`}>
              AC <b className="m-num">{ac}%</b>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-52 space-y-2 p-3">
            <Label htmlFor="m-ac-edit">Ascensão Cósmica (%)</Label>
            <Input
              id="m-ac-edit"
              type="number"
              min={0}
              max={100}
              value={ac}
              onChange={(event) =>
                onChange(
                  'ac',
                  Math.max(0, Math.min(100, Number.parseInt(event.target.value, 10) || 0)),
                )
              }
            />
          </PopoverContent>
        </Popover>
        {rest}
      </div>
    </header>
  );

  return (
    // A folha é sempre escura: dentro dela valem as cores do tema escuro.
    <div
      className={cn('dark mysterium-folio', `m-frame-${frameStyle}`)}
      data-band={bandStyle}
      data-theme={theme.id}
      style={themeVars(effectiveAccent, theme.font)}
    >
      <MysteriumScene />
      <SheetBar
        back={back}
        sides={notes ? SIDES : SIDES.slice(0, 2)}
        side={view}
        onSide={(next, towards) => {
          setDirection(towards);
          setView(next);
        }}
        modes={STEP_LABELS}
        mode={roller?.mode}
        onMode={(mode) => roller?.setMode(mode)}
      >
        {tools}
        <MysteriumCustomizer
          themeId={themeId}
          customColor={customColor}
          effectiveAccent={effectiveAccent}
          bandStyle={bandStyle}
          frameStyle={frameStyle}
          portraitStyle={portraitStyle}
          dieFinish={dieFinishSetting}
          onChange={onChange}
        />
        {menu}
      </SheetBar>
      {header}

      <div
        key={view}
        role="tabpanel"
        className={cn('fb-entra', view === 'frente' ? 'm-corpo' : 'm-verso')}
        style={{ '--fb-lado': direction } as CSSProperties}
      >
        {view === 'anotacoes' && <div className="m-notas">{notes}</div>}
        {view === 'verso' && (
          <MysteriumVerso values={values} onChange={onChange} newItemId={newItemId} />
        )}
        {view === 'frente' && (
          <>
            {skillsSection}
            <MysteriumPortraitStage
              sheetId={sheetId}
              sheetName={sheetName}
              editable={onRename !== undefined}
              portrait={portrait}
              portraitStyle={portraitStyle}
              zoom={retratoZoom}
              posX={retratoX}
              posY={retratoY}
              flipH={retratoFlipH}
              flipV={retratoFlipV}
              onChange={onChange}
            />
            <div className="m-dir">
              {boxes}
              {attacksSection}
              {abilitiesSection}
            </div>
          </>
        )}
      </div>

      {/* Barra rápida no celular */}
      <div
        ref={thumbBar}
        role="toolbar"
        aria-label="Ações rápidas"
        className="bg-background/95 fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden print:hidden"
      >
        {(['pv', 'pd'] as const).map((id) => {
          const field = compiled.fieldsById.get(id);
          if (field?.type !== 'resource') return null;
          const value = id === 'pv' ? pv : pd;
          const max = id === 'pv' ? pvMax : pdMax;
          return (
            <Popover key={id}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={`${id.toUpperCase()}: ajustar`}
                  className="hover:bg-muted flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-md px-1 text-[11px]"
                >
                  <span className="text-muted-foreground">{id.toUpperCase()}</span>
                  <span className="font-mono text-sm font-semibold">
                    {value.current}/{max}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" align="start" className="w-[min(22rem,calc(100vw-1rem))]">
                <ResourceVital
                  field={field}
                  value={value}
                  max={max}
                  onChange={(next) => onChange(id, next)}
                />
              </PopoverContent>
            </Popover>
          );
        })}
        {roller && (
          <button
            type="button"
            onClick={() =>
              roller.setMode(
                roller.mode === 'normal'
                  ? 'vantagem'
                  : roller.mode === 'vantagem'
                    ? 'desvantagem'
                    : 'normal',
              )
            }
            className="hover:bg-muted flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-md px-1 text-[11px]"
          >
            <DicesIcon className="size-4" />
            <span className="font-mono text-[10px]">
              {roller.mode === 'normal'
                ? 'Normal'
                : roller.mode === 'vantagem'
                  ? '+1 passo'
                  : '−1 passo'}
            </span>
          </button>
        )}
      </div>

      <MysteriumLightbox image={lightbox} onClose={() => setLightbox(null)} />

      {dialog && (
        <FrontEditDialog
          target={dialog}
          attrSides={attrSides}
          imagesChars={sheetImagesChars(values)}
          onClose={() => setDialog(null)}
          onSave={(fieldId, id, next) => {
            upsertList(fieldId, id, next);
            setDialog(null);
          }}
          onDelete={(fieldId, id) => {
            removeList(fieldId, id);
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}

function BoxResource({
  label,
  current,
  max,
  color,
  ink,
  budgetInfo,
  onCurrent,
  onMax,
}: {
  label: string;
  current: number;
  max: number;
  color: string;
  /** A cor do texto sobre `color`. */
  ink: string;
  budgetInfo: string;
  onCurrent: (next: number) => void;
  onMax: (next: number) => void;
}) {
  const safeMax = Math.max(0, Math.min(60, max));
  const safeCur = Math.max(0, Math.min(safeMax, current));
  // Só vale ao sair do campo: "15" passa por "1", que cortaria o valor atual para 1.
  const maxDraft = useDraft(
    String(safeMax),
    (text) => {
      if (/^\d+$/.test(text.trim())) onMax(Number.parseInt(text, 10));
    },
    null,
  );
  return (
    <div className="m-rec" style={{ '--m-res': color, '--m-res-tinta': ink } as CSSProperties}>
      <strong>{label}</strong>
      {/* Fechar por qualquer caminho (Esc, toque fora) vale como sair do campo. */}
      <Popover onOpenChange={(open) => !open && maxDraft.blur()}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Ajustar máximo de ${label}`}
            title="Ajustar o máximo"
            className="m-num"
          >
            {safeCur}
            <small> / {safeMax}</small>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-60 space-y-2 p-3">
          <Label htmlFor={`m-max-${label}`}>Máximo de {label}</Label>
          <Input
            id={`m-max-${label}`}
            type="number"
            min={0}
            max={60}
            value={maxDraft.draft}
            onChange={(event) => maxDraft.change(event.target.value)}
            onBlur={() => {
              maxDraft.blur();
              if (!/^\d+$/.test(maxDraft.draft.trim())) maxDraft.setDraft(String(safeMax));
            }}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          />
          <p className="text-muted-foreground text-sm">{budgetInfo}</p>
        </PopoverContent>
      </Popover>
      <div className="m-mais">
        <button
          type="button"
          aria-label={`Tirar 1 de ${label}`}
          disabled={safeCur <= 0}
          onClick={() => onCurrent(safeCur - 1)}
          className="m-bt m-bt-q"
        >
          −
        </button>
        <button
          type="button"
          aria-label={`Somar 1 em ${label}`}
          disabled={safeCur >= safeMax}
          onClick={() => onCurrent(safeCur + 1)}
          className="m-bt m-bt-q"
        >
          +
        </button>
      </div>
      <div
        className={cn('m-boxes', safeMax > 36 && 'm-boxes-muitas')}
        role="group"
        aria-label={`Caixas de ${label}`}
      >
        {Array.from({ length: safeMax }, (_, i) => {
          const filled = i < safeCur;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${label} ${i + 1}`}
              aria-pressed={filled}
              onClick={() => onCurrent(filled && i + 1 === safeCur ? i : i + 1)}
              className="m-box"
            />
          );
        })}
      </div>
    </div>
  );
}

/** Título de seção, no estilo de faixa escolhido, com a linha até a ação. */
function Titulo({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="m-h">
      <BandTag>{children}</BandTag>
      <i aria-hidden />
      {action}
    </div>
  );
}

function FrontEditDialog({
  target,
  attrSides,
  imagesChars,
  onClose,
  onSave,
  onDelete,
}: {
  target: FrontDialog;
  attrSides: Record<MysteriumAttrId, number>;
  /** Caracteres de todas as fotos da ficha. */
  imagesChars: number;
  onClose: () => void;
  onSave: (fieldId: string, id: string | null, next: Record<string, unknown>) => void;
  onDelete: (fieldId: string, id: string) => void;
}) {
  const existing = target.item;
  const [nome, setNome] = useState(existing ? strItem(existing, 'nome') : '');
  const [teste, setTeste] = useState(existing ? strItem(existing, 'teste', '1d6+1d4') : '1d6+1d4');
  const [dano, setDano] = useState(existing ? strItem(existing, 'dano', '1d6') : '1d6');
  const [critico, setCritico] = useState(existing ? strItem(existing, 'critico', '> 6') : '> 6');
  const [custo, setCusto] = useState(existing ? strItem(existing, 'custo', '2 PD') : '2 PD');
  const [caixas, setCaixas] = useState(existing ? String(numItem(existing, 'caixas', 0)) : '0');
  const [elemento, setElemento] = useState(
    existing ? strItem(existing, 'elemento', 'nenhum') : 'nenhum',
  );
  const [base, setBase] = useState(existing ? strItem(existing, 'base', 'mente') : 'mente');
  const [dado, setDado] = useState(existing ? strItem(existing, 'dado', 'd6') : 'd6');
  const [foto, setFoto] = useState(existing ? strItem(existing, 'foto') : '');
  const [descricao, setDescricao] = useState(existing ? strItem(existing, 'descricao') : '');

  const fieldId =
    target.kind === 'ataque'
      ? 'ataques'
      : target.kind === 'habilidade'
        ? 'habilidades'
        : 'pericias_extras';

  const title =
    target.kind === 'ataque'
      ? existing
        ? 'Editar ataque'
        : 'Novo ataque'
      : target.kind === 'habilidade'
        ? existing
          ? 'Editar habilidade'
          : 'Nova habilidade'
        : existing
          ? 'Editar aptidão / perícia extra'
          : 'Nova aptidão / perícia extra';

  const submit = () => {
    if (target.kind === 'ataque') {
      onSave(fieldId, existing?.id ?? null, {
        nome: nome.trim() || 'Ataque',
        teste: teste.trim() || '1d6+1d4',
        dano: dano.trim(),
        critico: critico.trim(),
        foto,
        descricao,
      });
    } else if (target.kind === 'habilidade') {
      onSave(fieldId, existing?.id ?? null, {
        nome: nome.trim() || 'Habilidade',
        custo: custo.trim(),
        caixas: Math.max(0, Math.min(10, Number.parseInt(caixas, 10) || 0)),
        elemento,
        descricao,
      });
    } else {
      onSave(fieldId, existing?.id ?? null, {
        nome: nome.trim() || 'Aptidão',
        base,
        dado,
        teste: extraRoll(base, dado, attrSides),
      });
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="m-front-nome">Nome</Label>
            <Input
              id="m-front-nome"
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              autoFocus
            />
          </div>
          {target.kind === 'ataque' && (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="m-atk-teste">Teste</Label>
                  <Input
                    id="m-atk-teste"
                    value={teste}
                    placeholder="d8+d6"
                    onChange={(event) => setTeste(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-atk-dano">Dano</Label>
                  <Input
                    id="m-atk-dano"
                    value={dano}
                    placeholder="1d6"
                    onChange={(event) => setDano(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-atk-crit">Crítico</Label>
                  <Input
                    id="m-atk-crit"
                    value={critico}
                    placeholder="> 6"
                    onChange={(event) => setCritico(event.target.value)}
                  />
                </div>
              </div>
              <MysteriumImagePicker
                value={foto}
                usedByOthers={imagesChars - (existing ? strItem(existing, 'foto').length : 0)}
                label="Imagem da arma (opcional)"
                onChange={setFoto}
              />
              <div className="space-y-1">
                <Label htmlFor="m-atk-desc">Tipo, alcance, cargas e notas</Label>
                <Textarea
                  id="m-atk-desc"
                  rows={3}
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                />
              </div>
            </>
          )}
          {target.kind === 'habilidade' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="m-hab-custo">Custo</Label>
                  <Input
                    id="m-hab-custo"
                    value={custo}
                    placeholder="2 PD · Passiva"
                    onChange={(event) => setCusto(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-hab-caixas">Usos / Caixas</Label>
                  <Input
                    id="m-hab-caixas"
                    type="number"
                    min={0}
                    max={10}
                    value={caixas}
                    onChange={(event) => setCaixas(event.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Elemento do Umbral</Label>
                <Select value={elemento} onValueChange={setElemento}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Nenhum (cor do tema)</SelectItem>
                    {Object.entries(UMBRAL_ELEMENTS).map(([id, meta]) => (
                      <SelectItem key={id} value={id}>
                        {meta.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-hab-desc">Descrição</Label>
                <Textarea
                  id="m-hab-desc"
                  rows={4}
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                />
              </div>
            </>
          )}
          {target.kind === 'pericia_extra' && (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Atributo base</Label>
                <Select value={base} onValueChange={setBase}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fisico">Físico</SelectItem>
                    <SelectItem value="mente">Mente</SelectItem>
                    <SelectItem value="emocao">Emoção</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Dado</Label>
                <Select value={dado} onValueChange={setDado}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DICE_STEPS.map((step) => (
                      <SelectItem key={step.value} value={step.value}>
                        {step.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {existing ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => onDelete(fieldId, existing.id)}
            >
              <Trash2Icon className="size-3.5" /> Excluir
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="button" onClick={submit}>
              Salvar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
