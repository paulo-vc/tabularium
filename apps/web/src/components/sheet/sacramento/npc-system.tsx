import { CREATURE_ATTACK_LIMIT, type Creature, type SystemTemplate } from '@tabula/domain';
import {
  Area,
  Order,
  Roll,
  RollingText,
  Section,
  Select,
  Text,
  type GlyphName,
} from '../monstros/parts';
import type { EditorProps, MonsterSystem } from '../monstros/system';
import { WESTERN_THEMES } from '../monstros/themes';
import { useFields } from '../monstros/use-fields';
import {
  blankNpc,
  DANGERS,
  dangerOf,
  drawEncounter,
  FAME_NAMES,
  fameOf,
  FAMES,
  generateNpc,
  KIND_IDS,
  randomName,
  READY,
  readNpc,
  rebuild,
  ROLES,
  SKILLS,
  weightOf,
  writeNpc,
  type Npc,
  type NpcAbility,
  type NpcAttack,
} from './npc';

const GLYPHS: Record<string, GlyphName> = {
  'Fora da lei': 'bandido',
  Lei: 'pistolas',
  'Povo da cidade': 'chapeu',
  Sertão: 'fazendeiro',
  Poderosos: 'cartola',
};
const attackDice = (bonus: string) => (Number(bonus) ? `1d6+${bonus}` : '1d6');

function Sheet({ creature }: { creature: Creature }) {
  const npc = readNpc(creature);
  const skills = SKILLS.filter((label) => npc.skills[label]);
  const others = creature.stats.filter(
    ({ label }) =>
      !['Fama', 'Defesa', 'Ações', 'Movimentos', 'Recompensa', ...SKILLS].includes(label),
  );
  return (
    <>
      <hr />
      <p>
        <b>Vida</b> {creature.hp}; <b>Defesa</b> {npc.defense}
      </p>
      <p>
        <b>Ações</b> {npc.actions}; <b>Movimentos</b> {npc.moves}
      </p>
      {npc.bounty && (
        <p>
          <b>Recompensa</b> Rs {Number(npc.bounty).toLocaleString('pt-BR')}
        </p>
      )}
      {skills.length > 0 && (
        <p>
          <b>Antecedentes</b>{' '}
          {skills.map((label, index) => (
            <span key={label}>
              {index > 0 && ', '}
              <Roll what={label} dice={attackDice(npc.skills[label] ?? '')}>
                {label} +{npc.skills[label]}
              </Roll>
            </span>
          ))}
        </p>
      )}
      {others.map(({ label, value }) => (
        <p key={label}>
          <b>{label}</b> {value}
        </p>
      ))}
      <hr />
      {npc.attacks.map((attack) => (
        <p key={attack.id} className="golpe">
          <b>{attack.name}</b>{' '}
          <Roll what={attack.name} dice={attackDice(attack.bonus)}>
            {attackDice(attack.bonus)}
          </Roll>
          {attack.damage && (
            <>
              , <b>Dano</b> {attack.damage}
            </>
          )}
          . {attack.effect}
        </p>
      ))}
      {npc.abilities.map((ability) => (
        <p key={ability.id} className="golpe">
          <b>{ability.name}</b>. <RollingText what={ability.name} text={ability.text} />
        </p>
      ))}
      {(npc.manner || npc.wants || npc.ally) && <hr />}
      {npc.manner && (
        <p className="golpe">
          <b>Jeito</b> {npc.manner}
        </p>
      )}
      {npc.wants && (
        <p className="golpe">
          <b>O que quer</b> {npc.wants}
        </p>
      )}
      {npc.ally && (
        <p className="golpe">
          <b>Como aliado</b> {npc.ally}
        </p>
      )}
      {npc.story && (
        <>
          <hr />
          <p className="dim whitespace-pre-line italic">{npc.story}</p>
        </>
      )}
    </>
  );
}

