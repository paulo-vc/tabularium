import { CREATURE_ATTACK_LIMIT, type Creature, type SystemTemplate } from '@tabula/domain';
import { Area, Field, Order, Roll, RollingText, Section, Select, Text } from '../monstros/parts';
import { fantasyCast, ordinary } from '../monstros/cast-fantasy';
import type { EditorProps, MonsterSystem } from '../monstros/system';
import { ECLIPSE_THEMES } from '../monstros/themes';
import { useFields } from '../monstros/use-fields';
import { challenge, modifier, signed } from './book';
import {
  attackCounts,
  blankMonster,
  difficulty,
  drawEncounter,
  estimateRating,
  experienceOf,
  fromEclipse,
  generateMonster,
  GRADES,
  KIND_IDS,
  kindOf,
  legendaryAbilities,
  randomName,
  ratingOf,
  RATINGS,
  readMonster,
  READY,
  readyAbility,
  rebuild,
  ROLES,
  SCORE_LABELS,
  SIZES,
  WHENS,
  withCounts,
  writeMonster,
  type Monster,
  type MonsterAbility,
  type MonsterAttack,
  type When,
  minus,
} from './monster';

// ---------- A ficha ----------

/** "Furtividade +6, Percepção +2": cada um rola ao toque. */
function Checks({ label, text }: { label: string; text: string }) {
  if (!text) return null;
  return (
    <p>
      <b>{label}</b>{' '}
      {text.split(/,\s*/).map((one, index) => {
        const [, name, bonus] = /^(.*?)\s*([+−-]\d+)$/.exec(one) ?? [];
        return (
          <span key={one}>
            {index > 0 && ', '}
            {name && bonus ? (
              <Roll what={name} dice={`1d20${minus(bonus)}`}>
                {one}
              </Roll>
            ) : (
              one
            )}
          </span>
        );
      })}
    </p>
  );
}
const Line = ({ label, text }: { label: string; text: string }) =>
  text ? (
    <p>
      <b>{label}</b> {text}
    </p>
  ) : null;

function Ability({ ability }: { ability: MonsterAbility }) {
  const { name, text, damage, roll, uses } = ability;
  return (
    <p className="golpe">
      {name !== 'Característica' && (
        <>
          <b>{name}</b>
          {uses && ` (${uses} ${uses === 1 ? 'uso' : 'usos'})`}.{' '}
        </>
      )}
      {roll && (
        <>
          <Roll what={name} dice={roll}>
            {roll}
          </Roll>{' '}
        </>
      )}
      <RollingText what={name} text={text} />
      {damage && !text.includes(damage) && (
        <>
          {' '}
          <Roll what={`${name}, dano`} dice={damage}>
            {damage}
          </Roll>
        </>
      )}
    </p>
  );
}
function Attack({ attack }: { attack: MonsterAttack }) {
  const { name, bonus, damage, type, reach, effect, notes } = attack;
  const tail = effect.replace(/\.$/, '');
  return (
    <p className="golpe">
      <b>{name}</b>.{' '}
      <Roll what={name} dice={`1d20${minus(bonus)}`}>
        {bonus}
      </Roll>{' '}
      para acertar{reach && `, ${reach}`}.{' '}
      {damage && (
        <>
          <Roll what={`${name}, dano`} dice={damage}>
            {damage}
          </Roll>
          {type && ` ${type}`}.{' '}
        </>
      )}
      {tail && (
        <RollingText what={name} text={`${tail.charAt(0).toUpperCase()}${tail.slice(1)}.`} />
      )}
      {notes && <RollingText what={name} text={notes} />}
    </p>
  );
}

