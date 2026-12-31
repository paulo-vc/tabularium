import type { ListItem, SheetValues } from '@tabula/domain';
import { formatNumber } from '../format';
import {
  featSlots,
  featStep,
  givenSkills,
  guideOf,
  lineageOf,
  picksOf,
  pickBoosts,
  poolsAt,
  raisesAt,
  skillChoices,
  suggestBoosts,
  suggestSkills,
  trainedPicks,
  withGuide,
  type Guide,
  type Pool,
} from './guide';
import type { IconName } from './icons';
import { Slot } from './parts';
import {
  ancestryOf,
  attributeName,
  ATTRIBUTES,
  classOf,
  featureText,
  itemNumber,
  itemText,
  levelGains,
  listOf,
  numberOf,
  RANK_NAMES,
  rankOf,
  skillCap,
  SKILLS,
  type Changes,
  type FeatKind,
} from './rules';

/** As escolhas de um nível: o guia e a página de níveis mostram as mesmas. */
interface LevelProps {
  values: SheetValues;
  at: number;
  apply: (changes: Changes) => void;
}

function BoostRow({
  values,
  guide,
  pool,
  onPick,
}: {
  values: SheetValues;
  guide: Guide;
  pool: Pool;
  onPick: (changes: Changes) => void;
}) {
  const picked = picksOf(guide, pool);
  const full = picked.length >= pool.count;
  return (
    <div className="bp">
      <span>
        {pool.label}
        <small className={full ? undefined : 'miss'}>
          {picked.length} de {pool.count}
        </small>
      </span>
      <div role="group" aria-label={pool.label}>
        {ATTRIBUTES.filter(({ id }) => pool.options.includes(id)).map(({ id, name, short }) => {
          const on = picked.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              aria-label={name}
              disabled={!on && full && pool.count > 1}
              onClick={() =>
                onPick(
                  pickBoosts(
                    values,
                    pool,
                    on
                      ? picked.filter((one) => one !== id)
                      : pool.count === 1
                        ? [id]
                        : [...picked, id],
                  ),
                )
              }
            >
              {short}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AttributeChoices({ values, at, apply }: LevelProps) {
  const guide = guideOf(values);
  const pools = poolsAt(values, guide, at);
  if (pools.length === 0) return null;
  const ancestry = ancestryOf(values);
  const lineage = lineageOf(values, guide);
  const missing = pools.some((pool) => picksOf(guide, pool).length < pool.count);
  return (
    <div id={`pf-atributos-${at}`}>
      <div className="linha mb-2 justify-between">
        <h3 className="h3 m-0">Atributos</h3>
        {missing && (
          <button type="button" className="btn" onClick={() => apply(suggestBoosts(values, at))}>
            Escolher por mim
          </button>
        )}
      </div>
      {at === 1 && lineage && lineage.aumentos.length > 0 && (
        <div className="bp">
          <span>
            {lineage.nome} já dá {lineage.aumentos.map(attributeName).join(' e ')}
            {lineage.falha.length > 0 && `, e tira ${lineage.falha.map(attributeName).join(' e ')}`}
          </span>
        </div>
      )}
      {pools.map((pool) => (
        <BoostRow key={pool.key} values={values} guide={guide} pool={pool} onPick={apply} />
      ))}
      {at === 1 && ancestry && ancestry.aumentos.length > 0 && (
        <label className="ckl">
          <input
            type="checkbox"
            checked={guide.twoFree}
            onChange={(event) =>
              apply(
                withGuide(
                  values,
                  {},
                  {
                    ...guide,
                    twoFree: event.target.checked,
                    boosts: { ...guide.boosts, '1a': [] },
                  },
                ),
              )
            }
          />
          Trocar os aumentos da ancestralidade por dois livres
        </label>
      )}
      <div className="abn">
        {ATTRIBUTES.map(({ id, short }) => (
          <span key={id}>
            {short} <b>{formatNumber(numberOf(values, id), true)}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

/** As perícias treinadas do 1º nível. */
export function SkillChoices({ values, apply }: Omit<LevelProps, 'at'>) {
  const guide = guideOf(values);
  if (guide.from > 0 || !classOf(values)) return null;
  const given = givenSkills(values);
  const trained = trainedPicks(values, guide);
  const choices = skillChoices(values, guide);
  return (
    <div id="pf-pericias-1">
      <div className="linha mb-2 justify-between">
        <h3 className="h3 m-0">
          Perícias treinadas
          <small className={trained.length < choices ? 'miss' : undefined}>
            {trained.length} de {choices}
          </small>
        </h3>
        {trained.length < choices && (
          <button type="button" className="btn" onClick={() => apply(suggestSkills(values))}>
            Escolher por mim
          </button>
        )}
      </div>
      <div className="chips">
        {SKILLS.map(({ id, name }) => {
          const fixed = given.includes(id);
          const on = fixed || trained.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              disabled={fixed || (!on && trained.length >= choices)}
              title={fixed ? 'Vem da classe ou do antecedente' : undefined}
              onClick={() =>
                apply(
                  withGuide(
                    values,
                    {},
                    {
                      ...guide,
                      trained: on ? trained.filter((one) => one !== id) : [...trained, id],
                    },
                  ),
                )
              }
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A perícia que sobe um grau naquele nível. */
export function RaiseChoice({
  values,
  at,
  apply,
  planned = false,
}: LevelProps & { planned?: boolean }) {
  const guide = guideOf(values);
  if (!raisesAt(values, guide, at)) return null;
  const raise = guide.raises[at] ?? '';
  return (
    <div className="bp" id={`pf-pericia-${at}`}>
      <span>
        Aumento de perícia
        {!raise && !planned && <small className="miss">falta escolher</small>}
      </span>
      <select
        aria-label={`Aumento de perícia do nível ${at}`}
        value={raise}
        onChange={(event) => {
          const { [at]: _old, ...raises } = guide.raises;
          const id = event.target.value;
          apply(withGuide(values, {}, { ...guide, raises: id ? { ...raises, [at]: id } : raises }));
        }}
      >
        <option value="">Escolha a perícia</option>
        {SKILLS.filter(({ id }) => id === raise || rankOf(values, id) < skillCap(at)).map(
          ({ id, name }) => (
            <option key={id} value={id}>
              {name}, {id === raise ? 'subiu aqui' : RANK_NAMES[rankOf(values, id)].toLowerCase()}
            </option>
          ),
        )}
      </select>
    </div>
  );
}

export interface FeatSlot {
  kind: FeatKind;
  level: number;
  /** O talento que já está no lugar. */
  item: ListItem | null;
}
/** Os talentos de um nível nos lugares deles; os que sobram vêm no fim. */
function placeFeats(values: SheetValues, level: number) {
  const left = listOf(values, 'talentos').filter((item) => itemNumber(item, 'nivel') === level);
  const take = (kind: string) => {
    const index = left.findIndex((item) => itemText(item, 'tipo') === kind);
    return index < 0 ? null : (left.splice(index, 1)[0] ?? null);
  };
  const slots: FeatSlot[] = featSlots(values, guideOf(values), level).map((kind) => ({
    kind,
    level,
    item: take(kind),
  }));
  return { slots, others: left };
}
const FEAT_ICONS: Record<string, IconName> = {
  ancestralidade: 'ancestralidade',
  classe: 'classe',
  pericia: 'pericia',
  geral: 'geral',
  formacao: 'antecedente',
};
export function FeatChoices({
  values,
  at,
  onFeat,
  onEditFeat,
}: {
  values: SheetValues;
  at: number;
  onFeat: (slot: FeatSlot) => void;
  onEditFeat: (item: ListItem) => void;
}) {
  const { slots, others } = placeFeats(values, at);
  if (slots.length === 0 && others.length === 0) return null;
  return (
    <div className="grade2">
      {slots.map((slot, index) => (
        <Slot
          key={`${slot.kind}:${index}`}
          icon={FEAT_ICONS[slot.kind] ?? 'geral'}
          label={featStep(slot.kind)}
          value={slot.item ? itemText(slot.item, 'nome') : ''}
          text={slot.item ? itemText(slot.item, 'descricao') : undefined}
          onClick={() => onFeat(slot)}
        />
      ))}
      {others.map((item) => (
        <Slot
          key={item.id}
          icon={FEAT_ICONS[itemText(item, 'tipo')] ?? 'geral'}
          label={itemText(item, 'tipo') === 'formacao' ? 'Do antecedente' : 'A mais'}
          value={itemText(item, 'nome')}
          text={itemText(item, 'descricao')}
          onClick={() => onEditFeat(item)}
        />
      ))}
    </div>
  );
}

/** O que o nível dá sem escolha. */
export function LevelGainsList({ values, at }: { values: SheetValues; at: number }) {
  const entry = classOf(values);
  const gains = levelGains(entry, at);
  const list = [
    ...gains.features.map((name) => [name, featureText(entry, at, name)] as const),
    ...gains.proficiencies.map((name) => [name, ''] as const),
    ...(gains.slots ? [['Mais espaços de magia', ''] as const] : []),
  ];
  if (list.length === 0) return null;
  return (
    <div>
      <h3 className="h3">Você ganha</h3>
      {list.map(([name, text]) => (
        <p key={name} className="gfp">
          {name}
          {text && <span className="mut block whitespace-pre-line">{text}</span>}
        </p>
      ))}
    </div>
  );
}
