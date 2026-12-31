import {
  ABILITY_TEXT_LIMIT,
  CREATURE_ATTACK_LIMIT,
  CREATURE_STAT_LIMIT,
  CREATURE_TEXT_LIMIT,
  LIMITS,
  type AbilityType,
  type CharacterSheet,
  type Creature,
  type CreatureAttack,
  type ListItem,
  type PrimitiveValue,
  type SheetValues,
} from '@tabula/domain';
import { SKILLS, type AttributeId } from './skills';

/*
 * Lê o arquivo da ficha "Segunda Ordem" (a página avulsa), com personagens e criaturas. O
 * arquivo vem de fora: tudo é conferido e cortado no limite do app.
 */

type Raw = Record<string, unknown>;

const object = (value: unknown): Raw =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {};
const text = (value: unknown, max: number = LIMITS.text): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';
const list = (value: unknown, max: number): Raw[] =>
  Array.isArray(value) ? value.slice(0, max).map(object) : [];
const texts = (value: unknown, max: number): string[] =>
  Array.isArray(value)
    ? value
        .slice(0, max)
        .map((item) => text(item))
        .filter(Boolean)
    : [];
const integer = (value: unknown, min: number, max: number, fallback: number): number => {
  const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  if (value === '' || !Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.round(number)));
};

const FACES = [4, 6, 8, 10, 12, 20];
const die = (value: unknown, fallback: number): number =>
  FACES.includes(Number(value)) ? Number(value) : fallback;

const ATTRIBUTES: readonly (readonly [string, AttributeId, string])[] = [
  ['f', 'fisico', 'Físico'],
  ['m', 'mente', 'Mente'],
  ['e', 'emocao', 'Emoção'],
];
const attributeOf = (value: unknown): AttributeId | undefined =>
  ATTRIBUTES.find(([key]) => key === value)?.[1];

/**
 * As marcas do texto original viram texto: `[4]` é um dado (`[4][4]`, dois), `{i}` um espaço de
 * Ímpeto e `{p}` é PD. O `*destaque*` vira negrito com `bold`, ou some.
 */
export function readMarks(source: string, bold = false): string {
  return source
    .replace(/(?:\[(?:4|6|8|10|12|20)\])+/g, (dice) => {
      const faces = [...dice.matchAll(/\d+/g)].map(([face]) => face);
      const same = faces.every((face) => face === faces[0]);
      if (!same) return faces.map((face) => `d${face}`).join('+');
      return `${faces.length > 1 ? faces.length : ''}d${faces[0] ?? ''}`;
    })
    .replace(/((?:\{i\})+)( para\b)?/g, (_, spaces: string, para: string | undefined) => {
      const count = spaces.length / 3;
      return `${count} ${count > 1 ? 'espaços' : 'espaço'}${para ?? ':'}`;
    })
    .replace(/\{p\}/g, 'PD')
    .replace(/\*([^*\n]+)\*/g, bold ? '**$1**' : '$1');
}

/** Os dados de cada perícia de uma ficha, com as que a pessoa inventou. */
function skillsOf(raw: Raw) {
  const attributes = object(raw.at);
  const dice = object(raw.per);
  const moved = object(raw.atp);
  const renamed = object(raw.ren);
  const attributeDie = (id: AttributeId) =>
    die(attributes[ATTRIBUTES.find(([, field]) => field === id)?.[0] ?? ''], 6);
  const known = SKILLS.map((skill) => {
    const attribute = attributeOf(moved[skill.key]) ?? skill.attribute;
    return {
      ...skill,
      name: text(renamed[skill.key], 40) || skill.name,
      attribute,
      changed: attribute !== skill.attribute || text(renamed[skill.key], 40) !== '',
      die: die(dice[skill.key], 4),
    };
  });
  const own = list(raw.px, 20).map((extra) => ({
    key: `x_${text(extra.id, 20)}`,
    name: text(extra.n, 40) || 'Perícia',
    attribute: attributeOf(extra.a) ?? 'mente',
    die: die(extra.d, 4),
  }));
  const roll = (key: string): string | undefined => {
    const skill = [...known, ...own].find((candidate) => candidate.key === key);
    return skill && `1d${skill.die}+1d${attributeDie(skill.attribute)}`;
  };
  return { known, own, roll, attributeDie };
}

