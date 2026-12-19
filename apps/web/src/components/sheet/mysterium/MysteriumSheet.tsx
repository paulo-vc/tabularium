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
  ChevronRightIcon,
  DicesIcon,
  MinusIcon,
  PencilIcon,
  PlusIcon,
  ShieldIcon,
  SwordIcon,
  SwordsIcon,
  TagIcon,
  Trash2Icon,
} from 'lucide-react';
import { useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { sheetImagesChars } from '@/lib/image-processing';
import { cn } from '@/lib/utils';
import { attackExpression, RollContext, RollModeBar } from '../roll-context';
import { ResourceVital } from '../SheetVitals';
import { useDraft } from '../use-draft';
import { MysteriumCustomizer } from './MysteriumCustomizer';
import { BandTag, MysteriumDie, UmbralSigil } from './MysteriumGlyphs';
import {
  MysteriumImagePicker,
  MysteriumLightbox,
  MysteriumPortraitStage,
  MysteriumThumb,
} from './MysteriumMedia';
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
}: {
  sheetId: string;
  sheetName: string;
  onRename: (next: string) => void;
  portrait: Portrait | undefined;
  compiled: CompiledTemplate;
  values: SheetValues;
  derived: DerivedValues;
  onChange: (fieldId: string, value: FieldValue) => void;
  newItemId: () => string;
  notes?: ReactNode | undefined;
}) {
  const roller = useContext(RollContext);
  const [view, setView] = useState<'frente' | 'verso' | 'anotacoes'>('frente');
  const [trainedOnly, setTrainedOnly] = useState(false);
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
  const resolvedBand = bandStyle === 'auto' ? theme.band : bandStyle;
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

  return (
    <div className="space-y-3 pb-16 md:pb-4">
      {/* Barra de navegação Frente / Verso / Anotações + Passo + Personalizar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Lados da ficha"
          className="bg-card inline-flex items-center gap-0.5 rounded border p-0.5"
        >
          {(
            [
              ['frente', 'Frente'],
              ['verso', 'Verso'],
              ...(notes ? [['anotacoes', 'Anotações'] as const] : []),
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={cn(
                'font-heading rounded px-3 py-1 text-xs font-semibold tracking-wider uppercase transition-colors',
                view === id
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <RollModeBar />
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
        </div>
      </div>

      {/* Folha personalizada Mysterium em Grafite */}
      {view === 'anotacoes' && notes ? (
        <div className="bg-card rounded border p-4">{notes}</div>
      ) : (
        <div
          // A folha é sempre escura: dentro dela valem as cores do tema escuro.
          className={cn('dark mysterium-folio', `m-frame-${frameStyle}`)}
          data-band={resolvedBand}
          data-theme={theme.id}
          style={themeVars(effectiveAccent, theme.font)}
        >
          <div aria-hidden className="m-fr" />
          <div aria-hidden className="m-tex" />
          <div className="m-pad">
            {/* Cabeçalho editorial da ficha */}
            <header className="m-top">
              <div className="min-w-0 flex-1">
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
                        onRename(nameDraft.trim());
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
                    className="m-name-input h-12 max-w-lg text-3xl font-extrabold uppercase"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(sheetName);
                      setEditingName(true);
                    }}
                    title="Clique para editar o nome"
                    className="m-name text-left hover:opacity-90"
                  >
                    {sheetName || 'Sem nome'}
                  </button>
                )}
              </div>

              <div className="m-meta">
                <button
                  type="button"
                  onClick={cycleProfile}
                  title="Clique para alternar o Perfil (Executor · Analista · Vigilante)"
                  className="m-tagb"
                >
                  <span>{profile.name}</span>
                </button>

                <Popover>
                  <PopoverTrigger asChild>
                    <button type="button" className="m-voc" title="Editar vocação">
                      {vocacao || 'Vocação…'}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 space-y-2 p-3">
                    <Label htmlFor="m-voc-edit" className="text-xs uppercase">
                      Vocação (profissão)
                    </Label>
                    <Input
                      id="m-voc-edit"
                      value={vocacao}
                      placeholder="Ex.: Investigadora, Médico…"
                      onChange={(event) => onChange('vocacao', event.target.value)}
                    />
                  </PopoverContent>
                </Popover>

                <div className="inline-flex items-center gap-1.5">
                  <span className="m-metadot">Nível</span>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button type="button" className="m-lvl" aria-label={`Nível ${nivel}`}>
                        <span>{nivel}</span>
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-52 space-y-2 p-3">
                      <Label className="text-xs uppercase">Nível do agente (1–10)</Label>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="size-8"
                          disabled={nivel <= 1}
                          onClick={() => onChange('nivel', Math.max(1, nivel - 1))}
                        >
                          <MinusIcon className="size-3.5" />
                        </Button>
                        <span className="flex-1 text-center font-mono text-lg font-bold">
                          {nivel}
                        </span>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="size-8"
                          disabled={nivel >= 10}
                          onClick={() => onChange('nivel', Math.min(10, nivel + 1))}
                        >
                          <PlusIcon className="size-3.5" />
                        </Button>
                      </div>
                      <p className="text-muted-foreground text-[11px]">
                        Teto das perícias: <strong>d{passoTeto}</strong>
                      </p>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <span className="m-metadot">AC</span>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button type="button" className="m-ac" aria-label={`AC ${ac}%`}>
                        <span>{ac}%</span>
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-52 space-y-2 p-3">
                      <Label htmlFor="m-ac-edit" className="text-xs uppercase">
                        Ascensão Cósmica (%)
                      </Label>
                      <Input
                        id="m-ac-edit"
                        type="number"
                        min={0}
                        max={100}
                        value={ac}
                        onChange={(event) =>
                          onChange(
                            'ac',
                            Math.max(
                              0,
                              Math.min(100, Number.parseInt(event.target.value, 10) || 0),
                            ),
                          )
                        }
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </header>

            {view === 'verso' ? (
              <MysteriumVerso values={values} onChange={onChange} newItemId={newItemId} />
            ) : (
              /* FRENTE — 3 colunas estilo Estúdio OP2 em Grafite */
              <div className="m-body">
                {/* COLUNA ESQUERDA: Atributos + Perícias */}
                <div className="m-col-l space-y-3.5">
                  <div>
                    <BandTag>Atributos</BandTag>
                    <div className="m-attrtiles">
                      {MYSTERIUM_ATTRS.map((attr) => {
                        const rawVal =
                          typeof values[attr.id] === 'string' ? (values[attr.id] as string) : 'd6';
                        const sides = attrSides[attr.id];
                        const idx = stepIndexOf(rawVal);
                        return (
                          <div key={attr.id} className="m-att5">
                            <div className="m-a5h">
                              <span>{attr.label}</span>
                            </div>
                            <div className="flex flex-col items-center gap-1.5 px-1 pt-2 pb-1">
                              <button
                                type="button"
                                aria-label={`Rolar ${attr.label}`}
                                title={`Rolar ${attr.label} (d${sides})`}
                                onClick={() => rollStep(attr.label, [sides])}
                                className="group inline-flex items-center justify-center rounded transition-transform hover:scale-105 active:scale-95"
                              >
                                <MysteriumDie
                                  sides={sides}
                                  accent
                                  finish={resolvedFinish}
                                  size={40}
                                />
                              </button>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Diminuir ${attr.label}`}
                                  disabled={idx <= 0}
                                  onClick={() => stepField(attr.id, rawVal, -1)}
                                  className="m-stepbtn"
                                >
                                  −
                                </button>
                                <span className="text-muted-foreground min-w-6 text-center font-mono text-[11px] font-semibold">
                                  d{sides}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Aumentar ${attr.label}`}
                                  disabled={idx >= DICE_STEPS.length - 1}
                                  onClick={() => stepField(attr.id, rawVal, 1)}
                                  className="m-stepbtn"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                      <BandTag className="mb-0">Perícias</BandTag>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span
                          className={cn(
                            'rounded border px-1.5 py-0.5 font-mono text-[10px]',
                            passosUsados > passosLimite
                              ? 'border-destructive text-destructive'
                              : 'border-border text-muted-foreground',
                          )}
                          title={`Teto do nível ${nivel}: d${passoTeto}`}
                        >
                          {passosUsados}/{passosLimite} · máx d{passoTeto}
                        </span>
                        <button
                          type="button"
                          aria-pressed={trainedOnly}
                          onClick={() => setTrainedOnly((v) => !v)}
                          className={cn(
                            'rounded border px-1.5 py-0.5 text-[10px] transition-colors',
                            trainedOnly
                              ? 'border-foreground bg-secondary text-foreground font-semibold'
                              : 'border-border text-muted-foreground hover:text-foreground',
                          )}
                        >
                          Treinadas
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {MYSTERIUM_ATTRS.map((attr) => {
                        const aSides = attrSides[attr.id];
                        const skills = MYSTERIUM_SKILLS[attr.id].filter((skill) => {
                          if (!trainedOnly) return true;
                          return sidesOf(values[`${skill.id}_dado`], 4) > 4;
                        });
                        if (skills.length === 0) return null;
                        return (
                          <div key={attr.id} className="m-skgroup">
                            <div className="m-skgh">
                              <span>{attr.label}</span>
                              <MysteriumDie
                                sides={aSides}
                                accent
                                finish={resolvedFinish}
                                size={18}
                              />
                            </div>
                            <div className="m-skrows">
                              {skills.map((skill) => {
                                const fieldId = `${skill.id}_dado`;
                                const rawVal =
                                  typeof values[fieldId] === 'string'
                                    ? (values[fieldId] as string)
                                    : 'd4';
                                const sSides = sidesOf(rawVal, 4);
                                const trained = sSides > 4;
                                const idx = stepIndexOf(rawVal);
                                // O calculado da perícia já traz os bônus ativos da ficha.
                                const bonus = Math.trunc(derivedNum(derived, skill.id));
                                return (
                                  <div key={skill.id} className="m-sk group">
                                    <span
                                      className={cn(
                                        'm-skn',
                                        trained && 'text-foreground font-bold',
                                      )}
                                      title={skill.label}
                                    >
                                      {skill.label}
                                    </span>
                                    <div className="flex shrink-0 items-center gap-0.5">
                                      <button
                                        type="button"
                                        aria-label={`Diminuir ${skill.label}`}
                                        disabled={idx <= 0}
                                        onClick={() => stepField(fieldId, rawVal, -1)}
                                        className="m-skadj"
                                      >
                                        −
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={`Rolar ${skill.label}`}
                                        title={`Rolar ${skill.label}: d${aSides} + d${sSides}${withModifier(bonus)}`}
                                        onClick={() =>
                                          rollStep(skill.label, [aSides, sSides], bonus)
                                        }
                                        className="m-skcombo"
                                      >
                                        <MysteriumDie
                                          sides={sSides}
                                          accent={trained}
                                          finish={resolvedFinish}
                                          size={20}
                                        />
                                        <i>+</i>
                                        <MysteriumDie
                                          sides={aSides}
                                          accent
                                          finish={resolvedFinish}
                                          size={20}
                                        />
                                        {bonus !== 0 && <b>{withModifier(bonus)}</b>}
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={`Aumentar ${skill.label}`}
                                        disabled={idx >= DICE_STEPS.length - 1}
                                        onClick={() => stepField(fieldId, rawVal, 1)}
                                        className="m-skadj"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Aptidões e perícias extras */}
                    <div className="mt-2.5 border-t border-white/10 pt-2">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                          Aptidões &amp; extras
                        </span>
                        <button
                          type="button"
                          onClick={() => setDialog({ kind: 'pericia_extra', item: null })}
                          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 text-[10px] font-medium"
                        >
                          <PlusIcon className="size-3" /> Adicionar
                        </button>
                      </div>
                      {periciasExtras.length > 0 && (
                        <div className="m-skrows">
                          {periciasExtras.map((item) => {
                            const nome = strItem(item, 'nome') || 'Aptidão';
                            const base = (strItem(item, 'base', 'mente') ||
                              'mente') as MysteriumAttrId;
                            const sSides = sidesOf(strItem(item, 'dado', 'd4'), 4);
                            const aSides = attrSides[base] ?? 6;
                            return (
                              <div key={item.id} className="m-sk">
                                <button
                                  type="button"
                                  onClick={() => setDialog({ kind: 'pericia_extra', item })}
                                  className="m-skn text-left hover:underline"
                                >
                                  {nome}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Rolar ${nome}`}
                                  onClick={() => rollStep(nome, [aSides, sSides])}
                                  className="m-skcombo"
                                >
                                  <MysteriumDie
                                    sides={sSides}
                                    accent={sSides > 4}
                                    finish={resolvedFinish}
                                    size={20}
                                  />
                                  <i>+</i>
                                  <MysteriumDie
                                    sides={aSides}
                                    accent
                                    finish={resolvedFinish}
                                    size={20}
                                  />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* COLUNA CENTRAL: Retrato imponente + Condições */}
                <div className="m-col-c flex flex-col gap-2.5">
                  <MysteriumPortraitStage
                    sheetId={sheetId}
                    sheetName={sheetName}
                    portrait={portrait}
                    portraitStyle={portraitStyle}
                    zoom={retratoZoom}
                    posX={retratoX}
                    posY={retratoY}
                    flipH={retratoFlipH}
                    flipV={retratoFlipV}
                    onChange={onChange}
                  />

                  {/* Condições ativas na base do retrato */}
                  <div className="bg-background/50 flex flex-wrap items-center gap-1.5 rounded border border-white/10 px-2.5 py-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium"
                        >
                          <TagIcon className="size-3.5" /> Condições
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-64 space-y-2 p-3">
                        <p className="text-xs font-semibold tracking-wide uppercase">Condições</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(conditionsField?.options ?? []).map((opt) => (
                            <label
                              key={opt.value}
                              className="flex cursor-pointer items-center gap-1.5 text-xs"
                            >
                              <Checkbox
                                checked={activeConditions.includes(opt.value)}
                                onCheckedChange={() => toggleCondition(opt.value)}
                              />
                              <span>{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                    {activeConditions.length === 0 ? (
                      <span className="text-muted-foreground/60 text-[11px]">Nenhuma ativa</span>
                    ) : (
                      activeConditions.map((cid) => {
                        const lbl =
                          conditionsField?.options.find((o) => o.value === cid)?.label ?? cid;
                        return (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => toggleCondition(cid)}
                            title="Clique para remover"
                            className="bg-destructive/20 text-destructive border-destructive/40 rounded border px-1.5 py-0.5 text-[11px] font-medium"
                          >
                            {lbl} ×
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* COLUNA DIREITA: PV, PD, Armadura, Recurso, Ataques e Habilidades */}
                <div className="m-col-r space-y-3.5">
                  {/* Vitais em caixas clicáveis estilo OP2 */}
                  <div className="space-y-2.5">
                    <BoxResource
                      label="PV"
                      current={pv.current}
                      max={pvMax}
                      color="var(--m-acc)"
                      budgetInfo={`Orçamento PV + PD: ${budgetPvPd} (falta ${saldoPvPd})`}
                      onCurrent={(next) => setResourceCur('pv', next, pvMax)}
                      onMax={(next) => setResourceMax('pv', next)}
                    />
                    <BoxResource
                      label="PD"
                      current={pd.current}
                      max={pdMax}
                      color="#2f7fd6"
                      budgetInfo={`Orçamento PV + PD: ${budgetPvPd} (falta ${saldoPvPd})`}
                      onCurrent={(next) => setResourceCur('pd', next, pdMax)}
                      onMax={(next) => setResourceMax('pd', next)}
                    />

                    {/* Armadura RD + Recurso do Perfil numa linha compacta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-white/15 pt-2">
                      <div className="flex items-center gap-1.5">
                        <span className="m-rt m-rt-arm">
                          <ShieldIcon className="size-3" />
                          <span>RD</span>
                        </span>
                        <button
                          type="button"
                          aria-label="Diminuir Armadura RD"
                          onClick={() => onChange('armadura', Math.max(0, armadura - 1))}
                          className="m-hpbtn"
                        >
                          −
                        </button>
                        <span className="min-w-5 text-center font-mono text-sm font-bold">
                          {armadura}
                        </span>
                        <button
                          type="button"
                          aria-label="Aumentar Armadura RD"
                          onClick={() => onChange('armadura', Math.min(30, armadura + 1))}
                          className="m-hpbtn"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5" title={profile.summary}>
                        <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                          {profile.resource}
                        </span>
                        <div className="m-hbxtrack">
                          {Array.from({ length: profile.maxBoxes }, (_, i) => {
                            const filled = i < recursoPerfil;
                            return (
                              <button
                                key={i}
                                type="button"
                                aria-label={`${profile.resource} ${i + 1}`}
                                aria-pressed={filled}
                                onClick={() =>
                                  onChange(
                                    'recurso_perfil',
                                    filled && i + 1 === recursoPerfil ? i : i + 1,
                                  )
                                }
                                className={cn('m-hbx', filled && 'on')}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Ataques e armas */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <BandTag className="mb-0">Ataques</BandTag>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px]"
                        onClick={() => setDialog({ kind: 'ataque', item: null })}
                      >
                        <PlusIcon className="size-3" /> Arma
                      </Button>
                    </div>
                    {ataques.length === 0 ? (
                      <p className="text-muted-foreground text-[11px] italic">
                        Nenhum ataque cadastrado.
                      </p>
                    ) : (
                      <div className="m-p5">
                        {ataques.map((item) => {
                          const nome = strItem(item, 'nome') || 'Ataque';
                          const teste = strItem(item, 'teste', '1d6+1d4').trim();
                          const dano = strItem(item, 'dano', '1d6').trim();
                          const critico = strItem(item, 'critico');
                          const foto = strItem(item, 'foto');
                          const desc = strItem(item, 'descricao');
                          const validRoll =
                            roller && teste !== '' && parseDice(teste, roller.dice).ok;
                          const ataque = roller ? attackExpression(roller, teste) : teste;
                          const validDmg = roller && dano !== '' && parseDice(dano, roller.dice).ok;
                          return (
                            <article key={item.id} className="m-p5c">
                              <div className="m-p5h">
                                <span className="m-p5t truncate">{nome}</span>
                                <span className="flex shrink-0 items-center gap-1">
                                  {critico && <span className="m-p5cst">Crít {critico}</span>}
                                  <button
                                    type="button"
                                    aria-label={`Editar ${nome}`}
                                    onClick={() => setDialog({ kind: 'ataque', item })}
                                    className="rounded p-0.5 opacity-80 hover:opacity-100"
                                  >
                                    <PencilIcon className="size-3" />
                                  </button>
                                </span>
                              </div>
                              <div className="m-p5b flex items-start gap-2.5">
                                <MysteriumThumb
                                  src={foto}
                                  alt={nome}
                                  variant="item"
                                  onZoom={(src, title) => setLightbox({ src, title })}
                                />
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {validRoll && (
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-7 gap-1 px-2 font-mono text-[11px]"
                                        onClick={() => {
                                          roller.rollAll(nome, [
                                            { name: 'ataque', expression: ataque },
                                          ]);
                                          roller.setMode('normal');
                                        }}
                                      >
                                        <SwordIcon className="size-3" /> {ataque}
                                      </Button>
                                    )}
                                    {validRoll && validDmg && (
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-7 gap-1 px-2 font-mono text-[11px]"
                                        onClick={() => {
                                          roller.rollAll(nome, [
                                            { name: 'ataque', expression: ataque },
                                            { name: 'dano', expression: dano },
                                          ]);
                                          roller.setMode('normal');
                                        }}
                                      >
                                        <SwordsIcon className="size-3" /> +{dano}
                                      </Button>
                                    )}
                                  </div>
                                  {desc && (
                                    <p className="text-muted-foreground text-[11px] whitespace-pre-line">
                                      {desc}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Habilidades em cards estilo Persona/OP2 */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <BandTag className="mb-0">Habilidades</BandTag>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px]"
                        onClick={() => setDialog({ kind: 'habilidade', item: null })}
                      >
                        <PlusIcon className="size-3" /> Habilidade
                      </Button>
                    </div>
                    {habilidades.length === 0 ? (
                      <p className="text-muted-foreground text-[11px] italic">
                        Adicione habilidades do perfil ({profile.name}) e da vocação.
                      </p>
                    ) : (
                      <div className="m-p5">
                        {habilidades.map((item) => {
                          const nome = strItem(item, 'nome') || 'Habilidade';
                          const custo = strItem(item, 'custo');
                          const desc = strItem(item, 'descricao');
                          const caixas = numItem(item, 'caixas', 0);
                          const elemRaw = strItem(item, 'elemento', 'nenhum');
                          const elem = isUmbralElement(elemRaw) ? elemRaw : null;
                          const elemMeta = elem ? UMBRAL_ELEMENTS[elem] : null;
                          const collapsed = collapsedHabs.has(item.id);
                          return (
                            <article
                              key={item.id}
                              className={cn('m-p5c', elemMeta && 'm-p5c-elem')}
                              style={
                                elemMeta
                                  ? ({ '--m-ec': elemMeta.color } as CSSProperties)
                                  : undefined
                              }
                            >
                              <div className="m-p5h">
                                <button
                                  type="button"
                                  onClick={() => toggleCollapseHab(item.id)}
                                  className="m-p5t inline-flex min-w-0 items-center gap-1 text-left"
                                >
                                  {collapsed ? (
                                    <ChevronRightIcon className="size-3 shrink-0 opacity-75" />
                                  ) : (
                                    <ChevronDownIcon className="size-3 shrink-0 opacity-75" />
                                  )}
                                  {elem && <UmbralSigil element={elem} size={12} />}
                                  <span className="truncate">{nome}</span>
                                </button>
                                <span className="flex shrink-0 items-center gap-1">
                                  {custo && <span className="m-p5cst">{custo}</span>}
                                  <button
                                    type="button"
                                    aria-label={`Editar ${nome}`}
                                    onClick={() => setDialog({ kind: 'habilidade', item })}
                                    className="rounded p-0.5 opacity-80 hover:opacity-100"
                                  >
                                    <PencilIcon className="size-3" />
                                  </button>
                                </span>
                              </div>
                              {!collapsed && (
                                <div className="m-p5b space-y-1.5">
                                  {caixas > 0 && (
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-muted-foreground text-[10px] uppercase">
                                        Usos:
                                      </span>
                                      <div className="m-hbxtrack">
                                        {Array.from({ length: Math.min(10, caixas) }, (_, i) => (
                                          <span key={i} className="m-hbx on" />
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {desc ? (
                                    <p className="whitespace-pre-line">{desc}</p>
                                  ) : (
                                    <span className="opacity-45">— sem descrição —</span>
                                  )}
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <footer className="m-foot">
              Ordem Paranormal 2 · Mysterium · {profile.name} · {theme.name}
            </footer>
          </div>
        </div>
      )}

      {/* Barra rápida no celular */}
      <div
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
        <button
          type="button"
          onClick={() => setView(view === 'frente' ? 'verso' : 'frente')}
          className="hover:bg-muted flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-md px-1 text-[11px]"
        >
          <span className="text-muted-foreground">Lado</span>
          <span className="text-xs font-semibold capitalize">
            {view === 'frente' ? 'Verso' : 'Frente'}
          </span>
        </button>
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
  budgetInfo,
  onCurrent,
  onMax,
}: {
  label: string;
  current: number;
  max: number;
  color: string;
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
    <div className="space-y-1.5" style={{ '--m-res': color } as CSSProperties}>
      <div className="flex items-center gap-2">
        <span className="m-rt">
          <span>{label}</span>
        </span>
        {/* Fechar por qualquer caminho (Esc, toque fora) vale como sair do campo. */}
        <Popover onOpenChange={(open) => !open && maxDraft.blur()}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Ajustar máximo de ${label}`}
              title="Clique para ajustar o máximo"
              className="font-mono text-base font-bold tabular-nums hover:underline"
            >
              {safeCur}
              <span className="text-muted-foreground text-xs font-normal">/{safeMax}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-60 space-y-2 p-3">
            <Label htmlFor={`m-max-${label}`} className="text-xs uppercase">
              Máximo de {label}
            </Label>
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
            <p className="text-muted-foreground text-[11px]">{budgetInfo}</p>
          </PopoverContent>
        </Popover>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-label={`Tirar 1 de ${label}`}
            onClick={() => onCurrent(safeCur - 1)}
            className="m-hpbtn"
          >
            −
          </button>
          <button
            type="button"
            aria-label={`Somar 1 em ${label}`}
            onClick={() => onCurrent(safeCur + 1)}
            className="m-hpbtn"
          >
            +
          </button>
        </div>
      </div>
      <div className="m-boxes" role="group" aria-label={`Caixas de ${label}`}>
        {Array.from({ length: safeMax }, (_, i) => {
          const filled = i < safeCur;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${label} ${i + 1}`}
              aria-pressed={filled}
              onClick={() => onCurrent(filled && i + 1 === safeCur ? i : i + 1)}
              className={cn('m-box', filled && 'on')}
            />
          );
        })}
      </div>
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