function Sheet({ creature }: { creature: Creature }) {
  const monster = readMonster(creature);
  const abilities = (when: When) =>
    monster.abilities
      .filter((ability) => ability.when === when)
      .map((ability) => <Ability key={ability.id} ability={ability} />);
  const actions = monster.abilities.filter(({ when }) => when === 'acao');
  const group = (title: string, when: When, about?: string) => {
    const list = abilities(when);
    return (
      list.length > 0 && (
        <>
          <h3 className="fc">{title}</h3>
          {about && <p className="dim mb-2">{about}</p>}
          {list}
        </>
      )
    );
  };
  const multiple = actions.find(({ name }) => name === 'Ataques Múltiplos');
  return (
    <>
      <hr />
      <Line label="Classe de Armadura" text={monster.ca} />
      <p>
        <b>Pontos de Vida</b> {creature.hp}
        {monster.hitDice && (
          <>
            {' '}
            (
            <Roll what={`PV de ${creature.name}`} dice={monster.hitDice}>
              {monster.hitDice}
            </Roll>
            )
          </>
        )}
      </p>
      <Line label="Deslocamento" text={monster.speed} />
      <hr />
      <div className="seis">
        {SCORE_LABELS.map((label, index) => {
          const score = Number(monster.scores[index]) || 10;
          const bonus = signed(modifier(score));
          return (
            <Roll key={label} what={label} dice={`1d20${minus(bonus)}`}>
              <b className="fc ac text-[.88rem]">{label}</b>
              <br />
              <b>{score}</b> <span className="dim">{bonus}</span>
            </Roll>
          );
        })}
      </div>
      <hr />
      <Checks label="Resistências" text={monster.saves} />
      <Checks label="Perícias" text={monster.skills} />
      <Line label="Vulnerável a" text={monster.vulnerable} />
      <Line label="Resistente a" text={monster.resistant} />
      <Line label="Imune a" text={monster.immune} />
      <Line label="Imune a condições" text={monster.conditionImmune} />
      <Line label="Sentidos" text={monster.senses} />
      <Line label="Idiomas" text={monster.languages} />
      <p>
        <b>Desafio</b> {challenge(monster.cr)} ({experienceOf(monster.cr).toLocaleString('pt-BR')}{' '}
        XP)
      </p>
      {monster.others.map(({ label, value }) => (
        <Line key={label} label={label} text={value} />
      ))}
      <hr />
      {abilities('passiva')}
      {monster.spells && (
        <p className="golpe whitespace-pre-line">
          <b>Magias.</b> {monster.dc && !monster.spells.includes('CD') && `CD ${monster.dc}. `}
          {monster.spells}
        </p>
      )}
      {(monster.attacks.length > 0 || actions.length > 0) && <h3 className="fc">Ações</h3>}
      {multiple && <Ability ability={multiple} />}
      {monster.attacks.map((attack) => (
        <Attack key={attack.id} attack={attack} />
      ))}
      {actions
        .filter((ability) => ability !== multiple)
        .map((ability) => (
          <Ability key={ability.id} ability={ability} />
        ))}
      {group('Ações bônus', 'bonus')}
      {group('Reações', 'reacao')}
      {group(
        'Ações lendárias',
        'lendaria',
        '3 por rodada, uma por vez, no fim do turno dos outros. Voltam no começo do turno dele.',
      )}
      {monster.notes && (
        <>
          <hr />
          <p className="dim whitespace-pre-line italic">{monster.notes.replaceAll('**', '')}</p>
        </>
      )}
    </>
  );
}

// ---------- O editor ----------