function Editor({ creature, onChange, say, extra }: EditorProps) {
  const [npc, put] = useFields(creature, readNpc, writeNpc, onChange);
  const set = (changes: Partial<Npc>) => put(Object.keys(changes).join(), { ...npc, ...changes });
  const redo = (fame: number, role: string, message: string) => {
    put('', rebuild(npc, fame, role));
    say(message);
  };
  const setAttack = (index: number, changes: Partial<NpcAttack>) =>
    put(`ataque${index}${Object.keys(changes).join()}`, {
      ...npc,
      attacks: npc.attacks.map((one, at) => (at === index ? { ...one, ...changes } : one)),
    });
  const setAbility = (index: number, changes: Partial<NpcAbility>) =>
    put(`habilidade${index}${Object.keys(changes).join()}`, {
      ...npc,
      abilities: npc.abilities.map((one, at) => (at === index ? { ...one, ...changes } : one)),
    });
  const room = npc.attacks.length + npc.abilities.length < CREATURE_ATTACK_LIMIT;
  const addAbility = (name: string, text: string) =>
    put('', {
      ...npc,
      abilities: [...npc.abilities, { id: crypto.randomUUID(), name, text }],
    });
  return (
    <>
      <Section title="Básico">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Text
            label="Nome"
            className="col-span-2"
            maxLength={100}
            value={npc.name}
            onChange={(name) => set({ name })}
          />
          <Select
            label="Fama"
            className="col-span-2"
            value={npc.fame}
            options={FAMES.map((one) => [one, `${one}, ${FAME_NAMES[one - 1] ?? ''}`])}
            onChange={(value) => {
              // Um NPC escrito à mão não tem papel: os números dele não se refazem sozinhos.
              if (npc.role) redo(Number(value), npc.role, 'Números refeitos para a fama');
              else set({ fame: Number(value) });
            }}
          />
          <Select
            label="Tipo"
            className="col-span-2"
            value={npc.kind}
            options={[...new Set([...KIND_IDS, npc.kind])].map((one) => [one, one])}
            onChange={(kind) => set({ kind })}
          />
          <Select
            label="Papel"
            className="col-span-2"
            value={npc.role}
            options={[
              ...(npc.role ? [] : [['', 'Números próprios'] as const]),
              ...ROLES.map(({ id, name }) => [id, name] as const),
            ]}
            onChange={(role) => redo(npc.fame, role, 'Números refeitos para o papel')}
          />
          <Text
            label="Grupo ou lugar"
            className="col-span-2 sm:col-span-4"
            maxLength={100}
            value={npc.group}
            onChange={(group) => set({ group })}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="b s"
            onClick={() => redo(npc.fame, npc.role || 'equilibrado', 'Números no lugar')}
          >
            Refazer números
          </button>
          {extra}
        </div>
      </Section>
      <Section title="Quem é">
        <div className="grid gap-3">
          <Area
            label="Jeito: como fala, o que se nota"
            value={npc.manner}
            onChange={(manner) => set({ manner })}
          />
          <Area label="O que quer" value={npc.wants} onChange={(wants) => set({ wants })} />
          <Area
            label="Como aliado: o bônus que dá ao grupo"
            value={npc.ally}
            onChange={(ally) => set({ ally })}
          />
          <Area
            label="História, aparece na ficha"
            value={npc.story}
            onChange={(story) => set({ story })}
          />
          <Area
            label="Segredo e notas, só aqui"
            value={npc.secret}
            onChange={(secret) => set({ secret })}
          />
        </div>
      </Section>
      <Section title="Números">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(
            [
              ['hp', 'Vida'],
              ['defense', 'Defesa'],
              ['actions', 'Ações'],
              ['moves', 'Movimentos'],
              ['bounty', 'Recompensa'],
            ] as const
          ).map(([id, label]) => (
            <Text
              key={id}
              label={label}
              center
              maxLength={6}
              value={npc[id]}
              onChange={(value) => set({ [id]: value })}
            />
          ))}
        </div>
        <p className="lab mt-3">Pontos de antecedente. Vazio, não tem.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SKILLS.map((label) => (
            <Text
              key={label}
              label={label}
              center
              maxLength={1}
              value={npc.skills[label] ?? ''}
              onChange={(value) =>
                put(label, { ...npc, skills: { ...npc.skills, [label]: value } })
              }
            />
          ))}
        </div>
      </Section>
      <Section title="Ataques">
        {npc.attacks.map((attack, index) => (
          <div key={attack.id} className="row grid grid-cols-6 items-end gap-2 py-3">
            <Text
              label="Nome"
              className="col-span-4"
              maxLength={100}
              value={attack.name}
              onChange={(name) => setAttack(index, { name })}
            />
            <Order
              items={npc.attacks}
              index={index}
              onChange={(attacks) => put('', { ...npc, attacks })}
            />
            <Text
              label="1d6 +"
              className="col-span-3 sm:col-span-1"
              center
              maxLength={2}
              value={attack.bonus}
              onChange={(bonus) => setAttack(index, { bonus })}
            />
            <Text
              label="Dano"
              className="col-span-3 sm:col-span-1"
              center
              maxLength={20}
              value={attack.damage}
              onChange={(damage) => setAttack(index, { damage })}
            />
            <Text
              label="Efeito a mais"
              className="col-span-6 sm:col-span-4"
              placeholder="Só de perto."
              maxLength={400}
              value={attack.effect}
              onChange={(effect) => setAttack(index, { effect })}
            />
          </div>
        ))}
        <button
          type="button"
          className="b s mt-2"
          disabled={!room}
          onClick={() =>
            put('', {
              ...npc,
              attacks: [
                ...npc.attacks,
                {
                  id: crypto.randomUUID(),
                  name: 'Ataque',
                  bonus: npc.skills.Violência || '0',
                  damage: '1 Vida',
                  effect: '',
                },
              ],
            })
          }
        >
          Mais um ataque
        </button>
      </Section>
      <Section title="Habilidades">
        {npc.abilities.map((ability, index) => (
          <div key={ability.id} className="row grid grid-cols-6 items-end gap-2 py-3">
            <Text
              label="Nome"
              className="col-span-4"
              maxLength={100}
              value={ability.name}
              onChange={(name) => setAbility(index, { name })}
            />
            <Order
              items={npc.abilities}
              index={index}
              onChange={(abilities) => put('', { ...npc, abilities })}
            />
            <Area
              label="O que faz"
              className="col-span-6"
              maxLength={980}
              value={ability.text}
              onChange={(text) => setAbility(index, { text })}
            />
          </div>
        ))}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="b s" disabled={!room} onClick={() => addAbility('', '')}>
            Escrever uma
          </button>
          <div className="flex-[1_1_220px]">
            <select
              aria-label="Pegar uma dos personagens"
              value=""
              disabled={!room}
              onChange={(event) => {
                const ready = READY.find(({ id }) => id === event.target.value);
                if (ready) addAbility(ready.name, ready.text);
              }}
            >
              <option value="">Pegar uma dos personagens</option>
              {READY.filter(
                ({ name }) => !npc.abilities.some((ability) => ability.name === name),
              ).map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Section>
    </>
  );
}