/** Linhas de uma lista da ficha, com um id para cada uma. */
const items = (rows: readonly Record<string, PrimitiveValue>[]): ListItem[] =>
  rows.map((values, index) => ({ id: `i${index + 1}`, values }));

const weaponSkill = (description: string): 'pont' | 'luta' =>
  /dist[âa]ncia/i.test(description.split(',')[0] ?? '') ? 'pont' : 'luta';
const WEAPON = /dano (R[AB](?:\s*[+-]\s*\d+)?)/i;

const RITUAL_CIRCLES = 4;
const NATURES = ['f', 'e', 'q', 'l'];

function sheetValues(raw: Raw): SheetValues {
  const skills = skillsOf(raw);
  const gear = list(raw.it, 40).filter((item) => text(item.n));
  const values: SheetValues = {
    jogador: text(raw.jog, 60),
    perfil: text(raw.perf, 30) || 'Executor',
    ocupacao: text(raw.ocup, 40),
    vocacao: text(raw.voc, 40),
    idade: text(raw.idade, 20),
    nivel: integer(raw.nv, 0, 99, 1),
    natureza: NATURES.includes(String(raw.nat)) ? String(raw.nat) : 'q',
    riqueza: `r${integer(raw.riq, 0, 6, 2)}`,
    area_aptidao: text(raw.apt, 40),
    resumo: readMarks(text(raw.resumo, 400)),
    armadura: integer(raw.pa, 0, 99, 0),
    capacidade: integer(raw.cap, 0, 99, 6),
    pavor: raw.pav === true,
  };
  for (const [key, id] of ATTRIBUTES) values[id] = `d${die(object(raw.at)[key], 6)}`;
  for (const skill of skills.known) values[`${skill.id}_dado`] = `d${skill.die}`;

  const pvMax = integer(raw.pvM, 1, 999, 10);
  const pdMax = integer(raw.pdM, 0, 999, 12);
  const impetusMax = integer(raw.impM, 0, 10, 3);
  values.pv = { current: integer(raw.pv, 0, pvMax, pvMax), max: pvMax };
  values.pd = { current: integer(raw.pd, 0, pdMax, pdMax), max: pdMax };
  values.impeto = { current: integer(raw.imp, 0, impetusMax, 0), max: impetusMax };

  // Uma perícia com outro nome ou outro atributo entra também na lista das próprias.
  values.pericias_extras = items(
    [...skills.own, ...skills.known.filter((skill) => skill.changed)].map((skill) => ({
      nome: skill.name,
      teste: skills.roll(skill.key) ?? '',
    })),
  );
  values.ataques = items(
    gear.flatMap((item) => {
      const description = readMarks(text(item.x, 240));
      const damage = WEAPON.exec(description)?.[1];
      if (!damage) return [];
      return [
        {
          nome: text(item.n, 80),
          teste: skills.roll(weaponSkill(description)) ?? '',
          dano: damage.replace(/\s/g, '').toUpperCase(),
          notas: description,
        },
      ];
    }),
  );
  values.habilidades = items(
    list(raw.hab, 24).map((ability) => ({
      nome: text(ability.n, 60),
      tipo: text(ability.t, 24).replace(/^-$/, ''),
      texto: readMarks(text(ability.x, 1600)),
    })),
  );
  values.rituais = items(
    list(raw.rit, 60).map((ritual) => ({
      nome: text(ritual.n, 60),
      elemento: text(ritual.e, 30),
      circulo: integer(ritual.c, 1, RITUAL_CIRCLES, 1),
      custo: integer(ritual.pd, 0, 60, 2),
      alcance: text(ritual.al, 60),
      duracao: text(ritual.du, 60),
      dados: text(ritual.dn, 20),
      texto: [
        readMarks(text(ritual.x, 1200)),
        text(ritual.mx) && `Versão maior: ${readMarks(text(ritual.mx, 600))}`,
      ]
        .filter(Boolean)
        .join('\n'),
    })),
  );
  values.itens = items(
    gear.map((item) => ({
      nome: text(item.n, 80),
      espacos: integer(item.e, 0, 99, 1),
      texto: [text(item.x, 240), text(item.d, 900), text(item.cu) && `Custo: ${text(item.cu, 240)}`]
        .filter(Boolean)
        .map((part) => readMarks(part))
        .join('\n'),
    })),
  );
  values.relacoes = items(
    list(raw.rel, 12).map((relation) => ({
      nome: text(relation.n, 40),
      pontos: integer(relation.g, -3, 3, 0),
      usada: relation.us === true,
      texto: readMarks(text(relation.x, 240)),
    })),
  );
  values.lesoes = texts(raw.les, 12)
    .map((line) => readMarks(line))
    .join('\n')
    .slice(0, LIMITS.text);
  values.traumas = texts(raw.tra, 12)
    .map((line) => readMarks(line))
    .join('\n')
    .slice(0, LIMITS.text);
  values.historia = [
    readMarks(text(raw.hist, 6000)),
    text(raw.secT, 60),
    readMarks(text(raw.secX, 800)),
  ]
    .filter(Boolean)
    .join('\n\n');
  values.notas = readMarks(text(raw.nota));
  return values;
}

