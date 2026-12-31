import type { ListItem, SheetValues } from '@tabula/domain';
import {
  ancestryOf,
  ATTRIBUTES,
  backgroundOf,
  boost,
  BOOST_LEVELS,
  chooseAncestry,
  chooseClass,
  classOf,
  currentOf,
  firstAttributes,
  freeSkills,
  levelGains,
  levelOf,
  listOf,
  loreBonus,
  missingFeats,
  numberOf,
  plain,
  rankOf,
  RANKS,
  selectedOf,
  SKILLS,
  textOf,
  type AncestryData,
  type AttributeId,
  type BackgroundData,
  type Changes,
  type ClassData,
  type FeatKind,
  type Rank,
} from './rules';

/**
 * A progressão que conta sozinha: a ficha guarda o que foi escolhido em cada nível, e trocar uma
 * escolha tira o que a anterior deu. O que a pessoa mudou à mão na folha fica por cima.
 */
export interface Guide {
  /** Até este nível, atributos e perícias foram preenchidos à mão. 0: tudo foi escolhido aqui. */
  from: number;
  /** Os atributos à mão, de onde as escolhas seguintes partem. */
  base: Record<AttributeId, number>;
  halves: AttributeId[];
  /** Aumentos: `1a` ancestralidade, `1b` e `1g` antecedente, `1c` classe, `1f` livres, ou o nível. */
  boosts: Record<string, AttributeId[]>;
  /** A perícia que subiu em cada nível. */
  raises: Record<string, string>;
  /** As perícias escolhidas no 1º nível. */
  trained: string[];
  /** Dois aumentos livres no lugar dos da ancestralidade. */
  twoFree: boolean;
  /** Regra de arquétipo livre. */
  archetype: boolean;
}
export const GUIDE_FIELD = 'progressao';

const ALL = ATTRIBUTES.map(({ id }) => id);
const zeros = () => Object.fromEntries(ALL.map((id) => [id, 0])) as Record<AttributeId, number>;
const isAttribute = (id: unknown): id is AttributeId => ALL.includes(id as AttributeId);
const attributesOf = (values: SheetValues) =>
  Object.fromEntries(ALL.map((id) => [id, numberOf(values, id)])) as Record<AttributeId, number>;
const isSkill = (id: unknown): id is string => SKILLS.some((skill) => skill.id === id);

function emptyGuide(values: SheetValues): Guide {
  const byHand =
    ALL.some((id) => numberOf(values, id) !== 0) || SKILLS.some(({ id }) => rankOf(values, id) > 0);
  return {
    from: byHand ? levelOf(values) : 0,
    base: byHand ? attributesOf(values) : zeros(),
    halves: byHand ? selectedOf(values, 'meios_aumentos').filter(isAttribute) : [],
    boosts: {},
    raises: {},
    trained: [],
    twoFree: false,
    archetype: false,
  };
}
const objectOf = (value: unknown) =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const arrayOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function savedGuide(values: SheetValues): Guide | null {
  const text = textOf(values, GUIDE_FIELD);
  if (!text) return null;
  try {
    const saved = objectOf(JSON.parse(text));
    const base = objectOf(saved.base);
    return {
      from: typeof saved.from === 'number' ? Math.max(0, Math.min(20, saved.from)) : 0,
      base: Object.fromEntries(
        ALL.map((id) => [id, typeof base[id] === 'number' ? base[id] : 0]),
      ) as Record<AttributeId, number>,
      halves: arrayOf(saved.halves).filter(isAttribute),
      boosts: Object.fromEntries(
        Object.entries(objectOf(saved.boosts)).map(([key, ids]) => [
          key,
          arrayOf(ids).filter(isAttribute),
        ]),
      ),
      raises: Object.fromEntries(
        Object.entries(objectOf(saved.raises)).filter((entry): entry is [string, string] =>
          isSkill(entry[1]),
        ),
      ),
      trained: arrayOf(saved.trained).filter(isSkill),
      twoFree: saved.twoFree === true,
      archetype: saved.archetype === true,
    };
  } catch {
    return null;
  }
}
export const guideOf = (values: SheetValues): Guide => savedGuide(values) ?? emptyGuide(values);

