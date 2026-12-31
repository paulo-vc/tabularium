import type { Creature, CreatureAttack } from '@tabula/domain';
import { BACKGROUNDS } from './book';
import abilities from './habilidades.json';

/*
 * As fichas de NPC do Juiz: gera uma pela fama, o tipo e o papel, e a traduz de e para a criatura
 * do bestiário. Os números são da casa: o livro não traz um gerador.
 */

export const KIND_IDS = ['Fora da lei', 'Lei', 'Povo da cidade', 'Sertão', 'Poderosos'] as const;
export type KindId = (typeof KIND_IDS)[number];
export const isKind = (text: string): text is KindId => KIND_IDS.some((one) => one === text);
export const FAMES = [1, 2, 3, 4, 5] as const;
export const FAME_NAMES = [
  'Zé-ninguém',
  'Conhecido',
  'Respeitado',
  'Temido',
  'Lenda do sertão',
] as const;
/** Por fama: Vida, Violência, Ações, Movimentos, os outros antecedentes e o preço da cabeça. */
const NUMBERS = [
  [4, 0, 1, 1, 1, 0],
  [6, 1, 1, 2, 1, 50],
  [8, 2, 2, 2, 2, 200],
  [11, 3, 2, 3, 2, 600],
  [15, 4, 3, 3, 3, 2000],
] as const;
export const ROLES = [
  { id: 'equilibrado', name: 'Equilibrado', text: 'Sem ponto fraco nem forte.' },
  { id: 'gatilho', name: 'Bom de gatilho', text: 'Acerta mais, aguenta menos.' },
  { id: 'casca', name: 'Casca-grossa', text: 'Leva muito tiro antes de cair.' },
  { id: 'ligeiro', name: 'Ligeiro', text: 'Anda mais e é difícil de acertar.' },
  { id: 'conversa', name: 'Bom de conversa', text: 'Perigoso antes do tiroteio.' },
  { id: 'chefe', name: 'Chefe', text: 'Enfrenta a gangue inteira.' },
] as const;
export const SKILLS = BACKGROUNDS.map(([name]) => name);

export interface NpcAttack {
  id: string;
  name: string;
  /** O que soma em 1d6. */
  bonus: string;
  damage: string;
  effect: string;
}
export interface NpcAbility {
  id: string;
  name: string;
  text: string;
}
export interface Npc {
  fame: number;
  /** Vazio num NPC que não saiu do gerador. */
  role: string;
  name: string;
  kind: string;
  group: string;
  hp: string;
  defense: string;
  actions: string;
  moves: string;
  bounty: string;
  skills: Record<string, string>;
  attacks: NpcAttack[];
  abilities: NpcAbility[];
  /** Como é, como fala. */
  manner: string;
  wants: string;
  /** O que dá a quem o tem por perto. */
  ally: string;
  story: string;
  secret: string;
  source: Creature;
}

const statOf = (creature: Creature, label: string) =>
  creature.stats.find((stat) => stat.label === label)?.value ?? '';
export function fameOf(creature: Creature): number {
  const written = Number(statOf(creature, 'Fama'));
  if (Number.isInteger(written) && written >= 1 && written <= 5) return written;
  const at = NUMBERS.findIndex(([hp]) => creature.hp <= hp);
  return at < 0 ? 5 : at + 1;
}
const SECTION = /^## (Jeito|O que quer|Como aliado|Notas do mestre|Grupo|Papel)\s*\n?([\s\S]*)$/;
const ATTACK = /^1d6(?:\+(\d+))?$/;
const isAttack = (one: CreatureAttack) => !one.type && ATTACK.test(one.roll ?? '');

/** O bestiário guarda o dano como rolagem: se risca Dor, isso vai no começo das notas. */
const hurtOf = ({ damage, notes = '' }: CreatureAttack) => {
  const pain = /^Dor\.\s*/.exec(notes)?.[0];
  return {
    damage: damage ? `${damage} ${pain === undefined ? 'Vida' : 'Dor'}` : '',
    effect: notes.slice(pain?.length ?? 0),
  };
};