function Editor({ creature, onChange, say, extra }: EditorProps) {
  const [monster, put] = useFields(creature, readMonster, writeMonster, onChange);
  const set = (changes: Partial<Monster>) =>
    put(Object.keys(changes).join(), { ...monster, ...changes });
  const redo = (cr: number, role: string, message: string) => {
    put('', rebuild(monster, cr, role));
    say(message);
  };
  const counts = attackCounts(monster);
  const suggested = monster.role ? estimateRating(monster) : null;
  const room = monster.attacks.length + monster.abilities.length < CREATURE_ATTACK_LIMIT;
  const setAttack = (index: number, changes: Partial<MonsterAttack>) =>
    put(`golpe${index}${Object.keys(changes).join()}`, {
      ...monster,
      attacks: monster.attacks.map((one, at) => (at === index ? { ...one, ...changes } : one)),
    });
  const setAbility = (index: number, changes: Partial<MonsterAbility>) =>
    put(`habilidade${index}${Object.keys(changes).join()}`, {
      ...monster,
      abilities: monster.abilities.map((one, at) => (at === index ? { ...one, ...changes } : one)),
    });
  const addAbilities = (...added: MonsterAbility[]) =>
    put('', {
      ...monster,
      abilities: [
        ...monster.abilities,
        ...added.map((ability) => ({ ...ability, id: crypto.randomUUID() })),
      ],
    });
  type TextKey = {
    [K in keyof Monster]: Monster[K] extends string ? K : never;
  }[keyof Monster] &
    string;
  const text = (key: TextKey, label: string, placeholder = '', maxLength = 400) => (
    <Text
      label={label}
      placeholder={placeholder}
      maxLength={maxLength}
      value={monster[key]}
      onChange={(value) => set({ [key]: value })}
    />
  );
  const number = (key: TextKey, label: string) => (
    <Text
      label={label}
      center
      maxLength={60}
      value={monster[key]}
      onChange={(value) => set({ [key]: value })}
    />
  );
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
            label="Nível de Desafio"
            value={monster.cr}
            options={RATINGS.map((one) => [one, `ND ${challenge(one)}`])}
            onChange={(value) => {
              // Um monstro do livro não tem papel: os números dele não se refazem sozinhos.
              if (monster.role) redo(Number(value), monster.role, 'Números refeitos para o ND');
              else set({ cr: Number(value) });
            }}
          />
          <Select
            label="Tamanho"
            value={monster.size}
            options={SIZES.map((one) => [one, one])}
            onChange={(size) => set({ size })}
          />
          <Select
            label="Tipo"
            className="col-span-2 sm:col-span-1"
            value={monster.kind}
            options={KIND_IDS.map((one) => [one, one])}
            onChange={(kind) => set({ kind })}
          />
          <Select
            label="Papel"
            className="col-span-2 sm:col-span-1"
            value={monster.role}
            options={[
              ...(monster.role ? [] : [['', 'Números próprios'] as const]),
              ...ROLES.map(({ id, name }) => [id, name] as const),
            ]}
            onChange={(role) => redo(monster.cr, role, 'Números refeitos para o papel')}
          />
          {text('alignment', 'Alinhamento', 'neutro', 30)}
          {text('group', 'Grupo ou campanha', '', 100)}
        </div>
        {suggested !== null && suggested !== monster.cr && (
          <p className="dim mt-3">
            Pelos números, parece ND <b className="ac">{challenge(suggested)}</b>.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="b s"
            onClick={() => redo(monster.cr, monster.role || 'equilibrado', 'Números no lugar')}
          >
            Refazer números
          </button>
          {extra}
        </div>
      </Section>

      <Section title="Números">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {SCORE_LABELS.map((label, index) => (
            <Text
              key={label}
              label={label}
              center
              maxLength={2}
              value={monster.scores[index] ?? ''}
              onChange={(value) =>
                put(label, {
                  ...monster,
                  scores: monster.scores.map((one, at) => (at === index ? value : one)),
                })
              }
            />
          ))}
          {number('hp', 'PV')}
          {number('hitDice', 'Dados de vida')}
          {number('dc', 'CD')}
          {number('initiative', 'Iniciativa')}
          <Text
            label="CA"
            className="col-span-2"
            placeholder="15 (couro, escudo)"
            maxLength={60}
            value={monster.ca}
            onChange={(ca) => set({ ca })}
          />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {text('saves', 'Resistências', 'DES +5, SAB +3')}
          {text('skills', 'Perícias', 'Furtividade +6')}
          {text('speed', 'Deslocamento', '9 m, voo 12 m', 60)}
          {text('senses', 'Sentidos', 'visão no escuro 18 m')}
          {text('languages', 'Idiomas')}
          {text('vulnerable', 'Vulnerável a')}
          {text('resistant', 'Resistente a')}
          {text('immune', 'Imune a')}
          {text('conditionImmune', 'Imune a condições')}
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
              onChange={(name) => {
                const attacks = monster.attacks.map((one, at) =>
                  at === index ? { ...one, name } : one,
                );
                put(`golpe${index}name`, withCounts({ ...monster, attacks }, counts));
              }}
            />
            <Order
              items={monster.attacks}
              index={index}
              onChange={(attacks) => {
                const kept = attacks.map((one) => counts[monster.attacks.indexOf(one)] ?? 0);
                put('', withCounts({ ...monster, attacks }, kept));
              }}
            />
            <Text
              label="Bônus"
              className="col-span-2 sm:col-span-1"
              center
              maxLength={5}
              value={attack.bonus}
              onChange={(bonus) => setAttack(index, { bonus })}
            />
            <Text
              label="Dano"
              className="col-span-2"
              placeholder="2d6+3"
              maxLength={60}
              value={attack.damage}
              onChange={(damage) => setAttack(index, { damage })}
            />
            <Select
              label="Por rodada"
              className="col-span-2 sm:col-span-1"
              value={counts[index] ?? 0}
              options={[0, 1, 2, 3, 4, 5].map((one) => [one, String(one)])}
              onChange={(value) =>
                put(
                  '',
                  withCounts(
                    monster,
                    counts.map((one, at) => (at === index ? Number(value) : one)),
                  ),
                )
              }
            />
            {attack.notes !== undefined ? (
              <Area
                label="Texto"
                className="col-span-6"
                maxLength={1000}
                value={attack.notes}
                onChange={(notes) => setAttack(index, { notes })}
              />
            ) : (
              <>
                <Text
                  label="Tipo"
                  className="col-span-3 sm:col-span-1"
                  maxLength={60}
                  value={attack.type}
                  onChange={(type) => setAttack(index, { type })}
                />
                <Text
                  label="Alcance"
                  className="col-span-3 sm:col-span-1"
                  placeholder="1,5 m"
                  maxLength={40}
                  value={attack.reach}
                  onChange={(reach) => setAttack(index, { reach })}
                />
                <Text
                  label="Efeito a mais"
                  className="col-span-6"
                  maxLength={600}
                  value={attack.effect}
                  onChange={(effect) => setAttack(index, { effect })}
                />
              </>
            )}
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
                  name: `Ataque ${monster.attacks.length + 1}`,
                  bonus: monster.attacks[0]?.bonus ?? '+3',
                  damage: monster.attacks[0]?.damage ?? '1d6+1',
                  type: 'cortante',
                  reach: '1,5 m',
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
              onChange={(next) => setAbility(index, { text: next })}
            />
          </div>
        ))}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="b s"
            disabled={!room}
            onClick={() => addAbilities({ id: '', name: '', when: 'passiva', text: '' })}
          >
            Escrever uma
          </button>
          <button
            type="button"
            className="b s"
            disabled={
              !room ||
              monster.abilities.length > CREATURE_ATTACK_LIMIT - 8 ||
              monster.abilities.some(({ when }) => when === 'lendaria')
            }
            onClick={() => addAbilities(...legendaryAbilities(monster))}
          >
            Ações lendárias
          </button>
          <Field label="" className="flex-[1_1_220px]">
            <select
              aria-label="Pegar uma pronta"
              value=""
              disabled={!room}
              onChange={(event) => addAbilities(readyAbility(event.target.value, monster))}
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
          </Field>
        </div>
      </Section>

      <Section title="Textos">
        <div className="grid gap-3">
          <Area label="Magias" value={monster.spells} onChange={(spells) => set({ spells })} />
          <Area
            label="História, aparece na ficha"
            value={monster.notes}
            onChange={(notes) => set({ notes })}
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

