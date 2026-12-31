import {
  type CompiledTemplate,
  defaultValue,
  type DerivedValues,
  type FieldOf,
  type ListItem,
  type ListItemFieldDef,
  type PrimitiveValue,
  type SheetValues,
} from '@tabula/domain';
import { useContext, useState, type ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { BonusContext } from '../Bonuses';
import { PrimitiveInput } from '../fields';
import { formatNumber } from '../format';
import { PANIC, PLACES, SESSION_QUESTIONS, TALENTS } from './catalog';
import {
  BACKDROPS,
  COLORS,
  CUTS,
  GAUGES,
  LETTERS,
  LOOK_FIELDS,
  lookOf,
  MONITORS,
  PRESETS,
  tintOf,
  TONES,
  type Look,
} from './look';
import { Stepper } from './parts';
import {
  ATTRIBUTES,
  attributeName,
  attributeOf,
  computedOf,
  currentOf,
  DIFFICULTIES,
  hasTalent,
  isSynthetic,
  itemNumber,
  itemText,
  listOf,
  modifiersOf,
  numberOf,
  panicBonus,
  panicOf,
  SKILLS,
  skillName,
  stressOf,
  textOf,
  type AttributeId,
  type SkillId,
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
        className={cn('dark vc-cores vc-janela', wide && 'vc-janela-larga')}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className={aside ? 'vc-mudo' : 'sr-only'}>
            {aside ?? title}
          </DialogDescription>
        </DialogHeader>
        <div className="vc-janela-corpo">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

/** Opção larga, com nome e explicação. */
export function Option({
  title,
  text,
  selected,
  disabled = false,
  onClick,
}: {
  title: string;
  text?: string | undefined;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="vc-opcao"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      <b>{title}</b>
      {text && <span>{text}</span>}
    </button>
  );
}

// ---------- Teste ----------

/** O que pedir para rolar: uma perícia, só um atributo, ou um ataque. */
export interface TestRequest {
  label: string;
  target: SkillId | AttributeId;
  weapon?: ListItem | undefined;
  damage?: number | undefined;
  /** Dados da situação (ex.: o motor da nave ao manobrar). */
  extra?: { name: string; value: number } | undefined;
}
export interface ReadyTest {
  label: string;
  skill: SkillId | null;
  dice: number;
  burst: boolean;
  weaponId?: string | undefined;
  damage?: number | undefined;
}

const isAttribute = (target: string): target is AttributeId =>
  ATTRIBUTES.some(([id]) => id === target);

export function TestDialog({
  theme,
  request,
  values,
  derived,
  onRoll,
  onReload,
  onClose,
}: {
  theme: Look;
  request: TestRequest;
  values: SheetValues;
  derived: DerivedValues;
  onRoll: (test: ReadyTest) => void;
  onReload: (weapon: ListItem) => void;
  onClose: () => void;
}) {
  const [target, setTarget] = useState(request.target);
  const effects = useContext(BonusContext);
  const [difficulty, setDifficulty] = useState(0);
  const [adjust, setAdjust] = useState(0);
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const [burst, setBurst] = useState(false);
  // A arma como está agora: recarregar aqui dentro libera o ataque.
  const weapon = request.weapon
    ? listOf(values, 'armas').find((item) => item.id === request.weapon?.id)
    : undefined;
  const skill = isAttribute(target) ? null : target;
  const attribute = skill ? attributeOf(skill) : (target as AttributeId);
  const modifiers = skill ? modifiersOf(values, skill) : [];
  const optional = modifiers.filter((modifier) => modifier.optional);
  const parts = [
    { name: attributeName(attribute), value: computedOf(derived, `${attribute}_total`) },
    ...(skill ? [{ name: skillName(skill), value: numberOf(values, skill) }] : []),
    ...(skill ? (effects.get(skill)?.sources ?? []) : []),
    ...(weapon ? [{ name: itemText(weapon, 'nome'), value: itemNumber(weapon, 'bonus') }] : []),
    ...(request.extra ? [request.extra] : []),
    ...(burst ? [{ name: 'Rajada', value: 2 }] : []),
    ...modifiers.filter(({ name, optional: asks }) => !asks || chosen.includes(name)),
    { name: DIFFICULTIES.find(([value]) => value === difficulty)?.[1] ?? '', value: difficulty },
    { name: 'Ajuste', value: adjust },
  ].filter(({ value }, index) => value !== 0 || index < 2);
  const dice = Math.max(
    1,
    parts.reduce((sum, part) => sum + part.value, 0),
  );
  const stress = isSynthetic(values) ? 0 : Math.min(10, stressOf(values) + (burst ? 1 : 0));
  const empty = weapon?.values.vazia === true;
  const reloads = weapon ? itemNumber(weapon, 'recargas') : 0;
  const label =
    target === request.target ? request.label : skill ? skillName(skill) : attributeName(attribute);

  return (
    <Shell theme={theme} title={label} onClose={onClose}>
      <div className="vc-dupla">
        {!request.weapon && (
          <label className="vc-linha">
            <span className="vc-rotulo">Teste de</span>
            <select
              value={target}
              onChange={(event) => setTarget(event.target.value as SkillId | AttributeId)}
            >
              {ATTRIBUTES.map(([id, name]) => (
                <optgroup key={id} label={name}>
                  <option value={id}>
                    Só {name}, {computedOf(derived, `${id}_total`)}
                  </option>
                  {SKILLS.filter(([, , owner]) => owner === id).map(([option, optionName]) => (
                    <option key={option} value={option}>
                      {optionName},{' '}
                      {computedOf(derived, `${id}_total`) +
                        numberOf(values, option) +
                        (effects.get(option)?.total ?? 0)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
        <label className="vc-linha">
          <span className="vc-rotulo">Dificuldade</span>
          <select
            value={difficulty}
            onChange={(event) => setDifficulty(Number(event.target.value))}
          >
            {DIFFICULTIES.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
                {value !== 0 && ` ${formatNumber(value, true)}`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="vc-botoes vc-base">
        <Stepper
          label="Dados a mais ou a menos"
          value={adjust}
          min={-9}
          max={9}
          signed
          onChange={setAdjust}
        />
        {weapon?.values.automatica === true && (
          <button
            type="button"
            className="vc-bt"
            aria-pressed={burst}
            onClick={() => setBurst(!burst)}
          >
            Rajada: +2, Estresse +1
          </button>
        )}
      </div>
      {optional.length > 0 && (
        <div>
          <p className="vc-rotulo">Vale neste teste?</p>
          <div className="vc-botoes">
            {optional.map(({ name, value }) => (
              <button
                key={name}
                type="button"
                className="vc-bt"
                aria-pressed={chosen.includes(name)}
                onClick={() =>
                  setChosen(
                    chosen.includes(name)
                      ? chosen.filter((old) => old !== name)
                      : [...chosen, name],
                  )
                }
              >
                {name} +{value}
              </button>
            ))}
          </div>
        </div>
      )}
      {weapon && empty && (
        <div className="vc-alerta vc-botoes">
          <span>A arma está vazia.</span>
          {reloads > 0 ? (
            <button type="button" className="vc-bt" onClick={() => onReload(weapon)}>
              Recarregar, {reloads === 1 ? 'resta' : 'restam'} {reloads}
            </button>
          ) : (
            'E não há recarga.'
          )}
        </div>
      )}
      <p className="vc-conta">
        {parts.map(({ name, value }, index) => (
          <span key={name}>
            {index > 0 && (value < 0 ? ' − ' : ' + ')}
            {name} {Math.abs(value)}
          </span>
        ))}
        .{stress > 0 && ` Mais ${stress} de Estresse.`}
      </p>
      <button
        type="button"
        className="vc-bt vc-forte vc-largo"
        disabled={empty}
        onClick={() =>
          onRoll({ label, skill, dice, burst, weaponId: weapon?.id, damage: request.damage })
        }
      >
        Rolar {dice + stress} {dice + stress === 1 ? 'dado' : 'dados'}
      </button>
    </Shell>
  );
}

// ---------- Dano, pânico e radiação ----------

export function DamageDialog({
  theme,
  armor,
  onApply,
  onClose,
}: {
  theme: Look;
  armor: number;
  onApply: (damage: number, factor: number) => void;
  onClose: () => void;
}) {
  const [damage, setDamage] = useState(1);
  const [factor, setFactor] = useState(1);
  return (
    <Shell theme={theme} title="Levar dano" onClose={onClose}>
      <Stepper
        label="Dano da arma e das façanhas"
        value={damage}
        min={1}
        max={30}
        onChange={setDamage}
      />
      {armor > 0 ? (
        <div>
          <p className="vc-rotulo">Armadura {armor}</p>
          <div className="vc-botoes">
            {(
              [
                [1, 'Normal'],
                [0.5, 'Fura blindagem'],
                [2, 'Arma fraca'],
                [0, 'Ignora armadura'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="vc-bt"
                aria-pressed={factor === value}
                onClick={() => setFactor(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="vc-mudo">Sem armadura vestida.</p>
      )}
      <button
        type="button"
        className="vc-bt vc-forte vc-largo"
        onClick={() => onApply(damage, factor)}
      >
        Aplicar
      </button>
    </Shell>
  );
}

export function PanicDialog({
  theme,
  values,
  onRoll,
  onClose,
}: {
  theme: Look;
  values: SheetValues;
  onRoll: () => void;
  onClose: () => void;
}) {
  const bonus = panicBonus(values);
  const [low, high] = [panicOf(1 + bonus), panicOf(6 + bonus)];
  return (
    <Shell
      theme={theme}
      title="Pânico"
      wide
      aside={`Com Estresse ${stressOf(values)}, você cai entre ${low.name.toLowerCase()} e ${high.name.toLowerCase()}.`}
      onClose={onClose}
    >
      <table className="vc-tabela">
        <tbody>
          {PANIC.map((result, index) => (
            <tr key={result.from} data-pode={result.from >= low.from && result.from <= high.from}>
              <th scope="row">
                {index === 0 ? '1 a 6' : `${result.from}${index === PANIC.length - 1 ? '+' : ''}`}
              </th>
              <td>
                <b>{result.name}.</b> {result.text} {result.others}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="vc-bt vc-forte vc-largo" onClick={onRoll}>
        Fazer teste de pânico
      </button>
    </Shell>
  );
}

// ---------- Tempo ----------

export function TimeDialog({
  theme,
  values,
  onRest,
  onKeepsake,
  onSleep,
  onDay,
  onAct,
  onDecontaminate,
  onClose,
}: {
  theme: Look;
  values: SheetValues;
  onRest: (turns: number) => void;
  onKeepsake: () => void;
  onSleep: () => void;
  onDay: () => void;
  onAct: () => void;
  onDecontaminate: () => void;
  onClose: () => void;
}) {
  const [turns, setTurns] = useState(1);
  const blocked =
    values.faminto === true || values.desidratado === true || values.congelando === true;
  const radiation = currentOf(values, 'radiacao');
  return (
    <Shell theme={theme} title="Passar o tempo" onClose={onClose}>
      {(blocked || values.exausto === true) && (
        <p className="vc-alerta">
          {blocked ? 'Com fome, sede ou frio, nada volta.' : 'Exausto, o Estresse não baixa.'}
        </p>
      )}
      <div className="vc-botoes vc-base">
        <Stepper
          label="Turnos em lugar seguro"
          hint="De 5 a 10 minutos cada"
          value={turns}
          min={1}
          max={12}
          onChange={setTurns}
        />
        <button type="button" className="vc-bt vc-forte" onClick={() => onRest(turns)}>
          Descansar
        </button>
      </div>
      <Option
        title={textOf(values, 'especial') || 'Item especial'}
        text="Um momento com ele tira 1 de Estresse. Uma vez por ato."
        disabled={values.especial_usado === true || stressOf(values) === 0}
        onClick={onKeepsake}
      />
      <Option
        title="Dormir um turno longo"
        text="Tira a exaustão e recupera o que der."
        onClick={onSleep}
      />
      <Option
        title="Passar um dia"
        text="Rola comida e água, e conta um dia de cura."
        onClick={onDay}
      />
      <Option
        title="Começou outro ato"
        text="Libera o item especial de novo."
        disabled={values.especial_usado !== true}
        onClick={onAct}
      />
      {radiation > 0 && (
        <Option
          title="Descontaminar"
          text={`Tira 1 de Radiação. Está em ${radiation}.`}
          onClick={onDecontaminate}
        />
      )}
    </Shell>
  );
}

export function SessionDialog({
  theme,
  values,
  onTrauma,
  onFinish,
  onClose,
}: {
  theme: Look;
  values: SheetValues;
  onTrauma: () => void;
  onFinish: (experience: number, story: boolean) => void;
  onClose: () => void;
}) {
  const [answers, setAnswers] = useState<readonly number[]>([]);
  const [story, setStory] = useState(false);
  const earned = Math.min(10 - numberOf(values, 'xp'), answers.length);
  return (
    <Shell
      theme={theme}
      title="Fim da sessão"
      aside="Um ponto de experiência para cada sim"
      wide
      onClose={onClose}
    >
      {SESSION_QUESTIONS.map((question, index) => (
        <Option
          key={question}
          title={question}
          selected={answers.includes(index)}
          onClick={() =>
            setAnswers(
              answers.includes(index)
                ? answers.filter((old) => old !== index)
                : [...answers, index],
            )
          }
        />
      ))}
      {answers.length > earned && (
        <p className="vc-alerta">Só cabem 10 pontos. Gaste 5 em uma melhoria.</p>
      )}
      <p className="vc-rotulo">História</p>
      <Option
        title="Fui atrás da minha meta mesmo me prejudicando"
        text="1 ponto de história"
        selected={story}
        onClick={() => setStory(!story)}
      />
      {values.risco_trauma === true && !isSynthetic(values) && (
        <Option
          title="Ficou marca? Rolar Empatia"
          text="O pânico passou de 13. Falhar deixa um trauma."
          onClick={onTrauma}
        />
      )}
      <button
        type="button"
        className="vc-bt vc-forte vc-largo"
        onClick={() => onFinish(earned, story)}
      >
        Receber {earned}
      </button>
    </Shell>
  );
}

export function ImproveDialog({
  theme,
  values,
  onSkill,
  onTalent,
  onClose,
}: {
  theme: Look;
  values: SheetValues;
  onSkill: (skill: SkillId) => void;
  onTalent: (name: string) => void;
  onClose: () => void;
}) {
  return (
    <Shell
      theme={theme}
      title="Melhorar"
      aside={`Custa 5 pontos. Você tem ${numberOf(values, 'xp')}.`}
      wide
      onClose={onClose}
    >
      <p className="vc-rotulo">Subir uma perícia</p>
      <div className="vc-botoes">
        {SKILLS.filter(([id]) => numberOf(values, id) < 5).map(([id, name]) => (
          <button key={id} type="button" className="vc-bt" onClick={() => onSkill(id)}>
            {name} {numberOf(values, id) + 1}
          </button>
        ))}
      </div>
      <p className="vc-rotulo">Ou aprender um talento</p>
      <div className="vc-opcoes">
        {TALENTS.filter(([name]) => !hasTalent(values, name)).map(([name, text]) => (
          <Option key={name} title={name} text={text} onClick={() => onTalent(name)} />
        ))}
      </div>
    </Shell>
  );
}

// ---------- Listas e campos ----------

/** Escolhe um item pronto da lista do sistema, ou escreve outro. */
export function PickerDialog({
  theme,
  title,
  options,
  onPick,
  onWrite,
  onClose,
}: {
  theme: Look;
  title: string;
  options: readonly { name: string; text: string }[];
  onPick: (name: string) => void;
  onWrite: () => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const wanted = search.trim().toLocaleLowerCase('pt-BR');
  return (
    <Shell theme={theme} title={title} wide onClose={onClose}>
      <div className="vc-busca">
        <input
          aria-label="Buscar"
          placeholder="Buscar"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button type="button" className="vc-bt" onClick={onWrite}>
          Escrever outro
        </button>
      </div>
      <div className="vc-opcoes">
        {options
          .filter(({ name, text }) => `${name} ${text}`.toLocaleLowerCase('pt-BR').includes(wanted))
          .map(({ name, text }) => (
            <Option key={name} title={name} text={text} onClick={() => onPick(name)} />
          ))}
      </div>
    </Shell>
  );
}

const CHOICES = [
  ['fundo', 'data-fundo', 'Fundo', BACKDROPS],
  ['monitor', 'data-monitor', 'Monitor', MONITORS],
  ['tom', 'data-tom', 'Tom', TONES],
  ['corte', 'data-corte', 'Forma dos painéis', CUTS],
  ['marcador', 'data-marcador', 'Forma dos marcadores', GAUGES],
  ['letra', 'data-letra', 'Letra dos títulos', LETTERS],
] as const;

/** O que vale num campo ainda vazio. */
const LOOK_START: SheetValues = PRESETS[0]?.values ?? {};

/** O lugar da história e a aparência. Cada escolha aparece na hora, sem fechar a janela. */
export function AppearanceDialog({
  theme,
  values,
  compiled,
  onChange,
  onClose,
}: {
  theme: Look;
  values: SheetValues;
  /** Um sistema instalado mais antigo não guarda todas as escolhas. */
  compiled: CompiledTemplate;
  onChange: (id: string, value: string) => void;
  onClose: () => void;
}) {
  const color = textOf(values, 'cor');
  const custom = tintOf(color) !== null && !COLORS.some(([value]) => value === color);
  const accepts = (id: string, value: string) => {
    const field = compiled.fieldsById.get(id);
    if (field?.type === 'text') return true;
    return field?.type === 'select' && field.options.some((option) => option.value === value);
  };
  const places = Object.entries(PLACES).filter(([id]) => accepts('tema', id));
  const presets = PRESETS.filter((preset) =>
    LOOK_FIELDS.every((id) => accepts(id, preset.values[id])),
  );
  const choices = CHOICES.map(([id, attribute, title, options]) => ({
    id,
    attribute,
    title,
    options: options.filter(([value]) => accepts(id, value)),
  })).filter(({ options }) => options.length > 0);
  const complete =
    presets.length === PRESETS.length && places.length === Object.keys(PLACES).length;
  return (
    <Shell theme={theme} title="Aparência" wide onClose={onClose}>
      {!complete && (
        <p className="vc-mudo">
          O sistema AlienRPG instalado é antigo e não tem todas as opções. Importe a versão nova em
          Sistemas para ver as outras.
        </p>
      )}
      {presets.length > 0 && (
        <div role="group" aria-label="Visuais prontos">
          <h3 className="vc-rotulo">Visuais prontos</h3>
          <div className="vc-visuais">
            {presets.map((preset) => {
              const look = lookOf({ tema: theme['data-tema'], ...preset.values });
              return (
                <button
                  key={preset.name}
                  type="button"
                  {...look}
                  className="vc-cores vc-visual"
                  aria-pressed={LOOK_FIELDS.every(
                    (id) =>
                      (textOf(values, id) || textOf(LOOK_START, id)) ===
                      (preset.values[id] || textOf(LOOK_START, id)),
                  )}
                  onClick={() => {
                    for (const id of LOOK_FIELDS) onChange(id, preset.values[id]);
                  }}
                >
                  <span className="vc-titulo">{preset.name}</span>
                  <span aria-hidden className="vc-casas">
                    <i data-cheia />
                    <i data-cheia />
                    <i data-cheia />
                    <i />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <h3 className="vc-rotulo">Onde está</h3>
      <div className="vc-opcoes">
        {places.map(([id, place]) => (
          <button
            key={id}
            type="button"
            data-tema={id}
            className="vc-cores vc-lugar"
            aria-pressed={theme['data-tema'] === id}
            onClick={() => onChange('tema', id)}
          >
            <b>{place.name}</b>
            <small>{place.when}</small>
            <span>{place.text}</span>
          </button>
        ))}
      </div>
      {accepts('cor', '') && (
        <>
          <h3 className="vc-rotulo">Cor</h3>
          <div className="vc-tintas">
            {COLORS.map(([value, name]) => (
              <button
                key={name}
                type="button"
                aria-pressed={color === value}
                onClick={() => onChange('cor', value)}
              >
                <i
                  aria-hidden
                  style={
                    value
                      ? { background: value }
                      : {
                          background: 'conic-gradient(#8fe0cf, #ffbd73, #ff8e6b, #cdb9ff, #8fe0cf)',
                        }
                  }
                />
                {name}
              </button>
            ))}
            <label data-marcada={custom || undefined}>
              <input
                type="color"
                value={custom ? color : '#8fe0cf'}
                onChange={(event) => onChange('cor', event.target.value)}
              />
              Outra cor
            </label>
          </div>
        </>
      )}
      {choices.map(({ id, attribute, title, options }) => (
        <div key={id} role="group" aria-label={title}>
          <h3 className="vc-rotulo">{title}</h3>
          <div className="vc-amostras">
            {options.map(([value, name]) => (
              <button
                key={value}
                type="button"
                {...{ [attribute]: value }}
                aria-pressed={theme[attribute] === value}
                onClick={() => onChange(id, value)}
              >
                {id === 'marcador' ? (
                  <span aria-hidden className="vc-casas">
                    <i data-cheia />
                    <i data-cheia />
                    <i />
                  </span>
                ) : (
                  id !== 'letra' && <i aria-hidden className="vc-amostra" />
                )}
                <span className={id === 'letra' ? 'vc-titulo' : undefined}>{name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="vc-bt vc-forte vc-largo" onClick={onClose}>
        Pronto
      </button>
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
  const id = `vc-campo-${field.id}`;
  return (
    <div className="vc-campo" data-tipo={field.type}>
      <label htmlFor={id} className="vc-rotulo">
        {field.label}
      </label>
      <PrimitiveInput field={field} id={id} label={field.label} value={value} onChange={onChange} />
    </div>
  );
}

/** Edita campos simples da ficha; cada mudança já vale. */
export function FieldsDialog({
  theme,
  title,
  fields,
  values,
  onChange,
  onClose,
}: {
  theme: Look;
  title: string;
  fields: readonly ListItemFieldDef[];
  values: SheetValues;
  onChange: (fieldId: string, value: PrimitiveValue) => void;
  onClose: () => void;
}) {
  return (
    <Shell theme={theme} title={title} wide onClose={onClose}>
      <div className="vc-campos">
        {fields.map((field) => (
          <FieldRow
            key={field.id}
            field={field}
            value={(values[field.id] ?? defaultValue(field) ?? '') as PrimitiveValue}
            onChange={(value) => onChange(field.id, value)}
          />
        ))}
      </div>
      <button type="button" className="vc-bt vc-forte vc-largo" onClick={onClose}>
        Pronto
      </button>
    </Shell>
  );
}

export interface DrawAction {
  label: string;
  /** Sorteia e entrega os valores (rolando os dados, pode demorar). */
  run: (set: (values: ListItem['values']) => void) => void;
}

/** Cria ou edita um item de lista (arma, ferimento, avaria…). */
export function ItemDialog({
  theme,
  title,
  aside,
  field,
  item,
  draw,
  onSave,
  onDelete,
  onClose,
}: {
  theme: Look;
  title: string;
  aside?: string | undefined;
  field: FieldOf<'list'>;
  item: ListItem | null;
  /** Sortear da tabela em vez de escrever. */
  draw?: DrawAction | undefined;
  onSave: (values: ListItem['values']) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<ListItem['values']>(() => {
    const initial: ListItem['values'] = {};
    for (const itemField of field.itemFields) {
      const value = defaultValue(itemField);
      if (value !== undefined) initial[itemField.id] = value as PrimitiveValue;
    }
    return { ...initial, ...item?.values };
  });
  const named = typeof draft.nome === 'string' && draft.nome.trim() !== '';
  return (
    <Shell theme={theme} title={title} aside={aside} wide onClose={onClose}>
      {draw && (
        <button
          type="button"
          className="vc-bt vc-largo"
          onClick={() => draw.run((next) => setDraft((old) => ({ ...old, ...next })))}
        >
          {draw.label}
        </button>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (named) onSave(draft);
        }}
      >
        <div className="vc-campos">
          {field.itemFields.map((itemField) => (
            <FieldRow
              key={itemField.id}
              field={itemField}
              value={draft[itemField.id] ?? ''}
              onChange={(value) => setDraft((old) => ({ ...old, [itemField.id]: value }))}
            />
          ))}
        </div>
        <div className="vc-dupla vc-rodape">
          <button type="submit" className="vc-bt vc-forte" disabled={!named}>
            Salvar
          </button>
          <button type="button" className="vc-bt" onClick={item ? onDelete : onClose}>
            {item ? 'Excluir' : 'Cancelar'}
          </button>
        </div>
      </form>
    </Shell>
  );
}