export function readNpc(creature: Creature): Npc {
  const sections: Record<string, string> = {};
  const story: string[] = [];
  // Cada "## Título" vai até o próximo.
  for (const part of (creature.text ?? '').split(/\n(?=## )/)) {
    const [, title, body] = SECTION.exec(part.trim()) ?? [];
    if (title) sections[title] = (body ?? '').trim();
    else if (part.trim()) story.push(part.trim());
  }
  return {
    fame: fameOf(creature),
    role: ROLES.find(({ name }) => name === sections.Papel)?.id ?? '',
    name: creature.name,
    kind: creature.kind ?? 'Fora da lei',
    group: sections.Grupo ?? '',
    hp: String(creature.hp),
    defense: statOf(creature, 'Defesa') || '5',
    actions: statOf(creature, 'Ações') || '1',
    moves: statOf(creature, 'Movimentos') || '1',
    bounty: statOf(creature, 'Recompensa').replace(/\D/g, ''),
    skills: Object.fromEntries(
      SKILLS.map((label) => [label, /\d+/.exec(statOf(creature, label))?.[0] ?? '']),
    ),
    attacks: creature.attacks.filter(isAttack).map((one) => ({
      id: one.id,
      name: one.name,
      bonus: ATTACK.exec(one.roll ?? '')?.[1] ?? '0',
      ...hurtOf(one),
    })),
    abilities: creature.attacks
      .filter((one) => !isAttack(one))
      .map((one) => ({ id: one.id, name: one.name, text: one.notes ?? '' })),
    manner: sections.Jeito ?? '',
    wants: sections['O que quer'] ?? '',
    ally: sections['Como aliado'] ?? '',
    story: story.join('\n\n'),
    secret: sections['Notas do mestre'] ?? '',
    source: creature,
  };
}

const whole = (text: string, max: number) =>
  Math.max(0, Math.min(max, Math.trunc(Number(text)) || 0));
export function writeNpc(npc: Npc): Creature {
  const { source } = npc;
  const known = new Set(['Fama', 'Defesa', 'Ações', 'Movimentos', 'Recompensa', ...SKILLS]);
  const section = (title: string, body: string) =>
    body.trim() ? [`## ${title}\n${body.trim()}`] : [];
  const text = [
    ...(npc.story.trim() ? [npc.story.trim()] : []),
    ...section('Jeito', npc.manner),
    ...section('O que quer', npc.wants),
    ...section('Como aliado', npc.ally),
    ...section('Papel', ROLES.find(({ id }) => id === npc.role)?.name ?? ''),
    ...section('Grupo', npc.group),
    ...section('Notas do mestre', npc.secret),
  ].join('\n\n');
  const { text: _text, ...rest } = source;
  const bounty = whole(npc.bounty, 999_999);
  const kept = (id: string) => source.attacks.find((one) => one.id === id);
  return {
    ...rest,
    name: npc.name.trim() || 'Sem nome',
    kind: npc.kind,
    hp: Math.max(1, whole(npc.hp, 999)),
    stats: [
      { label: 'Fama', value: String(npc.fame) },
      { label: 'Defesa', value: String(whole(npc.defense, 20)) },
      { label: 'Ações', value: String(whole(npc.actions, 9)) },
      { label: 'Movimentos', value: String(whole(npc.moves, 9)) },
      ...(bounty ? [{ label: 'Recompensa', value: `Rs ${bounty}` }] : []),
      ...SKILLS.flatMap((label) => {
        const points = whole(npc.skills[label] ?? '', 9);
        return points ? [{ label, value: `+${points}` }] : [];
      }),
      ...source.stats.filter(({ label }) => !known.has(label)),
    ],
    attacks: [
      ...npc.attacks.map(({ id, name, bonus, damage, effect }) => {
        const { damage: _damage, notes: _notes, ...one } = kept(id) ?? { id };
        const points = whole(bonus, 20);
        const amount = damage.trim().replace(/\s*(vida|dor)$/i, '');
        const body = [/dor$/i.test(damage.trim()) && 'Dor.', effect.trim()]
          .filter(Boolean)
          .join(' ');
        return {
          ...one,
          id,
          name: name.trim() || 'Ataque',
          roll: points ? `1d6+${points}` : '1d6',
          ...(amount && { damage: amount }),
          ...(body && { notes: body }),
        };
      }),
      ...npc.abilities.map(({ id, name, text: body }) => {
        const { notes: _notes, ...one } = kept(id) ?? { id, type: 'passiva' as const };
        return {
          ...one,
          id,
          name: name.trim() || 'Habilidade',
          ...(body.trim() && { notes: body.trim() }),
        };
      }),
    ],
    ...(text && { text }),
  };
}

// ---------- Gerador ----------

/** As habilidades dos personagens servem aos NPCs do mesmo jeito. */
export const READY = abilities.map(({ id, name, text }) => ({
  id,
  name,
  text: text.replaceAll('{v}', 'Vida').replaceAll('{d}', 'Dor'),
}));

const KINDS: Record<
  KindId,
  {
    /** Nome, dano e efeito. */
    attacks: readonly (readonly [string, string, string])[];
    skills: readonly string[];
    abilities: readonly string[];
    names: readonly string[];
    endings: readonly string[];
    manners: readonly string[];
    wants: readonly string[];
    stories: readonly string[];
  }
> = {
  'Fora da lei': {
    attacks: [
      ['Revólver', '1 Vida', ''],
      ['Garrucha', '2 Vida', 'Um tiro só, e recarrega gastando 1 Ação.'],
      ['Faca', '1 Vida', 'Só de perto.'],
      ['Soco', '1 Dor', ''],
    ],
    skills: ['Violência', 'Roubo', 'Montaria', 'Atenção'],
    abilities: ['gatilho', 'dedo', 'sacana', 'manga', 'nadinha', 'sabao'],
    names: ['Tião', 'Zefa', 'Bento', 'Dita', 'Nico', 'Rosa', 'Lázaro', 'Chica'],
    endings: ['Navalha', 'Sete Dedos', 'da Cova Rasa', 'Meia-Noite', 'Cospe-Fogo', 'Sem Sela'],
    manners: [
      'Masca fumo e nunca olha direto para quem fala.',
      'Ri alto, principalmente quando está com medo.',
      'Conta os tiros em voz alta, e às vezes conta errado.',
    ],
    wants: [
      'Um último roubo e uma passagem de trem.',
      'O nome de quem entregou o irmão.',
      'Que ninguém descubra que o cartaz está com a cara errada.',
    ],
    stories: [
      'Assaltou o mesmo banco três vezes. Na última, o caixa já deixou separado.',
      'Largou a gangue numa noite de chuva e leva o mapa costurado no chapéu.',
      'Nunca matou ninguém, mas a fama diz que foram doze.',
    ],
  },
  Lei: {
    attacks: [
      ['Fuzil', '2 Vida', 'Longo alcance.'],
      ['Revólver', '1 Vida', ''],
      ['Cassetete', '2 Dor', 'Só de perto.'],
    ],
    skills: ['Violência', 'Atenção', 'Montaria', 'Tradição'],
    abilities: ['gaviao', 'gatilho', 'botija', 'parrudo', 'galope'],
    names: ['Delegado', 'Sargento', 'Xerife', 'Cabo', 'Agente', 'Oficial'],
    endings: ['Amâncio', 'Quitéria', 'Fontoura', 'Bastião', 'Mendonça', 'Leocádia'],
    manners: [
      'Anota tudo numa caderneta e lê de volta, devagar.',
      'Nunca tira o chapéu, nem na igreja.',
      'Fala baixo. A sala fica quieta para ouvir.',
    ],
    wants: [
      'Fechar o caso antes que o coronel mande fechar.',
      'Uma prisão limpa, com testemunha e tudo.',
      'Se aposentar sem ter de prender o próprio filho.',
    ],
    stories: [
      'Prendeu o bandido certo e soltou no dia seguinte, por ordem de cima.',
      'Carrega a estrela do parceiro no bolso de dentro.',
      'É a única autoridade a três dias de cavalo.',
    ],
  },
  'Povo da cidade': {
    attacks: [
      ['Espingarda do balcão', '2 Vida', 'De perto. De longe, 1 Vida.'],
      ['Garrafada', '1 Dor', ''],
      ['Cadeira', '2 Dor', 'Quebra no primeiro acerto.'],
    ],
    skills: ['Negócios', 'Medicina', 'Tradição', 'Suor'],
    abilities: ['sorrisao', 'chamego', 'bar', 'sabao', 'livra'],
    names: ['Dona Cotinha', 'Seu Osório', 'Padre Inácio', 'Doutora Lídia', 'Zuza', 'Firmina'],
    endings: ['do armazém', 'da pensão', 'da botica', 'do cemitério', 'do telégrafo', 'do bar'],
    manners: [
      'Limpa o mesmo copo a conversa inteira.',
      'Sabe da vida de todos e finge que não.',
      'Oferece café antes de qualquer má notícia.',
    ],
    wants: [
      'Que a confusão aconteça na calçada do vizinho.',
      'Receber o que o bando de vocês ficou devendo.',
      'Mandar uma carta sem que o carteiro leia.',
    ],
    stories: [
      'Chegou de passagem há vinte anos e ainda não desfez uma das malas.',
      'Esconde um ferido no porão e reza para ninguém ouvir.',
      'Viu tudo pela janela. Ninguém perguntou ainda.',
    ],
  },
  Sertão: {
    attacks: [
      ['Arco e flecha', '1 Vida', 'Silencioso.'],
      ['Facão', '2 Vida', 'Só de perto.'],
      ['Laço', '1 Dor', 'Prende. Suor NA 6 para sair.'],
      ['Garrucha', '2 Vida', 'Um tiro só, e recarrega gastando 1 Ação.'],
    ],
    skills: ['Tradição', 'Montaria', 'Suor', 'Atenção'],
    abilities: ['natureza', 'galope', 'natural', 'parrudo', 'cuspe'],
    names: ['Jurema', 'Vaqueiro Damião', 'Nhá Benta', 'Tropeiro Gil', 'Iracema', 'Seu Quirino'],
    endings: ['da serra', 'do rio seco', 'do carro de boi', 'da mata', 'do curral', 'da tapera'],
    manners: [
      'Responde às perguntas com outra pergunta.',
      'Cheira o ar antes de falar do tempo, e acerta.',
      'Trata o cavalo por senhor.',
    ],
    wants: [
      'Que ninguém mexa na nascente.',
      'Encontrar a boiada que sumiu na lua nova.',
      'Chegar em casa antes da festa.',
    ],
    stories: [
      'Conhece um atalho que não está em mapa nenhum. Tem motivo para não estar.',
      'Guarda a chave de uma capela que pegou fogo.',
      'Já guiou uma expedição. Voltou sem ela.',
    ],
  },
  Poderosos: {
    attacks: [
      ['Pistola de marfim', '1 Vida', ''],
      ['Bengala com lâmina', '1 Vida', 'Só de perto. Ninguém espera.'],
      ['Mandar um capanga', '1 Vida', 'Precisa ter um por perto.'],
    ],
    skills: ['Negócios', 'Atenção', 'Tradição'],
    abilities: ['sorrisao', 'manga', 'chamego', 'livra', 'nadinha'],
    names: ['Coronel', 'Baronesa', 'Doutor', 'Dona', 'Comendador', 'Banqueira'],
    endings: ['Albuquerque', 'de Prata', 'Vasconcelos', 'Severina Lobo', 'da Ferrovia', 'Teles'],
    manners: [
      'Nunca pede. Comenta, e alguém corre para fazer.',
      'Chama todo mundo pelo nome errado, de propósito.',
      'Oferece um charuto e observa se a mão treme.',
    ],
    wants: [
      'As terras do rio, por bem ou por incêndio.',
      'Um serviço discreto e bem pago. Bem pago demais.',
      'Que o casamento da filha aconteça, haja o que houver.',
    ],
    stories: [
      'Comprou a cidade, a ferrovia e quase todos os jurados.',
      'Deve o dobro do que tem. Só o contador sabe, e ele sumiu.',
      'Manda flores ao túmulo de todos os inimigos.',
    ],
  },
};
/** O que um NPC dá a quem o tem por perto: um ponto no que ele faz melhor. */
export const allyText = (skill: string) => `+1 em ${skill} enquanto estiver junto.`;
const pick = <T>(items: readonly T[], random: () => number): T =>
  items[Math.floor(random() * items.length)] as T;
const some = <T>(items: readonly T[], count: number, random: () => number): T[] =>
  items
    .map((one) => ({ one, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, count)
    .map(({ one }) => one);
export const randomName = (kind: string, random = Math.random) => {
  const { names, endings } = KINDS[isKind(kind) ? kind : pick(KIND_IDS, random)];
  return `${pick(names, random)} ${pick(endings, random)}`;
};

/** Põe os números no lugar para a fama e o papel. Nomes e textos escritos à mão ficam. */
export function rebuild(npc: Npc, fame = npc.fame, role = npc.role): Npc {
  const [hp, violence, actions, moves, skill, bounty] = NUMBERS[fame - 1] ?? NUMBERS[0];
  const times = { casca: 1.5, chefe: 1.6, gatilho: 0.8, ligeiro: 0.8 }[role] ?? 1;
  const aim = Math.max(0, violence + ({ gatilho: 1, conversa: -1 }[role] ?? 0));
  return {
    ...npc,
    fame,
    role: ROLES.some(({ id }) => id === role) ? role : 'equilibrado',
    hp: String(Math.max(1, Math.round(hp * times))),
    defense: role === 'ligeiro' ? '6' : '5',
    actions: String(actions + (role === 'chefe' ? 1 : 0)),
    moves: String(moves + (role === 'ligeiro' ? 1 : 0)),
    bounty: npc.kind === 'Fora da lei' && bounty ? String(bounty) : npc.bounty,
    skills: Object.fromEntries(
      SKILLS.map((label) => [
        label,
        label === 'Violência'
          ? aim
            ? String(aim)
            : ''
          : label === 'Negócios' && role === 'conversa'
            ? String(skill + 1)
            : npc.skills[label]
              ? String(skill)
              : '',
      ]),
    ),
    attacks: npc.attacks.map((one) => ({ ...one, bonus: String(aim) })),
  };
}

export interface Wish {
  id: string;
  level: number;
  kind: string;
  role: string;
  name: string;
}
export function blankNpc({ id, level, kind, role, name }: Wish): Npc {
  const chosen = isKind(kind) ? kind : 'Fora da lei';
  return rebuild(
    {
      fame: level,
      role,
      name: name.trim() || 'NPC novo',
      kind: chosen,
      group: '',
      hp: '1',
      defense: '5',
      actions: '1',
      moves: '1',
      bounty: '',
      skills: Object.fromEntries(KINDS[chosen].skills.map((label) => [label, '1'])),
      attacks: [{ id: 'ataque-1', name: 'Revólver', bonus: '0', damage: '1 Vida', effect: '' }],
      abilities: [],
      manner: '',
      wants: '',
      ally: '',
      story: '',
      secret: '',
      source: { id, name: '', hp: 1, stats: [], attacks: [] },
    },
    level,
    role || 'equilibrado',
  );
}
/** Um NPC inteiro; o que veio vazio é sorteado. */
export function generateNpc(wish: Wish, random = Math.random): Npc {
  const kind = isKind(wish.kind) ? wish.kind : pick(KIND_IDS, random);
  const role = wish.role || pick(ROLES, random).id;
  const data = KINDS[kind];
  return rebuild({
    ...blankNpc({ ...wish, kind, role }),
    name: wish.name.trim() || randomName(kind, random),
    attacks: some(data.attacks, wish.level < 2 ? 1 : 2, random).map(
      ([name, damage, effect], index) => ({
        id: `ataque-${index + 1}`,
        name,
        bonus: '0',
        damage,
        effect,
      }),
    ),
    abilities: some(data.abilities, Math.ceil(wish.level / 2), random).flatMap((id) => {
      const ready = READY.find((one) => one.id === id);
      return ready ? [{ ...ready, id: `habilidade-${id}` }] : [];
    }),
    manner: pick(data.manners, random),
    wants: pick(data.wants, random),
    ally: allyText(pick(data.skills, random)),
    story: pick(data.stories, random),
  });
}

// ---------- Encontro ----------

const WEIGHTS = [1, 2, 4, 7, 12] as const;
export const weightOf = (fame: number) => WEIGHTS[fame - 1] ?? 1;
/** Até quanto peso por pessoa vale cada nome. */
export const DANGERS = [
  ['Bate-boca', 0.7],
  ['Tiroteio', 1.4],
  ['Emboscada', 2.4],
  ['Massacre', Infinity],
] as const;
export const dangerOf = (total: number, players: number) =>
  total <= 0 ? 'Sossego' : (DANGERS.find(([, top]) => total / players <= top)?.[0] ?? 'Massacre');
/** Um chefe e a turma dele, do mesmo tipo quando dá. */
export function drawEncounter<T extends { level: number; kind: string }>(
  pool: readonly T[],
  danger: string,
  players: number,
  random = Math.random,
): { one: T; count: number }[] {
  if (pool.length === 0) return [];
  for (let left = 600; left > 0; left--) {
    const first = pick(pool, random);
    const kin = pool.filter((one) => one !== first && one.kind === first.kind);
    const second = kin.length > 0 && random() < 0.6 ? pick(kin, random) : undefined;
    const many = (one: T) => 1 + Math.floor(random() * (one.level < 3 ? 5 : 1));
    const drawn = [
      { one: first, count: many(first) },
      ...(second ? [{ one: second, count: many(second) }] : []),
    ];
    const total = drawn.reduce((sum, { one, count }) => sum + weightOf(one.level) * count, 0);
    if (dangerOf(total, players) === danger && total <= players * 4) return drawn;
  }
  return [];
}