// ---------- O jogo ----------

export const dndMonsters = (template: SystemTemplate | undefined): MonsterSystem => ({
  id: 'dnd',
  label: 'D&D 5E',
  themes: ECLIPSE_THEMES,
  credits:
    'Os prontos vêm do System Reference Document 5.1 ("SRD 5.1"), da Wizards of the Coast LLC, disponível em dnd.wizards.com/resources/systems-reference-document, sob a licença Creative Commons Atribuição 4.0 (creativecommons.org/licenses/by/4.0/legalcode), traduzidos e resumidos com outras palavras. Os números do gerador são da casa. Interface: Eclipse. Ícones: game-icons.net, CC BY 3.0. Ferramenta de fãs, sem ligação com a Wizards.',
  about:
    'Os números seguem o Nível de Desafio e o papel que você escolher. Depois dá para mudar tudo.',
  levelLabel: 'Desafio',
  levels: RATINGS.map((one) => [one, `ND ${challenge(one)}`]),
  kinds: [
    ['Aberração', 'aberracao'],
    ['Besta', 'besta'],
    ['Celestial', 'celestial'],
    ['Constructo', 'constructo'],
    ['Dragão', 'dragao'],
    ['Elemental', 'elemental'],
    ['Fada', 'fada'],
    ['Gigante', 'gigante'],
    ['Gosma', 'gosma'],
    ['Humanoide', 'humanoide'],
    ['Ínfero', 'infero'],
    ['Monstruosidade', 'hidra'],
    ['Morto-vivo', 'mortoVivo'],
    ['Planta', 'planta'],
  ],
  roles: ROLES,
  levelOf: ratingOf,
  kindOf,
  badge: (cr) => `ND ${challenge(cr)}`,
  summary: (creature) => {
    const ca = creature.stats.find(({ label }) => label === 'CA')?.value;
    return `CA ${/^\d+/.exec(ca ?? '')?.[0] ?? '—'}, ${creature.hp} PV`;
  },
  heading: (creature) => ({
    subtitle: creature.kind ?? kindOf(creature),
    tags: [`ND ${challenge(ratingOf(creature))}`],
  }),
  Sheet,
  Editor,
  randomName,
  generate: (wish) => writeMonster(generateMonster(wish)),
  blank: (wish) => writeMonster(blankMonster(wish)),
  fromEclipse,
  people: {
    cast: fantasyCast({
      charm: 'Persuasão',
      thief: 'Prestidigitação',
      craft: 'Investigação',
      lore: 'História',
      perform: 'Atuação',
    }),
    kind: 'Humanoide',
    levels: [0.125, 1, 4],
    make: (wish, random, story) => {
      const monster = generateMonster(wish, random);
      return writeMonster({
        ...monster,
        alignment: 'qualquer alinhamento',
        abilities: ordinary(monster.abilities, wish.level),
        notes: story,
      });
    },
  },
  encounter: {
    level: true,
    grades: GRADES,
    startGrade: 'Médio',
    weight: experienceOf,
    describe: (total, { players, level }, count) => {
      const { name, counted, deadly } = difficulty(total, players, level, count);
      const xp = (value: number) => value.toLocaleString('pt-BR');
      return {
        name,
        text: `${xp(total)} XP, conta como ${xp(counted)}. Mortal a partir de ${xp(deadly)}.`,
      };
    },
    draw: (pool, grade, { players, level }) =>
      drawEncounter(pool, { grade, players, level }).map(({ one, count }) => ({
        creature: one.creature,
        count,
      })),
  },
  tableLevel: (sheets) => {
    const levels = sheets.map(({ values }) => Number(values.nivel) || 1);
    const average = levels.reduce((sum, one) => sum + one, 0) / Math.max(1, levels.length);
    return Math.max(1, Math.min(20, Math.round(average)));
  },
  initiativeDice: (creature) =>
    creature.initiative ? `1d20${minus(creature.initiative)}` : '1d20',
  template,
});