/** A ancestralidade como as escolhas a usam: com a regra alternativa, dois aumentos livres. */
export const lineageOf = (values: SheetValues, guide: Guide): AncestryData | undefined => {
  const ancestry = ancestryOf(values);
  return ancestry && guide.twoFree ? { ...ancestry, aumentos: [], livres: 2, falha: [] } : ancestry;
};

// ---------- Aumentos de atributo ----------

/** Um grupo de aumentos para distribuir. */
export interface Pool {
  key: string;
  label: string;
  count: number;
  options: readonly AttributeId[];
}
export function poolsAt(values: SheetValues, guide: Guide, level: number): Pool[] {
  if (level > 1) {
    return BOOST_LEVELS.includes(level) && level > guide.from
      ? [{ key: String(level), label: 'Quatro atributos diferentes', count: 4, options: ALL }]
      : [];
  }
  if (guide.from > 0) return [];
  const pools: Pool[] = [];
  const lineage = lineageOf(values, guide);
  if (lineage && lineage.livres > 0) {
    pools.push({
      key: '1a',
      label: lineage.nome,
      count: lineage.livres,
      options: ALL.filter((id) => !lineage.aumentos.includes(id)),
    });
  }
  const background = backgroundOf(values);
  if (background) {
    const [first] = guide.boosts['1b'] ?? [];
    pools.push(
      { key: '1b', label: background.nome, count: 1, options: background.atributos },
      {
        key: '1g',
        label: `${background.nome}, livre`,
        count: 1,
        options: ALL.filter((id) => id !== first),
      },
    );
  }
  const entry = classOf(values);
  if (entry && entry.chave.length > 1) {
    pools.push({ key: '1c', label: 'Atributo-chave da classe', count: 1, options: entry.chave });
  }
  pools.push({ key: '1f', label: 'Livres', count: 4, options: ALL });
  return pools;
}
export const picksOf = (guide: Guide, pool: Pool): AttributeId[] =>
  [...new Set(guide.boosts[pool.key] ?? [])]
    .filter((id) => pool.options.includes(id))
    .slice(0, pool.count);

const keyOf = (entry: ClassData | undefined, guide: Guide): AttributeId | null => {
  if (!entry) return null;
  if (entry.chave.length === 1) return entry.chave[0] ?? null;
  return (guide.boosts['1c'] ?? []).find((id) => entry.chave.includes(id)) ?? null;
};
function countAttributes(values: SheetValues, guide: Guide, level: number) {
  const pools = poolsAt(values, guide, 1);
  const picks = (key: string) => {
    const pool = pools.find((one) => one.key === key);
    return pool ? picksOf(guide, pool) : [];
  };
  let now: SheetValues = {
    ...(guide.from > 0
      ? guide.base
      : firstAttributes(lineageOf(values, guide), {
          ancestralidade: picks('1a'),
          formacao: [...picks('1b'), ...picks('1g')],
          classe: keyOf(classOf(values), guide),
          livres: picks('1f'),
        })),
    meios_aumentos: guide.halves,
  };
  for (const at of BOOST_LEVELS) {
    if (at > level) break;
    for (const pool of poolsAt(values, guide, at)) {
      now = { ...now, ...boost(now, picksOf(guide, pool)) } as SheetValues;
    }
  }
  return { attributes: attributesOf(now), halves: selectedOf(now, 'meios_aumentos') };
}

// ---------- Perícias ----------