/** Personagem lido do arquivo, ainda sem id, dono e datas. */
export type ConvertedSheet = Pick<CharacterSheet, 'name' | 'values'>;

export function convertCharacter(input: unknown): ConvertedSheet {
  const raw = object(input);
  return {
    name: text(raw.nome, 60) || 'Sem nome',
    values: sheetValues(raw),
  };
}

const ABILITY_KINDS: Readonly<Record<string, AbilityType>> = {
  passiva: 'passiva',
  reação: 'reacao',
  ação: 'acao',
};
const PHASES: Readonly<Record<string, string>> = {
  g: 'Ação geral',
  d: 'À distância',
  c: 'Corpo a corpo',
  r: 'Reação',
};

const slug = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'criatura';

/**
 * Criatura no formato do bestiário. O dano sai do próprio teste (RA+2: o maior dado, mais 2),
 * então fica nas notas do ataque, e não em `damage`, que rolaria de novo.
 */
export function convertCreature(input: unknown): Creature {
  const raw = object(input);
  const skills = skillsOf(raw);
  const name = text(raw.nome, 60) || 'Sem nome';
  const sections: string[] = [];
  const section = (title: string, body: string) => {
    if (body) sections.push(`## ${title}\n${body}`);
  };
  const attacks: CreatureAttack[] = [];
  const left: string[] = [];
  const add = (attack: Omit<CreatureAttack, 'id' | 'notes'>, notes: string) => {
    // O que não cabe como habilidade vai inteiro para as notas da criatura.
    if (attacks.length >= CREATURE_ATTACK_LIMIT || notes.length > ABILITY_TEXT_LIMIT) {
      left.push(`**${attack.name}.** ${notes}`);
      return;
    }
    attacks.push({
      id: `h${attacks.length + 1}`,
      ...attack,
      ...(notes && { notes }),
    });
  };

  for (const action of list(raw.ac, 14)) {
    const roll = skills.roll(text(action.t, 30));
    const phase = PHASES[text(action.f, 1)];
    const skill = [...skills.known, ...skills.own].find((one) => one.key === action.t)?.name;
    add(
      {
        name: text(action.n, 60) || 'Ação',
        ...(action.f === 'r' && { type: 'reacao' as const }),
        ...(roll && { roll }),
      },
      [[phase, skill].filter(Boolean).join(', '), readMarks(text(action.x, 1800))]
        .filter(Boolean)
        .join('. '),
    );
  }
  for (const ability of list(raw.hab, 24)) {
    const kind = text(ability.t, 24);
    const type = ABILITY_KINDS[kind.toLowerCase()];
    add(
      { name: text(ability.n, 60) || 'Habilidade', type: type ?? 'especial' },
      [!type && kind !== '-' ? kind : '', readMarks(text(ability.x, 1600))]
        .filter(Boolean)
        .join('. '),
    );
  }
  for (const ritual of list(raw.rit, 60)) {
    add(
      { name: text(ritual.n, 60) || 'Ritual', type: 'especial' },
      `Ritual de ${text(ritual.e, 30)}, ${integer(ritual.pd, 0, 60, 2)} PD. ${readMarks(text(ritual.x, 1200))}`,
    );
  }

  const element = [text(raw.ele, 30), text(raw.el2, 30)]
    .filter((one, index, all) => one && all.indexOf(one) === index)
    .join(' e ');
  const danger = integer(raw.gr, 0, 6, 0);
  const reduction = integer(raw.rd, 0, 50, 0);
  const armor = integer(raw.pa, 0, 99, 0);
  const mental = integer(raw.pdM, 0, 999, 0);
  const stats = [
    ...ATTRIBUTES.map(([, id, label]) => ({ label, value: `d${skills.attributeDie(id)}` })),
    ...(danger ? [{ label: 'Escala de Perigo', value: String(danger) }] : []),
    ...(mental ? [{ label: 'PD', value: String(mental) }] : []),
    ...(reduction ? [{ label: 'Redução de dano', value: String(reduction) }] : []),
    ...(armor ? [{ label: 'Armadura', value: String(armor) }] : []),
    ...[...skills.known, ...skills.own]
      .filter((skill) => skill.die > 4)
      .map((skill) => ({
        label: skill.name.slice(0, 40),
        value: `d${skill.die}+d${skills.attributeDie(skill.attribute)}`,
      })),
  ];

  const summary = readMarks(text(raw.resumo, 400));
  if (summary) sections.push(summary);
  const description = readMarks(text(raw.desc, 1600), true);
  if (description) sections.push(description);
  const strategy = texts(raw.est, 6).map((line) => readMarks(line, true));
  section(
    'Estratégia',
    strategy.length > 1
      ? strategy.map((line, index) => `${index + 1}. ${line}`).join('\n')
      : strategy.join(''),
  );
  section(text(raw.enn, 40) || 'Enigma de Medo', readMarks(text(raw.en, 900), true));
  section(
    'Fases',
    list(raw.fas, 6)
      .map((phase, index) => {
        const extra = phase.d ? `, soma d${die(phase.d, 4)} nos testes` : '';
        return `${index + 1}. ${integer(phase.pv, 1, 999, 30)} PV${extra}`;
      })
      .join('\n'),
  );
  if (stats.length > CREATURE_STAT_LIMIT) {
    const rest = stats.slice(CREATURE_STAT_LIMIT);
    section('Outras perícias', rest.map((stat) => `- ${stat.label}: ${stat.value}`).join('\n'));
  }
  const pairs = (value: unknown) =>
    list(value, 20)
      .filter((row) => text(row.n) || text(row.x))
      .map((row) => `- **${text(row.n, 60)}** ${readMarks(text(row.x, 900), true)}`)
      .join('\n');
  section('Táticas', pairs(raw.tat));
  section('Carrega', pairs(raw.eqp));
  section('Mais habilidades', left.join('\n\n'));
  section('História', readMarks(text(raw.hist, 6000), true));

  const level = integer(raw.nv, 0, 99, 0);
  return {
    id: slug(name),
    name,
    kind: [
      `${text(raw.cat, 40) || 'Criatura'}${element ? ` de ${element}` : ''}`,
      level ? `nível ${level}` : '',
    ]
      .filter(Boolean)
      .join(', ')
      .slice(0, 60),
    hp: integer(raw.pvM, 1, 999, 30),
    // O jogo não tem iniciativa, mas o combate do app pede um número.
    initiative: '0',
    stats: stats.slice(0, CREATURE_STAT_LIMIT),
    attacks,
    text: sections.join('\n\n').slice(0, CREATURE_TEXT_LIMIT),
  };
}

export interface ConvertedFile {
  /** Como vieram, para a folha própria e os campos comuns lerem cada um o seu. */
  characters: Raw[];
  creatures: Raw[];
}

/** O arquivo da ficha original, ou `null` se for outra coisa. */
export function readSegundaOrdem(source: string): ConvertedFile | null {
  // Conferência barata, para não ler duas vezes um arquivo comum do app.
  if (!/"app"\s*:\s*"segunda-ordem"|"fichas"\s*:/.test(source)) return null;
  let json: unknown;
  try {
    json = JSON.parse(source);
  } catch {
    return null;
  }
  const file = object(json);
  const sheets = list(file.fichas, 200).filter((sheet) => typeof sheet.nome === 'string');
  // Um grupo pode vir sem o nome da página: aí quem diz o que é são os atributos e as perícias.
  const known = sheets.length > 0 && sheets.every((sheet) => sheet.at && sheet.per);
  if (file.app !== 'segunda-ordem' && !known) return null;
  return {
    characters: sheets.filter((sheet) => sheet.t !== 'c'),
    creatures: sheets.filter((sheet) => sheet.t === 'c'),
  };
}
