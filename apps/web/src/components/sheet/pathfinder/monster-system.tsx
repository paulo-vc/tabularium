import { CREATURE_ATTACK_LIMIT, type Creature, type SystemTemplate } from '@tabula/domain';
import { Area, Field, Order, Roll, RollingText, Section, Select, Text } from '../monstros/parts';
import { fantasyCast, ordinary } from '../monstros/cast-fantasy';
import type { EditorProps, MonsterSystem } from '../monstros/system';
import { ECLIPSE_THEMES } from '../monstros/themes';
import { useFields } from '../monstros/use-fields';
import {
  adjustCreature,
  budget,
  creatureLevel,
  creatureTraits,
  creatureXp,
  drawEncounter,
  shiftText,
  threatOf,
  THREATS,
} from './encounter';
import {
  ATTRIBUTE_LABELS,
  blankMonster,
  changeKind,
  generateMonster,
  KIND_IDS,
  kindOf,
  LEVELS,
  randomName,
  READY,
  readMonster,
  readyAbility,
  rebuild,
  ROLES,
  SIZES,
  WHENS,
  writeMonster,
  type KindId,
  type Monster,
  type MonsterAbility,
  type MonsterAttack,
  type When,
} from './monster';

const minus = (value: number | string) => String(value).replace('-', '−');
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const small = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const isKind = (text: string): text is KindId => KIND_IDS.some((one) => one === text);

// ---------- A ficha ----------