/** As que a classe e o antecedente já treinam. */
export function givenSkills(values: SheetValues): string[] {
  const background = backgroundOf(values);
  return [
    ...new Set([
      ...(classOf(values)?.treinadas ?? []),
      ...(background ? [background.pericia] : []),
    ]),
  ];
}
/** Quantas a pessoa escolhe no 1º nível. */
export function skillChoices(values: SheetValues, guide: Guide): number {
  const entry = classOf(values);
  if (!entry) return 0;
  const background = backgroundOf(values);
  // A mesma perícia vinda da classe e do antecedente vira uma livre.
  const repeated = background && entry.treinadas.includes(background.pericia) ? 1 : 0;
  return freeSkills(entry, countAttributes(values, guide, 1).attributes.int) + repeated;
}
export const trainedPicks = (values: SheetValues, guide: Guide): string[] => {
  const given = givenSkills(values);
  return guide.trained.filter((id) => !given.includes(id)).slice(0, skillChoices(values, guide));
};
function countSkills(values: SheetValues, guide: Guide, level: number): Record<string, number> {
  const count: Record<string, number> = {};
  if (guide.from === 0) {
    for (const id of [...givenSkills(values), ...trainedPicks(values, guide)]) count[id] = 1;
  }
  for (const [at, id] of Object.entries(guide.raises)) {
    if (Number(at) <= level && Number(at) > guide.from) count[id] = (count[id] ?? 0) + 1;
  }
  return count;
}
/** Se aquele nível dá um aumento de perícia para escolher aqui. */
export const raisesAt = (values: SheetValues, guide: Guide, level: number) =>
  level > guide.from && levelGains(classOf(values), level).skill;

// ---------- Aplicar ----------

const lifeOf = (values: SheetValues) =>
  Math.max(
    1,
    numberOf(values, 'pv_ancestralidade') +
      (numberOf(values, 'pv_classe') + numberOf(values, 'con') - numberOf(values, 'drenado')) *
        levelOf(values) +
      numberOf(values, 'pv_extra'),
  );
/** As mudanças da folha quando `changes` e as escolhas novas valem. */
export function withGuide(values: SheetValues, changes: Changes, next: Guide): Changes {
  const saved = savedGuide(values);
  const merged = { ...values, ...changes } as SheetValues;
  const before = saved ?? emptyGuide(values);
  // Numa ficha em branco nada foi somado ainda, mesmo com a ancestralidade escrita.
  const nothing = !saved && before.from === 0;
  const old = nothing
    ? { attributes: zeros(), halves: [] as string[] }
    : countAttributes(values, before, levelOf(values));
  const now = countAttributes(merged, next, levelOf(merged));
  const result: Changes = { ...changes, [GUIDE_FIELD]: JSON.stringify(next) };
  for (const id of ALL) {
    result[id] = numberOf(values, id) + now.attributes[id] - old.attributes[id];
  }
  result.meios_aumentos = now.halves;

  const oldSkills = nothing ? {} : countSkills(values, before, levelOf(values));
  const newSkills = countSkills(merged, next, levelOf(merged));
  // Com a ficha à mão, o que a classe treina entra como a regra da classe mandou.
  const start = next.from > 0 ? merged : values;
  for (const { id } of SKILLS) {
    const rank = rankOf(start, id) + (newSkills[id] ?? 0) - (oldSkills[id] ?? 0);
    const key = `prof_${id}`;
    if (key in changes || rank !== rankOf(values, id)) {
      result[key] = RANKS[Math.max(0, Math.min(4, rank)) as Rank];
    }
  }

  // Quem estava inteiro continua inteiro, e o personagem novo começa inteiro; o ferido ganha só a diferença.
  const [was, will] = [lifeOf(values), lifeOf({ ...values, ...result } as SheetValues)];
  const life = currentOf(values, 'pv');
  if (nothing || will !== was || life > will) {
    result.pv = {
      current: nothing || life >= was ? will : Math.max(0, Math.min(will, life + will - was)),
    };
  }
  return result;
}

