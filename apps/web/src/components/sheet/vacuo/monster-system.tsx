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
import { SPACE_CAST } from './cast';
import type { EditorProps, MonsterSystem } from '../monstros/system';
import { SPACE_THEMES } from '../monstros/themes';
import { useFields } from '../monstros/use-fields';
import {
  blankMonster,
  DANGERS,
  dangerOf,
  drawEncounter,
  generateMonster,
  KIND_IDS,
  randomName,
  READY,
  readMonster,
  readyAbility,
  rebuild,
  ROLES,
  SKILLS,
  SPEEDS,
  THREAT_NAMES,
  THREATS,
  threatOf,
  weightOf,
  WHENS,
  writeMonster,
  type Monster,
  type MonsterAbility,
  type MonsterAttack,
} from './monster';

const dice = (count: string | number) => `${count} ${Number(count) === 1 ? 'dado' : 'dados'}`;
const GLYPHS: Record<string, GlyphName> = {
  Gente: 'astronauta',
  Máquinas: 'androide',
  Organismos: 'fungo',
  Predadores: 'cranioAlien',
  'O desconhecido': 'olhar',
};

function Sheet({ creature }: { creature: Creature }) {
  const monster = readMonster(creature);
  const armor = Number.parseInt(monster.armor, 10) || 0;
  const skills = SKILLS.filter((label) => monster.skills[label]);
  const others = creature.stats.filter(
    ({ label }) => !['Ameaça', 'Armadura', 'Velocidade', ...SKILLS].includes(label),
  );
  return (
    <>
      <hr />
      <p>
        <b>Vida</b> {creature.hp}; <b>Armadura</b>{' '}
        {armor > 0 ? (
          <Roll what="Armadura" dice={`${armor}dBase`}>
            {dice(monster.armor)}
          </Roll>
        ) : (
          'nenhuma'
        )}
      </p>
      <p>
        <b>Velocidade</b> {monster.speed}
      </p>
      {skills.length > 0 && (
        <p>
          <b>Perícias</b>{' '}
          {skills.map((label, index) => (
            <span key={label}>
              {index > 0 && ', '}
              <Roll what={label} dice={`${monster.skills[label] ?? ''}dBase`}>
                {label} {monster.skills[label]}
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
      {monster.attacks.map((attack) => (
        <p key={attack.id} className="golpe">
          <b>{attack.name}</b>{' '}
          <Roll what={attack.name} dice={`${attack.dice}dBase`}>
            {dice(attack.dice)}
          </Roll>
          {attack.damage && (
            <>
              , <b>Dano</b>{' '}
              {/\dd/.test(attack.damage) ? (
                <Roll what={`${attack.name}, dano`} dice={attack.damage}>
                  {attack.damage}
                </Roll>
              ) : (
                attack.damage
              )}
            </>
          )}
          . {attack.effect}
        </p>
      ))}
      {monster.abilities.map((ability) => (
        <p key={ability.id} className="golpe">
          <b>{ability.name}</b>
          {ability.when !== 'passiva' && (
            <span className="ac">
              {' '}
              ({WHENS.find(([id]) => id === ability.when)?.[1].toLowerCase()})
            </span>
          )}
          . <RollingText what={ability.name} text={ability.text} />
        </p>
      ))}
      {monster.weakness && (
        <>
          <hr />
          <p className="golpe">
            <b>Fraqueza</b> {monster.weakness}
          </p>
        </>
      )}
      {monster.story && (
        <>
          <hr />
          <p className="dim whitespace-pre-line italic">{monster.story}</p>
        </>
      )}
    </>
  );
}

function Editor({ creature, onChange, say, extra }: EditorProps) {
  const [monster, put] = useFields(creature, readMonster, writeMonster, onChange);
  const set = (changes: Partial<Monster>) =>
    put(Object.keys(changes).join(), { ...monster, ...changes });
  const redo = (threat: number, role: string, message: string) => {
    put('', rebuild(monster, threat, role));
    say(message);
  };
  const setAttack = (index: number, changes: Partial<MonsterAttack>) =>
    put(`ataque${index}${Object.keys(changes).join()}`, {
      ...monster,
      attacks: monster.attacks.map((one, at) => (at === index ? { ...one, ...changes } : one)),
    });
  const setAbility = (index: number, changes: Partial<MonsterAbility>) =>
    put(`habilidade${index}${Object.keys(changes).join()}`, {
      ...monster,
      abilities: monster.abilities.map((one, at) => (at === index ? { ...one, ...changes } : one)),
    });
  const room = monster.attacks.length + monster.abilities.length < CREATURE_ATTACK_LIMIT;
  const addAbility = (ability: MonsterAbility) =>
    put('', { ...monster, abilities: [...monster.abilities, ability] });
  return (
    <>
      <Section title="Básico">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Text
            label="Nome"
            className="col-span-2"
            maxLength={100}
            value={monster.name}
            onChange={(name) => set({ name })}
          />
          <Select
            label="Ameaça"
            className="col-span-2"
            value={monster.threat}
            options={THREATS.map((one) => [one, `${one}, ${THREAT_NAMES[one - 1] ?? ''}`])}
            onChange={(value) => {
              // Uma criatura escrita à mão não tem papel: os números dela não se refazem sozinhos.
              if (monster.role) redo(Number(value), monster.role, 'Números refeitos para a ameaça');
              else set({ threat: Number(value) });
            }}
          />
          <Select
            label="Tipo"
            className="col-span-2"
            value={monster.kind}
            options={[...new Set([...KIND_IDS, monster.kind])].map((one) => [one, one])}
            onChange={(kind) => set({ kind })}
          />
          <Select
            label="Papel"
            className="col-span-2"
            value={monster.role}
            options={[
              ...(monster.role ? [] : [['', 'Números próprios'] as const]),
              ...ROLES.map(({ id, name }) => [id, name] as const),
            ]}
            onChange={(role) => redo(monster.threat, role, 'Números refeitos para o papel')}
          />
          <Text
            label="Grupo ou campanha"
            className="col-span-2 sm:col-span-4"
            maxLength={100}
            value={monster.group}
            onChange={(group) => set({ group })}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="b s"
            onClick={() => redo(monster.threat, monster.role || 'equilibrado', 'Números no lugar')}
          >
            Refazer números
          </button>
          {extra}
        </div>
      </Section>
      <Section title="Números">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Text label="Vida" center value={monster.hp} onChange={(hp) => set({ hp })} />
          <Text
            label="Armadura, em dados"
            center
            value={monster.armor}
            onChange={(armor) => set({ armor })}
          />
          <Select
            label="Velocidade"
            className="col-span-2"
            value={monster.speed}
            options={[...new Set([...SPEEDS, monster.speed])].map((one) => [one, one])}
            onChange={(speed) => set({ speed })}
          />
        </div>
        <p className="lab mt-3">Dados de perícia. Vazio, ela não tem.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {SKILLS.map((label) => (
            <Text
              key={label}
              label={label}
              center
              maxLength={2}
              value={monster.skills[label] ?? ''}
              onChange={(value) =>
                put(label, { ...monster, skills: { ...monster.skills, [label]: value } })
              }
            />
          ))}
        </div>
      </Section>
      <Section title="Ataques">
        {monster.attacks.map((attack, index) => (
          <div key={attack.id} className="row grid grid-cols-6 items-end gap-2 py-3">
            <Text
              label="Nome"
              className="col-span-4"
              maxLength={100}
              value={attack.name}
              onChange={(name) => setAttack(index, { name })}
            />
            <Order
              items={monster.attacks}
              index={index}
              onChange={(attacks) => put('', { ...monster, attacks })}
            />
            <Text
              label="Dados"
              className="col-span-3 sm:col-span-1"
              center
              maxLength={2}
              value={attack.dice}
              onChange={(count) => setAttack(index, { dice: count })}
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
              placeholder="Prende. Força para sair."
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
              ...monster,
              attacks: [
                ...monster.attacks,
                {
                  id: crypto.randomUUID(),
                  name: 'Ataque',
                  dice: monster.attacks[0]?.dice ?? '6',
                  damage: '1',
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
        {monster.abilities.map((ability, index) => (
          <div key={ability.id} className="row grid grid-cols-6 items-end gap-2 py-3">
            <Text
              label="Nome"
              className="col-span-4"
              maxLength={100}
              value={ability.name}
              onChange={(name) => setAbility(index, { name })}
            />
            <Order
              items={monster.abilities}
              index={index}
              onChange={(abilities) => put('', { ...monster, abilities })}
            />
            <Select
              label="Quando"
              className="col-span-6 sm:col-span-3"
              value={ability.when}
              options={WHENS}
              onChange={(value) => {
                const when = WHENS.find(([id]) => id === value)?.[0];
                if (when) setAbility(index, { when });
              }}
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
          <button
            type="button"
            className="b s"
            disabled={!room}
            onClick={() =>
              addAbility({ id: crypto.randomUUID(), name: '', when: 'passiva', text: '' })
            }
          >
            Escrever uma
          </button>
          <div className="flex-[1_1_220px]">
            <select
              aria-label="Pegar uma pronta"
              value=""
              disabled={!room}
              onChange={(event) =>
                addAbility(readyAbility(event.target.value, crypto.randomUUID()))
              }
            >
              <option value="">Pegar uma pronta</option>
              {READY.filter(
                ({ name }) => !monster.abilities.some((ability) => ability.name === name),
              ).map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Section>
      <Section title="Textos">
        <div className="grid gap-3">
          <Area
            label="Fraqueza, aparece na ficha"
            value={monster.weakness}
            onChange={(weakness) => set({ weakness })}
          />
          <Area
            label="História, aparece na ficha"
            value={monster.story}
            onChange={(story) => set({ story })}
          />
          <Area
            label="Notas do mestre, só aqui"
            value={monster.secret}
            onChange={(secret) => set({ secret })}
          />
        </div>
      </Section>
    </>
  );
}

export const vacuoMonsters = (template: SystemTemplate | undefined): MonsterSystem => ({
  id: 'vacuo',
  label: 'AlienRPG',
  letter: 'painel',
  themes: SPACE_THEMES,
  credits:
    'Os números do gerador e o cálculo do perigo são da casa. Interface: Eclipse. Ícones: game-icons.net, CC BY 3.0. Ferramenta de fãs, sem ligação com nenhuma editora.',
  about: 'Os números seguem a ameaça e o papel que você escolher. Depois dá para mudar tudo.',
  levelLabel: 'Ameaça',
  levels: THREATS.map((one) => [one, `${one}, ${THREAT_NAMES[one - 1] ?? ''}`]),
  kinds: KIND_IDS.map((one) => [one, GLYPHS[one] ?? 'olhar']),
  roles: ROLES,
  levelOf: threatOf,
  kindOf: (creature) => creature.kind ?? 'O desconhecido',
  badge: (threat) => `Ameaça ${threat}`,
  summary: (creature) =>
    `Vida ${creature.hp}, Armadura ${creature.stats.find(({ label }) => label === 'Armadura')?.value ?? 0}`,
  heading: (creature) => {
    const threat = threatOf(creature);
    return {
      subtitle: `Ameaça ${threat}, ${THREAT_NAMES[threat - 1] ?? ''}`,
      tags: [creature.kind ?? ''].filter(Boolean),
    };
  },
  Sheet,
  Editor,
  randomName,
  generate: (wish) => writeMonster(generateMonster(wish)),
  blank: (wish) => writeMonster(blankMonster(wish)),
  people: {
    cast: SPACE_CAST,
    kind: 'Gente',
    levels: [1, 2, 3],
    make: (wish, random, story) => {
      const monster = generateMonster(wish, random);
      return writeMonster({
        ...monster,
        // São de bicho, mesmo quando o papel na luta é o mesmo.
        abilities: monster.abilities.filter(
          ({ name }) => name !== 'Não devia existir' && name !== 'Casca fechada',
        ),
        story,
      });
    },
  },
  encounter: {
    level: false,
    grades: DANGERS.map(([name]) => name),
    startGrade: 'Perigoso',
    weight: weightOf,
    describe: (total, { players }) => ({
      name: dangerOf(total, players),
      text: 'Uma estimativa pela ameaça e por quantos são. Neste jogo, fugir é uma boa ideia.',
    }),
    draw: (pool, grade, { players }) =>
      drawEncounter(pool, grade, players).map(({ one, count }) => ({
        creature: one.creature,
        count,
      })),
  },
  tableLevel: () => 1,
  // A iniciativa é uma carta de 1 a 10.
  initiativeDice: () => '1d10',
  template,
});