const ACTIONS: Record<When, readonly [string, string] | null> = {
  passiva: null,
  especial: null,
  '1': ['◆', '1 ação'],
  '2': ['◆◆', '2 ações'],
  '3': ['◆◆◆', '3 ações'],
  livre: ['◇', 'ação livre'],
  reacao: ['⤾', 'reação'],
};
function Actions({ when }: { when: When }) {
  const cost = ACTIONS[when];
  return (
    cost && (
      <span className="ac" role="img" title={cost[1]} aria-label={cost[1]}>
        {' '}
        {cost[0]}
      </span>
    )
  );
}
/** "+9" vira um botão que rola 1d20+9. Um texto sem número fica como está. */
function Check({ what, label, value }: { what: string; label?: string; value: string }) {
  const bonus = /^[+−-]?\d+/.exec(value.trim())?.[0];
  const shown = [label, value.trim()].filter(Boolean).join(' ');
  if (!bonus) return shown;
  const number = Number(bonus.replace('−', '-').replace('+', ''));
  return (
    <Roll what={what} dice={`1d20${number < 0 ? number : `+${number}`}`}>
      {shown}
    </Roll>
  );
}
function Sheet({ creature }: { creature: Creature }) {
  const monster = readMonster(creature);
  const { stats } = monster;
  const skills = monster.skills
    .split(',')
    .map((one) => one.trim())
    .filter(Boolean);
  const defenses = ['Imunidades', 'Resistências', 'Fraquezas'].filter((label) =>
    stats[label]?.trim(),
  );
  return (
    <>
      <hr />
      <p>
        <b>Percepção</b> <Check what="Percepção" value={stats.Percepção ?? ''} />
        {monster.senses && `; ${monster.senses}`}
      </p>
      {monster.languages && (
        <p>
          <b>Idiomas</b> {monster.languages}
        </p>
      )}
      {skills.length > 0 && (
        <p>
          <b>Perícias</b>{' '}
          {skills.map((skill, index) => {
            const [, name = skill, bonus = ''] = /^(.*?)\s*([+−-]\d+.*)$/.exec(skill) ?? [];
            return (
              <span key={skill}>
                {index > 0 && ', '}
                <Check what={name} label={name} value={bonus} />
              </span>
            );
          })}
        </p>
      )}
      <p>
        {ATTRIBUTE_LABELS.filter((label) => stats[label]).map((label, index) => (
          <span key={label}>
            {index > 0 && ', '}
            <b>{label.charAt(0) + label.slice(1).toLowerCase()}</b> {stats[label]}
          </span>
        ))}
      </p>
      <hr />
      <p>
        <b>CA</b> {stats.CA}; <Check what="Fortitude" label="Fort" value={stats.Fortitude ?? ''} />{' '}
        <Check what="Reflexos" label="Ref" value={stats.Reflexos ?? ''} />{' '}
        <Check what="Vontade" label="Von" value={stats.Vontade ?? ''} />
      </p>
      <p>
        <b>PV</b> {creature.hp}
        {defenses.map((label) => `; ${label} ${stats[label] ?? ''}`)}
      </p>
      {monster.others.map(({ label, value }) => (
        <p key={label}>
          <b>{label}</b> {value}
        </p>
      ))}
      <hr />
      {stats.Deslocamento && (
        <p>
          <b>Deslocamento</b> {stats.Deslocamento}
        </p>
      )}
      {monster.attacks.map((attack) => (
        <Attack key={attack.id} attack={attack} />
      ))}
      {monster.abilities.map((ability) => (
        <p key={ability.id} className="golpe">
          <b>{ability.name || 'Habilidade'}</b>
          <Actions when={ability.when} />
          {ability.uses && ` (${ability.uses} ${ability.uses === 1 ? 'uso' : 'usos'})`}
          {'. '}
          {ability.roll && (
            <>
              <Roll what={ability.name} dice={ability.roll}>
                {ability.roll}
              </Roll>{' '}
            </>
          )}
          <RollingText what={ability.name} text={ability.text} />
          {ability.damage && !ability.text.includes(ability.damage) && (
            <>
              {' '}
              <Roll what={`${ability.name}, dano`} dice={ability.damage}>
                {ability.damage}
              </Roll>
            </>
          )}
        </p>
      ))}
      {monster.spells && (
        <p className="golpe">
          <b>Magias</b> {monster.spells}
        </p>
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
function Attack({ attack }: { attack: MonsterAttack }) {
  const traits = [attack.traits, attack.reach && `alcance ${attack.reach}`]
    .filter(Boolean)
    .join(', ');
  return (
    <p className="golpe">
      <b>{attack.notes !== undefined ? 'Golpe' : attack.far ? 'À distância' : 'Corpo a corpo'}</b>
      <Actions when="1" /> {small(attack.name)} <Check what={attack.name} value={attack.bonus} />
      {traits && ` (${traits})`}
      {attack.damage && (
        <>
          , <b>Dano</b>{' '}
          <Roll what={`${attack.name}, dano`} dice={attack.damage}>
            {attack.damage}
          </Roll>
        </>
      )}
      {attack.type && ` ${attack.type}`}
      {attack.effect && `, mais ${attack.effect}`}
      {attack.notes && `. ${attack.notes}`}
    </p>
  );
}

// ---------- O editor ----------

const SAVES = ['Fortitude', 'Reflexos', 'Vontade', 'Percepção'] as const;
const NEW_ATTACK = { far: false, reach: '', type: 'cortante', traits: '', effect: '' } as const;

function Editor({ creature, onChange, say, extra }: EditorProps) {
  const [monster, put] = useFields(creature, readMonster, writeMonster, onChange);
  const set = (changes: Partial<Monster>) =>
    put(Object.keys(changes).join(), { ...monster, ...changes });
  const redo = (level: number, role: string, message: string) => {
    put('', rebuild(monster, level, role));
    say(message);
  };
  const stat = (label: string, name = label, center = true, placeholder = '') => (
    <Text
      key={label}
      label={name}
      center={center}
      value={monster.stats[label] ?? ''}
      maxLength={400}
      placeholder={placeholder}
      onChange={(value) => put(label, { ...monster, stats: { ...monster.stats, [label]: value } })}
    />
  );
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
  /** O bônus muda também o 2º e o 3º ataque de um texto que veio do livro. */
  const setBonus = (index: number, attack: MonsterAttack, bonus: string) => {
    const by = Number(bonus.replace('−', '-')) - Number(attack.bonus.replace('−', '-'));
    setAttack(index, {
      bonus,
      ...(attack.notes !== undefined &&
        Number.isInteger(by) && { notes: shiftText(attack.notes, by) }),
    });
  };
  const room = monster.attacks.length + monster.abilities.length < CREATURE_ATTACK_LIMIT;
  const addAbility = (ability: MonsterAbility) =>
    put('', {
      ...monster,
      abilities: [...monster.abilities, { ...ability, id: crypto.randomUUID() }],
    });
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
            label="Nível"
            value={monster.level}
            options={LEVELS.map((one) => [one, `Nível ${minus(one)}`])}
            onChange={(value) => {
              // Um monstro do livro não tem papel: os números dele não se refazem sozinhos.
              if (monster.role) redo(Number(value), monster.role, 'Números refeitos para o nível');
              else set({ level: Number(value) });
            }}
          />
          <Select
            label="Tamanho"
            value={monster.size}
            options={[...new Set([...SIZES, monster.size])].map((one) => [one, one])}
            onChange={(size) => set({ size })}
          />
          <Select
            label="Tipo"
            className="col-span-2 sm:col-span-1"
            value={monster.kind}
            options={KIND_IDS.map((one) => [one, one])}
            onChange={(kind) => isKind(kind) && put('', changeKind(monster, kind))}
          />
          <Select
            label="Papel"
            className="col-span-2 sm:col-span-1"
            value={monster.role}
            options={[
              ...(monster.role ? [] : [['', 'Números próprios'] as const]),
              ...ROLES.map(({ id, name }) => [id, name] as const),
            ]}
            onChange={(role) => redo(monster.level, role, 'Números refeitos para o papel')}
          />
          <Text
            label="Traços"
            className="col-span-2"
            maxLength={400}
            value={monster.traits}
            onChange={(traits) => set({ traits })}
          />
          <Text
            label="Grupo ou campanha"
            className="col-span-2"
            maxLength={100}
            value={monster.group}
            onChange={(group) => set({ group })}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="b s"
            onClick={() => redo(monster.level, monster.role || 'equilibrado', 'Números no lugar')}
          >
            Refazer números
          </button>
          {extra}
        </div>
      </Section>

      <Section title="Números">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {ATTRIBUTE_LABELS.map((label) => stat(label))}
          {stat('CA')}
          <Text label="PV" center value={monster.hp} onChange={(hp) => set({ hp })} />
          <Text label="CD" center value={monster.dc} onChange={(dc) => set({ dc })} />
          {SAVES.map((label) => stat(label))}
          <Text
            label="Iniciativa"
            center
            value={monster.initiative}
            onChange={(initiative) => set({ initiative })}
          />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Text
            label="Perícias"
            placeholder="Furtividade +6"
            maxLength={400}
            value={monster.skills}
            onChange={(skills) => set({ skills })}
          />
          {stat('Deslocamento', 'Deslocamento', false, '9 m, voo 12 m')}
          <Text
            label="Sentidos"
            maxLength={400}
            value={monster.senses}
            onChange={(senses) => set({ senses })}
          />
          <Text
            label="Idiomas"
            maxLength={400}
            value={monster.languages}
            onChange={(languages) => set({ languages })}
          />
          {stat('Imunidades', 'Imune a dano e condições', false)}
          {stat('Resistências', 'Resistências a dano', false)}
          {stat('Fraquezas', 'Fraquezas', false)}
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
              label="Bônus"
              className="col-span-2 sm:col-span-1"
              center
              maxLength={5}
              value={attack.bonus}
              onChange={(bonus) => setBonus(index, attack, bonus)}
            />
            <Text
              label="Dano"
              className="col-span-2"
              placeholder="2d6+3"
              maxLength={60}
              value={attack.damage}
              onChange={(damage) => setAttack(index, { damage })}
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
                  className="col-span-2 sm:col-span-1"
                  maxLength={60}
                  value={attack.type}
                  onChange={(type) => setAttack(index, { type })}
                />
                <Text
                  label="Alcance"
                  className="col-span-3 sm:col-span-2"
                  placeholder="1,5 m"
                  maxLength={40}
                  value={attack.reach}
                  onChange={(reach) => setAttack(index, { reach })}
                />
                <Select
                  label="Distância"
                  className="col-span-3 sm:col-span-2"
                  value={attack.far ? 'longe' : 'perto'}
                  options={[
                    ['perto', 'Corpo a corpo'],
                    ['longe', 'À distância'],
                  ]}
                  onChange={(value) => setAttack(index, { far: value === 'longe' })}
                />
                <Text
                  label="Traços"
                  className="col-span-6 sm:col-span-4"
                  placeholder="ágil, acuidade"
                  maxLength={120}
                  value={attack.traits}
                  onChange={(traits) => setAttack(index, { traits })}
                />
                <Text
                  label="Efeito a mais"
                  className="col-span-6"
                  placeholder="Agarrar"
                  maxLength={300}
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
                  ...NEW_ATTACK,
                  id: crypto.randomUUID(),
                  name: 'Ataque',
                  bonus: monster.attacks[0]?.bonus ?? '+3',
                  damage: monster.attacks[0]?.damage ?? '1d6+1',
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
              className="col-span-3"
              value={ability.when}
              options={WHENS}
              onChange={(value) => {
                const when = WHENS.find(([id]) => id === value)?.[0];
                if (when) setAbility(index, { when });
              }}
            />
            <Text
              label="Dano para rolar"
              className="col-span-3"
              maxLength={60}
              value={ability.damage}
              onChange={(damage) => setAbility(index, { damage })}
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
            onClick={() => addAbility({ id: '', name: '', when: 'passiva', text: '', damage: '' })}
          >
            Escrever uma
          </button>
          <Field label="" className="flex-[1_1_220px]">
            <select
              aria-label="Pegar uma pronta"
              value=""
              disabled={!room}
              onChange={(event) => addAbility(readyAbility(event.target.value, monster))}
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

// ---------- Arquivos da Eclipse ----------

const ECLIPSE_ROLES: Record<string, string> = {
  equi: 'equilibrado',
  agil: 'furtivo',
  atira: 'atirador',
  mago: 'conjurador',
};
/** Lê um monstro de "Pathfinder 2E" salvo na ficha da Eclipse. */
export function fromEclipse(raw: unknown): Creature | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const from = raw as Record<string, unknown>;
  if (from.sis !== 'pf') return null;
  const text = (source: Record<string, unknown>, key: string) => {
    const value = source[key];
    return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  };
  const items = (key: string) =>
    (Array.isArray(from[key]) ? from[key] : []).filter(
      (one): one is Record<string, unknown> => typeof one === 'object' && one !== null,
    );
  const bonus = (value: string) => (/^\d/.test(value) ? `+${value}` : value);
  const tipo = text(from, 'tipo');
  const kind = isKind(tipo) ? tipo : 'Monstruosidade';
  const role = text(from, 'fn');
  const attributes = Array.isArray(from.ab) ? (from.ab as unknown[]) : [];
  const withNote = (value: string, note: string) => [value, note && `(${note})`].join(' ').trim();
  const base = blankMonster({
    id: 'eclipse',
    level: Math.max(-1, Math.min(24, Math.trunc(Number(from.nv)) || 0)),
    kind,
    role: ECLIPSE_ROLES[role] ?? (ROLES.some(({ id }) => id === role) ? role : ''),
    name: text(from, 'n').slice(0, 100),
  });
  const size = text(from, 'tam') || base.size;
  return writeMonster({
    ...base,
    size: size === 'Miúdo' ? 'Minúsculo' : size,
    traits: text(from, 'tr') || base.traits,
    group: text(from, 'grupo'),
    hp: text(from, 'pv') || base.hp,
    initiative: bonus(text(from, 'per')),
    stats: {
      ...base.stats,
      CA: withNote(text(from, 'ca'), text(from, 'caX')),
      Fortitude: text(from, 'fort'),
      Reflexos: text(from, 'ref'),
      Vontade: text(from, 'von'),
      Percepção: text(from, 'per'),
      Deslocamento: text(from, 'de'),
      Imunidades: [text(from, 'im'), text(from, 'ic')].filter(Boolean).join(', '),
      Resistências: text(from, 'rd'),
      Fraquezas: text(from, 'vu'),
      ...Object.fromEntries(
        ATTRIBUTE_LABELS.map((label, index) => [label, String(Number(attributes[index]) || 0)]),
      ),
    },
    senses: text(from, 'se'),
    languages: text(from, 'lg'),
    skills: text(from, 'sk'),
    dc: text(from, 'cd'),
    spells: text(from, 'mag'),
    notes: [text(from, 'pvX') && `PV: ${text(from, 'pvX')}`, text(from, 'lore')]
      .filter(Boolean)
      .join('\n\n'),
    secret: text(from, 'nota'),
    attacks: items('atk').map((attack, index) => {
      const reach = text(attack, 'r');
      return {
        id: `golpe-${index + 1}`,
        name: text(attack, 'n').slice(0, 100),
        bonus: bonus(text(attack, 'b')),
        damage: text(attack, 'f'),
        // A Eclipse só guarda o alcance: acima de 6 m, é de longe.
        far: (Number.parseFloat(reach.replace(',', '.')) || 0) > 6,
        reach: reach === '1,5 m' ? '' : reach,
        type: text(attack, 't').replace(/\./g, ''),
        traits: text(attack, 'tr')
          .replace(/\./g, '')
          .split(',')
          .map((trait) => trait.trim())
          .filter((trait) => trait && !trait.startsWith('alcance'))
          .join(', '),
        effect: text(attack, 'x'),
      };
    }),
    abilities: items('hab').map((ability, index) => {
      const cost = text(ability, 'ac');
      const when = text(ability, 'k');
      return {
        id: `habilidade-${index + 1}`,
        name: text(ability, 'n').slice(0, 100),
        when:
          when === 'passiva' || when === 'reacao'
            ? when
            : cost === '0'
              ? 'livre'
              : cost === '2' || cost === '3'
                ? cost
                : '1',
        text: text(ability, 'x').slice(0, 980),
        damage: '',
      };
    }),
  });
}

// ---------- O jogo ----------

const NAMES: Record<string, string> = {
  Vazio: 'Sem perigo',
  Baixa: 'Baixo',
  Moderada: 'Moderado',
  Severa: 'Severo',
  Extrema: 'Extremo',
  'Além da extrema': 'Além do extremo',
};
const grade = (name: string) => NAMES[name] ?? name;

export const pathfinderMonsters = (template: SystemTemplate | undefined): MonsterSystem => ({
  id: 'pathfinder',
  label: 'Pathfinder 2E',
  themes: ECLIPSE_THEMES,
  credits:
    'Os prontos usam os números do Pathfinder Monster Core, e o gerador, as tabelas do GM Core, os dois da Paizo Inc., material aberto sob a licença ORC (Biblioteca do Congresso dos EUA, TX 9-307-067, disponível em paizo.com/orclicense e azoralaw.com/orclicense). Nomes traduzidos e textos resumidos com outras palavras. O conteúdo licenciado segue sob a ORC, sem garantia. Interface: Eclipse. Ícones: game-icons.net, CC BY 3.0. Ferramenta de fãs, sem ligação com a editora.',
  about:
    'Os números seguem a tabela de criaturas do GM Core para o nível e o papel que você escolher. Depois dá para mudar tudo.',
  levelLabel: 'Nível',
  levels: LEVELS.map((one) => [one, `Nível ${minus(one)}`]),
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
  levelOf: creatureLevel,
  kindOf,
  badge: (level) => `Nível ${minus(level)}`,
  summary: (creature) =>
    `CA ${creature.stats.find(({ label }) => label === 'CA')?.value ?? '—'}, ${creature.hp} PV`,
  heading: (creature) => ({
    subtitle: `Criatura ${minus(creatureLevel(creature))}`,
    tags: [
      creature.kind?.split('·')[1]?.trim() ?? '',
      ...creatureTraits(creature).map(capital),
    ].filter(Boolean),
  }),
  Sheet,
  Editor,
  randomName: (kind) => randomName(isKind(kind) ? kind : ''),
  generate: ({ kind, ...wish }) =>
    writeMonster(generateMonster({ ...wish, kind: isKind(kind) ? kind : '' })),
  blank: ({ kind, ...wish }) =>
    writeMonster(blankMonster({ ...wish, kind: isKind(kind) ? kind : '' })),
  adjust: adjustCreature,
  fromEclipse,
  people: {
    cast: fantasyCast({
      charm: 'Diplomacia',
      thief: 'Ladinagem',
      craft: 'Manufatura',
      lore: 'Sociedade',
      perform: 'Performance',
    }),
    kind: 'Humanoide',
    levels: [0, 2, 5],
    make: ({ kind: _kind, ...wish }, random, story) => {
      const monster = generateMonster({ ...wish, kind: 'Humanoide' }, random);
      return writeMonster({
        ...monster,
        abilities: ordinary(monster.abilities, wish.level),
        notes: story,
      });
    },
  },
  encounter: {
    level: true,
    grades: THREATS.map(({ name }) => grade(name)),
    startGrade: 'Moderado',
    weight: (level, group) => creatureXp(level, group.level),
    describe: (total, { players }) => {
      const at = (id: string) =>
        THREATS.filter((one) => one.id === id).map((one) => budget(one, players))[0] ?? 0;
      return {
        name: grade(threatOf(total, players)),
        text: `${total} XP. Moderado até ${at('moderada')}, severo até ${at('severa')}, extremo até ${at('extrema')}.`,
      };
    },
    draw: (pool, wanted, group) =>
      drawEncounter(
        pool.map((one) => ({ ...one, traits: [one.kind] })),
        { ...group, threat: THREATS.find(({ name }) => grade(name) === wanted)?.name ?? '' },
      ).map(({ one, count }) => ({ creature: one.creature, count })),
  },
  tableLevel: (sheets) => {
    const levels = sheets.map(({ values }) => Number(values.nivel) || 1);
    return Math.max(
      1,
      Math.min(20, Math.round(levels.reduce((sum, one) => sum + one, 0) / levels.length)),
    );
  },
  initiativeDice: (creature) =>
    creature.initiative ? `1d20${creature.initiative.replace('−', '-')}` : '1d20',
  template,
});