/** O que vem junto de uma escolha: `extra` são as criações novas, `keep` é a mesma escolha editada. */
export interface Along {
  extra?: Changes;
  keep?: boolean;
}
export function pickAncestry(
  values: SheetValues,
  entry: AncestryData,
  { extra = {}, keep = false }: Along = {},
): Changes {
  const guide = guideOf(values);
  return withGuide(
    values,
    {
      ...extra,
      ...chooseAncestry(entry),
      ...(keep && { heranca: textOf(values, 'heranca') }),
    },
    keep ? guide : { ...guide, boosts: { ...guide.boosts, '1a': [] } },
  );
}
/** O antecedente troca também a perícia, o saber e o talento que o anterior deu. */
export function pickBackground(
  values: SheetValues,
  next: BackgroundData,
  newId: () => string,
  { extra = {}, keep = false }: Along = {},
): Changes {
  const old = backgroundOf(values);
  const guide = guideOf(values);
  const lore: ListItem = { id: newId(), values: { nome: next.saber, grau: 'treinado' } };
  return withGuide(
    values,
    {
      ...extra,
      formacao: next.nome,
      saberes: [
        ...listOf(values, 'saberes').filter(({ values: item }) => item.nome !== old?.saber),
        ...(next.saber
          ? [{ ...lore, values: { ...lore.values, bonus: loreBonus(values, lore) } }]
          : []),
      ],
      talentos: [
        ...listOf(values, 'talentos').filter(({ values: item }) => item.tipo !== 'formacao'),
        ...(next.talento
          ? [
              {
                id: newId(),
                values: {
                  nome: next.talento,
                  tipo: 'formacao',
                  nivel: 1,
                  acoes: '',
                  descricao: '',
                },
              },
            ]
          : []),
      ],
    },
    keep ? guide : { ...guide, boosts: { ...guide.boosts, '1b': [], '1g': [] } },
  );
}
export function pickClass(
  values: SheetValues,
  entry: ClassData,
  fist: ListItem,
  { extra = {}, keep = false }: Along = {},
): Changes {
  const guide = guideOf(values);
  return withGuide(
    values,
    {
      ...extra,
      ...chooseClass(values, entry),
      ...(listOf(values, 'ataques').length === 0 && { ataques: [fist] }),
    },
    keep ? guide : { ...guide, boosts: { ...guide.boosts, '1c': [] } },
  );
}
export function pickBoosts(values: SheetValues, pool: Pool, ids: AttributeId[]): Changes {
  const guide = guideOf(values);
  const next = { ...guide, boosts: { ...guide.boosts, [pool.key]: ids } };
  const key = pool.key === '1c' ? ids[0] : undefined;
  return withGuide(values, key ? { atributo_chave: key } : {}, next);
}
/** Aumentos que combinam com a classe: o atributo dela primeiro, depois vida e defesa. */
export function suggestBoosts(values: SheetValues, level: number): Changes {
  const entry = classOf(values);
  const fights = (entry?.especializacao[0] ?? 99) <= 7;
  const order = [
    ...new Set<AttributeId>([
      ...(entry?.chave.slice(0, 1) ?? []),
      ...(fights && !entry?.chave.includes('des') ? (['for'] as const) : []),
      'con',
      'des',
      'sab',
      'int',
      'car',
      'for',
    ]),
  ];
  let now = values;
  let changes: Changes = {};
  const count = poolsAt(values, guideOf(values), level).length;
  for (let index = 0; index < count; index += 1) {
    const pool = poolsAt(now, guideOf(now), level)[index];
    if (!pool) break;
    const picked = [
      ...new Set([
        ...picksOf(guideOf(now), pool),
        ...order.filter((id) => pool.options.includes(id)),
      ]),
    ].slice(0, pool.count);
    changes = { ...changes, ...pickBoosts(now, pool, picked) };
    now = { ...values, ...changes } as SheetValues;
  }
  return changes;
}
/** Completa as perícias do 1º nível com as dos melhores atributos. */
export function suggestSkills(values: SheetValues): Changes {
  const guide = guideOf(values);
  const chosen = trainedPicks(values, guide);
  const taken = [...givenSkills(values), ...chosen];
  const best = SKILLS.filter(({ id }) => !taken.includes(id)).sort(
    (a, b) => numberOf(values, b.attribute) - numberOf(values, a.attribute),
  );
  const missing = skillChoices(values, guide) - chosen.length;
  return withGuide(
    values,
    {},
    { ...guide, trained: [...chosen, ...best.slice(0, missing).map(({ id }) => id)] },
  );
}
/** Zera os atributos e deixa distribuir tudo por aqui. As perícias ficam como estão. */
export function restartBoosts(values: SheetValues): Changes {
  const level = levelOf(values);
  const next: Guide = { ...emptyGuide({}), archetype: guideOf(values).archetype };
  const given = givenSkills(values);
  next.trained = SKILLS.filter(({ id }) => rankOf(values, id) > 0 && !given.includes(id)).map(
    ({ id }) => id,
  );
  const { attributes, halves } = countAttributes(values, next, level);
  const changes: Changes = {
    ...attributes,
    meios_aumentos: halves,
    [GUIDE_FIELD]: JSON.stringify(next),
  };
  const will = lifeOf({ ...values, ...changes } as SheetValues);
  if (currentOf(values, 'pv') > will) changes.pv = { current: will };
  return changes;
}