export const sacramentoNpcs = (template: SystemTemplate | undefined): MonsterSystem => ({
  id: 'sacramento',
  label: 'Sacramento',
  letter: 'cartaz',
  empty: 'chapeu',
  noun: { one: 'NPC', many: 'NPCs' },
  themes: WESTERN_THEMES,
  credits:
    'Os números do gerador e o cálculo do perigo são da casa. Interface: Eclipse. Ícones: game-icons.net, CC BY 3.0. Ferramenta de fãs, sem ligação com nenhuma editora.',
  about: 'Os números seguem a fama e o papel que você escolher. Depois dá para mudar tudo.',
  levelLabel: 'Fama',
  levels: FAMES.map((one) => [one, `${one}, ${FAME_NAMES[one - 1] ?? ''}`]),
  kinds: KIND_IDS.map((one) => [one, GLYPHS[one] ?? 'chapeu']),
  roles: ROLES,
  levelOf: fameOf,
  kindOf: (creature) => creature.kind ?? 'Fora da lei',
  badge: (fame) => `Fama ${fame}`,
  summary: (creature) =>
    `Vida ${creature.hp}, Defesa ${creature.stats.find(({ label }) => label === 'Defesa')?.value ?? 5}`,
  heading: (creature) => ({
    subtitle: FAME_NAMES[fameOf(creature) - 1] ?? '',
    tags: [creature.kind ?? ''].filter(Boolean),
  }),
  Sheet,
  Editor,
  randomName,
  generate: (wish) => writeNpc(generateNpc(wish)),
  blank: (wish) => writeNpc(blankNpc(wish)),
  encounter: {
    level: false,
    grades: DANGERS.map(([name]) => name),
    startGrade: 'Tiroteio',
    weight: weightOf,
    describe: (total, { players }) => ({
      name: dangerOf(total, players),
      text: 'Uma estimativa pela fama e por quantos são. Quem atira primeiro muda tudo.',
    }),
    draw: (pool, grade, { players }) =>
      drawEncounter(pool, grade, players).map(({ one, count }) => ({
        creature: one.creature,
        count,
      })),
  },
  tableLevel: () => 1,
  // A iniciativa é uma carta: do 2 ao ás. O Coldre de Sabão puxa duas.
  initiativeDice: () => '0',
  cards: ({ attacks }) => (attacks.some(({ name }) => name === 'Coldre de Sabão') ? 2 : 1),
  template,
});