// ---------- O que falta ----------

export interface Step {
  id:
    | 'ancestralidade'
    | 'heranca'
    | 'antecedente'
    | 'classe'
    | 'caminho'
    | 'atributos'
    | 'pericias'
    | 'pericia'
    | 'talento'
    | 'magias'
    | 'equipamento';
  level: number;
  label: string;
  help: string;
  done: boolean;
  feat?: FeatKind;
}
const FEAT_STEPS: Record<FeatKind, readonly [string, string]> = {
  ancestralidade: [
    'Talento de ancestralidade',
    'Algo que o povo dele ensina ou carrega no sangue.',
  ],
  classe: ['Talento de classe', 'Um jeito novo de lutar, conjurar ou resolver problemas.'],
  pericia: ['Talento de perícia', 'Um uso especial de uma perícia que ele treinou.'],
  geral: ['Talento geral', 'Vale para qualquer personagem: mais vida, mais passo, mais jeito.'],
};
export const featStep = (kind: FeatKind) => FEAT_STEPS[kind][0];
/** Os talentos daquele nível, com o de arquétipo livre quando a regra está ligada. */
export function featSlots(values: SheetValues, guide: Guide, level: number): FeatKind[] {
  const { feats } = levelGains(classOf(values), level);
  return guide.archetype && level % 2 === 0 ? [...feats, 'classe'] : feats;
}
export function missingSlots(values: SheetValues, guide: Guide, level: number): FeatKind[] {
  const missing = missingFeats(values, level);
  if (!guide.archetype || level % 2 !== 0) return missing;
  const owned = listOf(values, 'talentos').filter(
    ({ values: item }) => item.nivel === level && item.tipo === 'classe',
  ).length;
  const wanted = featSlots(values, guide, level).filter((kind) => kind === 'classe').length;
  return [
    ...missing.filter((kind) => kind !== 'classe'),
    ...Array.from({ length: Math.max(0, wanted - owned) }, () => 'classe' as const),
  ];
}

/** O passo a passo inteiro, até o nível de agora. */
export function stepsOf(values: SheetValues, guide = guideOf(values)): Step[] {
  const has = (id: string) => textOf(values, id).trim() !== '';
  const entry = classOf(values);
  const steps: Step[] = [
    {
      id: 'ancestralidade',
      level: 1,
      label: 'Ancestralidade',
      help: 'O povo do personagem. Define vida inicial, tamanho, deslocamento e dois ou três atributos.',
      done: has('ancestralidade'),
    },
  ];
  if (has('ancestralidade')) {
    steps.push({
      id: 'heranca',
      level: 1,
      label: 'Herança',
      help: 'De que linhagem ele vem dentro do seu povo.',
      done: has('heranca'),
    });
  }
  steps.push(
    {
      id: 'antecedente',
      level: 1,
      label: 'Antecedente',
      help: 'O que ele fazia antes de se aventurar. Dá dois atributos, uma perícia, um saber e um talento.',
      done: has('formacao'),
    },
    {
      id: 'classe',
      level: 1,
      label: 'Classe',
      help: 'O que ele faz numa aventura. Define vida, proficiências e quase tudo que vem com o nível.',
      done: has('classe'),
    },
  );
  if (entry?.subclasse) {
    steps.push({
      id: 'caminho',
      level: 1,
      label: entry.subclasse.rotulo,
      help: `O caminho que ele segue como ${entry.nome}.`,
      done: has('subclasse'),
    });
  }
  const level = levelOf(values);
  for (let at = 1; at <= level; at += 1) {
    const pools = poolsAt(values, guide, at);
    if (pools.length > 0) {
      const left = pools.reduce((sum, pool) => sum + pool.count - picksOf(guide, pool).length, 0);
      steps.push({
        id: 'atributos',
        level: at,
        label: 'Atributos',
        help:
          left === 1
            ? 'Falta 1 aumento para distribuir.'
            : `Faltam ${left} aumentos para distribuir.`,
        done: left === 0,
      });
    }
    if (at === 1 && guide.from === 0 && entry) {
      const left = skillChoices(values, guide) - trainedPicks(values, guide).length;
      steps.push({
        id: 'pericias',
        level: 1,
        label: 'Perícias treinadas',
        help: `Escolha mais ${left}, além das que a classe e o antecedente dão.`,
        done: left <= 0,
      });
    }
    if (raisesAt(values, guide, at)) {
      steps.push({
        id: 'pericia',
        level: at,
        label: 'Aumento de perícia',
        help: 'Uma perícia sobe um grau.',
        done: !!guide.raises[at],
      });
    }
    if (!entry && at === 1) continue;
    const missing = missingSlots(values, guide, at);
    for (const kind of featSlots(values, guide, at)) {
      const index = missing.indexOf(kind);
      if (index >= 0) missing.splice(index, 1);
      const [label, help] = FEAT_STEPS[kind];
      steps.push({ id: 'talento', level: at, label, help, done: index < 0, feat: kind });
    }
  }
  if (entry?.magia) {
    steps.push({
      id: 'magias',
      level: 1,
      label: 'Magias',
      help: 'Os truques e as magias com que ele começa.',
      done: listOf(values, 'magias').length > 0,
    });
  }
  if (entry) {
    steps.push({
      id: 'equipamento',
      level: 1,
      label: 'Equipamento',
      help: 'Arma, armadura e mochila. No 1º nível são 15 peças de ouro para gastar.',
      done:
        listOf(values, 'equipamento').length > 0 ||
        listOf(values, 'ataques').length > 1 ||
        textOf(values, 'armadura') !== '',
    });
  }
  return steps;
}

// ---------- Pré-requisitos ----------

const RANK_WORDS: Record<string, Rank> = {
  treinado: 1,
  treinada: 1,
  especialista: 2,
  mestre: 3,
  lendario: 4,
  lendaria: 4,
};
/**
 * Se a ficha cumpre o que o talento pede: `null` quando o texto não dá para conferir (um traço, um
 * deus, uma regra especial).
 */
export function meets(values: SheetValues, needs: string): boolean | null {
  if (!needs) return true;
  const feats = new Set(
    listOf(values, 'talentos').map(({ values: item }) => plain(String(item.nome))),
  );
  const one = (text: string): boolean | null => {
    const clean = plain(text).trim();
    if (feats.has(clean)) return true;
    const attribute = ATTRIBUTES.find(({ name }) => clean.startsWith(plain(name)));
    const amount = /\+(\d)/.exec(clean)?.[1];
    if (attribute && amount) return numberOf(values, attribute.id) >= Number(amount);
    const rank = RANK_WORDS[clean.split(' ')[0] ?? ''];
    const skills = SKILLS.filter(({ name }) => clean.includes(plain(name)));
    if (rank && skills.length > 0) {
      // "Arcanismo, Natureza ou Religião" pede uma; sem o "ou", pede todas.
      const ok = ({ id }: { id: string }) => rankOf(values, id) >= rank;
      return clean.includes(' ou ') ? skills.some(ok) : skills.every(ok);
    }
    return clean.startsWith('dedicacao: ') && !clean.includes(' ou ') ? false : null;
  };
  const results = needs.split(';').map(one);
  if (results.includes(false)) return false;
  return results.every((result) => result === true) ? true : null;
}
