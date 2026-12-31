import { useState } from 'react';
import {
  ABILITIES,
  ABILITY_NAMES,
  ABILITY_SHORT,
  circle,
  RARITIES,
  SKILLS,
  type Ability,
  type ArmorKind,
  type Background,
  type Feat,
  type Feature,
  type Gear,
  type Homebrew,
  type OptionList,
  type OwnOption,
  type MagicItem,
  type Race,
  type Spell,
  type Subclass,
} from './book';
import { ClassEditor } from './ClassEditor';
import { useDnd } from './context';
import {
  EditorWindow,
  Features,
  keyOf,
  put,
  SavedContext,
  small,
  Toggle,
  toggled,
  Write,
} from './editor-parts';
import { SPELL_KINDS, Stroke, type SpellKind } from './icons';
import { IconButton, Labeled, NumberInput, Section, Select } from './parts';

/** O que quem joga cria: fica nesta ficha, ao lado do livro. */
type Kind = keyof Homebrew;
const KINDS: readonly (readonly [Kind, string, string])[] = [
  [
    'classes',
    'Classe',
    'Com dado de vida, perícias, magias, habilidades por nível e subclasse. A ficha faz as contas.',
  ],
  [
    'subclasses',
    'Subclasse',
    'Outro domínio, juramento, arquétipo: do seu livro ou inventado. Funciona igual às prontas.',
  ],
  ['races', 'Raça', 'Com atributos, perícias, traços e idiomas.'],
  ['spells', 'Magia', 'Entra na lista das classes que você marcar.'],
  ['feats', 'Talento', 'Aparece nas melhorias.'],
  ['gear', 'Equipamento', 'Arma, armadura ou objeto da loja.'],
  ['magic', 'Item mágico', 'Com raridade e sintonia.'],
  ['backgrounds', 'Antecedente', 'Com duas perícias.'],
  ['options', 'Opção de classe', 'Um estilo de luta, uma metamagia ou uma invocação.'],
];

export function Creations() {
  const { homebrew, open, setHomebrew, say, ask, library, character } = useDnd();
  const remove = async (kind: Kind, key: string, name: string) => {
    if (kind === 'classes' && character.levels.includes(key)) {
      say(`Este personagem é ${name}. Troque a classe antes de apagar`);
      return;
    }
    const yes = await ask({
      title: `Apagar ${name}?`,
      message: 'Se a ficha usa isso, ela perde o que ele dava.',
      confirm: 'Apagar',
      danger: true,
    });
    if (!yes) return;
    setHomebrew((now) => ({
      ...now,
      [kind]: (now[kind] as { id?: string; name: string }[]).filter((one) => keyOf(one) !== key),
    }));
    say(`${name} apagado`);
  };
  return (
    <>
      <p className="mb-4 max-w-[70ch]">
        O que você criar aqui fica guardado nesta ficha e vai junto quando você manda o arquivo dela
        para alguém. Tem o livro de uma subclasse, raça ou magia que não está aqui? Escreva com as
        suas palavras e ela passa a valer.
      </p>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {KINDS.map(([kind, title, text]) => (
          <Section key={kind} title={title}>
            <p className="dim">{text}</p>
            {homebrew[kind].map((one) => {
              const key = keyOf(one);
              return (
                <div key={key} className="row flex items-center py-1">
                  <b className="flex-1">
                    {one.name}
                    {'class' in one && ` (${library.className(one.class)})`}
                  </b>
                  <IconButton
                    icon="lapis"
                    label={`Editar ${one.name}`}
                    onClick={() => open(<Editor kind={kind} id={key} />)}
                  />
                  <IconButton
                    icon="lixo"
                    label={`Apagar ${one.name}`}
                    onClick={() => void remove(kind, key, one.name)}
                  />
                </div>
              );
            })}
            <button
              type="button"
              className="b mt-3"
              aria-label={`Criar ${title.toLowerCase()}`}
              onClick={() => open(<Editor kind={kind} />)}
            >
              Criar
            </button>
          </Section>
        ))}
      </div>
    </>
  );
}

/** O editor de cada tipo. Sem `id`, cria um novo. `classId` é a classe de quem abriu. */
export function Editor({
  kind,
  id,
  classId,
  list,
}: {
  kind: Kind;
  id?: string | undefined;
  classId?: string | undefined;
  list?: OptionList | undefined;
}) {
  const { homebrew } = useDnd();
  const find = <T extends { id?: string; name: string }>(all: readonly T[]) =>
    all.find((one) => keyOf(one) === id);
  switch (kind) {
    case 'classes':
      return <ClassEditor old={find(homebrew.classes)} />;
    case 'options':
      return <OptionEditor old={find(homebrew.options)} list={list} />;
    case 'subclasses':
      return <SubclassEditor old={find(homebrew.subclasses)} startClass={classId} />;
    case 'races':
      return <RaceEditor old={find(homebrew.races)} />;
    case 'spells':
      return <SpellEditor old={find(homebrew.spells)} startClass={classId} />;
    case 'gear':
      return <GearEditor old={find(homebrew.gear)} />;
    case 'magic':
      return <MagicEditor old={find(homebrew.magic)} />;
    case 'feats':
      return <FeatEditor old={find(homebrew.feats)} />;
    case 'backgrounds':
      return <BackgroundEditor old={find(homebrew.backgrounds)} />;
  }
}

const CREATE: Partial<Record<Kind, readonly [string, string]>> = {
  classes: ['Criar uma classe', 'Do zero ou a partir de uma pronta.'],
  subclasses: ['Criar a sua', 'Do seu livro ou inventada.'],
  races: ['Criar uma raça', 'Atributos, perícias e traços do seu jeito.'],
  backgrounds: ['Criar um antecedente', 'Com nome, perícias e história.'],
  feats: ['Criar um talento', 'Do seu livro ou inventado.'],
  options: ['Criar a sua', 'Uma opção nova para esta lista.'],
};
/** O cartão de criar, junto do que já dá para escolher. O que se cria já sai escolhido. */
export function CreateCard({
  kind,
  classId,
  list,
  onDone,
}: {
  kind: Kind;
  classId?: string;
  list?: OptionList;
  onDone: (id: string) => void;
}) {
  const { openOver } = useDnd();
  const [title, text] = CREATE[kind] ?? ['Criar', ''];
  return (
    <button
      type="button"
      className="opt criar"
      onClick={() =>
        openOver(
          <SavedContext value={onDone}>
            <Editor kind={kind} classId={classId} list={list} />
          </SavedContext>,
        )
      }
    >
      <span className="ac">
        <Stroke name="mais" size={30} />
      </span>
      <span className="min-w-0 flex-1">
        <b>{title}</b>
        <span className="dim block text-[.95rem]">{text}</span>
      </span>
    </button>
  );
}
/** Mudar o que se criou sem sair de onde está. */
export function EditOwn({ kind, id }: { kind: Kind; id: string }) {
  const { openOver } = useDnd();
  return (
    <button type="button" className="b s" onClick={() => openOver(<Editor kind={kind} id={id} />)}>
      Editar
    </button>
  );
}

/** Os níveis em que cada classe ganha habilidade de subclasse. */
const SUBCLASS_LEVELS: Record<string, readonly number[]> = {
  barbaro: [3, 6, 10, 14],
  bardo: [3, 6, 14],
  clerigo: [1, 2, 6, 8, 17],
  druida: [2, 6, 10, 14],
  guerreiro: [3, 7, 10, 15, 18],
  monge: [3, 6, 11, 17],
  paladino: [3, 7, 15, 20],
  patrulheiro: [3, 7, 11, 15],
  ladino: [3, 9, 13, 17],
  feiticeiro: [1, 6, 14, 18],
  bruxo: [1, 6, 10, 14],
  mago: [2, 6, 10, 14],
};
const emptyFeatures = (id: string, first: number): Feature[] =>
  (SUBCLASS_LEVELS[id] ?? [Math.max(1, first), 6, 10, 14]).map((level) => ({
    level,
    name: '',
    text: '',
  }));
const CASTING_ABILITIES = ['int', 'sab', 'car'] as const;

function SubclassEditor({
  old,
  startClass = 'guerreiro',
}: {
  old: Subclass | undefined;
  startClass?: string | undefined;
}) {
  const { library, newId } = useDnd();
  const [classId, setClassId] = useState(old?.class ?? startClass);
  const [name, setName] = useState(old?.name ?? '');
  const [list, setList] = useState(old?.casting?.list ?? '');
  const [ability, setAbility] = useState<Ability>(old?.casting?.ability ?? 'int');
  const [fresh] = useState(newId);
  const empty = (id: string) => emptyFeatures(id, library.classById.get(id)?.subclassLevel ?? 3);
  const [features, setFeatures] = useState(() => old?.features ?? empty(classId));
  const [spells, setSpells] = useState<[level: number, id: string][]>(() =>
    Object.entries(old?.spells ?? {}).flatMap(([level, ids]) =>
      ids.map((id): [number, string] => [Number(level), id]),
    ),
  );
  const data = library.classById.get(classId);
  const id = old?.class === classId ? old.id : `${classId}/x-${fresh}`;
  const written = features.filter((one) => one.name.trim());
  const save = (now: Homebrew): Homebrew => {
    const byLevel: Record<string, string[]> = {};
    for (const [level, spell] of spells) if (spell) (byLevel[level] ??= []).push(spell);
    const next: Subclass = {
      id,
      class: classId,
      name: name.trim(),
      features: written.toSorted((a, b) => a.level - b.level),
      own: true,
      ...(Object.keys(byLevel).length > 0 && { spells: byLevel }),
      ...(list && !data?.casting && { casting: { list, ability } }),
    };
    return { ...now, subclasses: put(now.subclasses, next, old) };
  };
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar subclasse'}
      width={680}
      full
      ready={!!name.trim() && written.length > 0}
      id={id}
      save={save}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Nome">
          <Write value={name} onChange={setName} placeholder="Domínio da Forja" />
        </Labeled>
        <Labeled label="Classe">
          <Select
            value={classId}
            options={library.classes.map((one) => [one.id, one.name] as const)}
            onChange={(id) => {
              setClassId(id);
              if (features.every((one) => !one.name)) setFeatures(empty(id));
            }}
          />
        </Labeled>
      </div>
      <h3 className="fc mt-5">Habilidades</h3>
      <p className="dim">
        Já deixei os níveis em que {data?.name.toLowerCase()} costuma ganhar habilidade de
        subclasse.
      </p>
      <Features value={features} onChange={setFeatures} />
      <h3 className="fc mt-5">
        {classId === 'bruxo' ? 'Magias a mais na lista' : 'Magias sempre preparadas'}
      </h3>
      {spells.map(([level, id], index) => (
        <div key={index} className="mt-2 flex items-end gap-2">
          <Labeled label="Nível">
            <NumberInput
              value={level}
              min={1}
              max={20}
              style={small}
              onChange={(next) => setSpells(spells.with(index, [next, id]))}
            />
          </Labeled>
          <Labeled label="Magia" className="flex-1">
            <Select
              value={id}
              options={[
                ['', 'Escolha'],
                ...library.spells.map(
                  (one) => [one.id, `${one.name} (${circle(one.level)})`] as const,
                ),
              ]}
              onChange={(next) => setSpells(spells.with(index, [level, next]))}
            />
          </Labeled>
          <IconButton
            icon="lixo"
            label="Tirar magia"
            onClick={() => setSpells(spells.filter((_, at) => at !== index))}
          />
        </div>
      ))}
      <button
        type="button"
        className="b s mt-2"
        onClick={() => setSpells([...spells, [spells.at(-1)?.[0] ?? data?.subclassLevel ?? 1, '']])}
      >
        Mais uma magia
      </button>
      {!data?.casting && (
        <>
          <h3 className="fc mt-5 mb-2">Conjura magias?</h3>
          <div className="grid grid-cols-2 gap-3">
            <Labeled label="Lista">
              <Select
                value={list}
                onChange={setList}
                options={[
                  ['', 'Não conjura'],
                  ...library.classes
                    .filter((one) => one.casting)
                    .map((one) => [one.id, `De ${one.name.toLowerCase()}, como um terço`] as const),
                ]}
              />
            </Labeled>
            {list && (
              <Labeled label="Atributo">
                <Select
                  value={ability}
                  onChange={setAbility}
                  options={CASTING_ABILITIES.map((id) => [id, ABILITY_NAMES[id]] as const)}
                />
              </Labeled>
            )}
          </div>
        </>
      )}
    </EditorWindow>
  );
}

const same = (one: string) => [one, one] as const;

function RaceEditor({ old }: { old: Race | undefined }) {
  const { newId } = useDnd();
  const [race, setRace] = useState<Race>(
    () =>
      old ?? {
        id: `x-${newId()}`,
        name: '',
        english: '',
        text: '',
        abilities: {},
        speed: 9,
        languages: ['Comum'],
        traits: [],
        subraces: [],
        own: true,
      },
  );
  const [traits, setTraits] = useState<Feature[]>(() =>
    old?.traits.length
      ? old.traits.map(([name, text]) => ({ level: 1, name, text }))
      : [{ level: 1, name: '', text: '' }],
  );
  const set = (changes: Partial<Race>) => setRace({ ...race, ...changes });
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar raça'}
      full
      ready={!!race.name.trim()}
      id={race.id}
      save={(now) => ({
        ...now,
        races: put(
          now.races,
          {
            ...race,
            name: race.name.trim(),
            languages: race.languages.map((one) => one.trim()).filter(Boolean),
            resistances: (race.resistances ?? []).map((one) => one.trim()).filter(Boolean),
            traits: traits.filter(({ name }) => name.trim()).map(({ name, text }) => [name, text]),
          },
          old,
        ),
      })}
    >
      <div className="grid gap-3">
        <Labeled label="Nome">
          <Write value={race.name} onChange={(name) => set({ name })} />
        </Labeled>
        <Labeled label="Uma frase">
          <Write value={race.text} onChange={(text) => set({ text })} />
        </Labeled>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {ABILITIES.map((id) => (
            <Labeled key={id} label={ABILITY_SHORT[id]}>
              <NumberInput
                value={race.abilities[id] ?? 0}
                min={-4}
                max={4}
                onChange={(value) => set({ abilities: { ...race.abilities, [id]: value } })}
              />
            </Labeled>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Labeled label="+1 à escolha">
            <NumberInput value={race.choose ?? 0} max={4} onChange={(choose) => set({ choose })} />
          </Labeled>
          <Labeled label="Deslocamento (m)">
            <NumberInput
              value={race.speed}
              max={30}
              step={0.5}
              onChange={(speed) => set({ speed })}
            />
          </Labeled>
          <Labeled label="Visão no escuro (m)">
            <NumberInput
              value={race.darkvision ?? 0}
              max={90}
              onChange={(darkvision) => set({ darkvision })}
            />
          </Labeled>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Labeled label="Tamanho">
            <Select
              value={race.size ?? 'Médio'}
              options={['Pequeno', 'Médio', 'Grande'].map(same)}
              onChange={(size) => set({ size })}
            />
          </Labeled>
          <Labeled label="Resiste a (vírgula)">
            <Write
              value={(race.resistances ?? []).join(',')}
              placeholder="fogo, veneno"
              onChange={(text) => set({ resistances: text.split(',') })}
            />
          </Labeled>
        </div>
        <div role="group" aria-label="Perícias que a raça dá">
          <span className="lab">Perícias que a raça dá</span>
          <div className="flex flex-wrap gap-1.5">
            {SKILLS.map(({ id, name }) => (
              <Toggle
                key={id}
                on={race.skills?.includes(id) === true}
                onClick={() => set({ skills: toggled(race.skills ?? [], id) })}
              >
                {name}
              </Toggle>
            ))}
          </div>
        </div>
        <Labeled label="Idiomas, separados por vírgula">
          <Write
            value={race.languages.join(',')}
            onChange={(text) => set({ languages: text.split(',') })}
          />
        </Labeled>
      </div>
      <h3 className="fc mt-4">Traços</h3>
      <Features levels={false} value={traits} onChange={setTraits} />
    </EditorWindow>
  );
}

const SCHOOLS = [
  'Abjuração',
  'Adivinhação',
  'Conjuração',
  'Encantamento',
  'Evocação',
  'Ilusão',
  'Necromancia',
  'Transmutação',
];
const DICE = /^\d*d\d+([+-]\d+)?$/;
function SpellEditor({
  old,
  startClass = 'mago',
}: {
  old: Spell | undefined;
  startClass?: string | undefined;
}) {
  const { newId, library } = useDnd();
  const [spell, setSpell] = useState<Spell>(
    () =>
      old ?? {
        id: `x-${newId()}`,
        name: '',
        english: '',
        level: 1,
        school: 'Evocação',
        classes: [startClass],
        time: '1 ação',
        range: '18 m',
        components: 'V,S',
        duration: 'Instantânea',
        text: '',
        kind: 'utilidade',
        own: true,
      },
  );
  const [damage, setDamage] = useState(Object.values(old?.bySlot ?? old?.byLevel ?? {})[0] ?? '');
  const set = (changes: Partial<Spell>) => setSpell({ ...spell, ...changes });
  const dice = damage.replace(/\s/g, '');
  const text = (key: 'time' | 'range' | 'duration' | 'damageType', label: string) => (
    <Labeled label={label}>
      <Write value={spell[key] ?? ''} onChange={(value) => set({ [key]: value })} />
    </Labeled>
  );
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar magia'}
      full
      ready={!!spell.name.trim() && spell.classes.length > 0 && (!dice || DICE.test(dice))}
      id={spell.id}
      save={(now) => {
        const { bySlot: _slot, byLevel: _level, ...rest } = spell;
        const table = dice && { [spell.level || 1]: dice };
        const next: Spell = {
          ...rest,
          name: spell.name.trim(),
          ...(table && (spell.level ? { bySlot: table } : { byLevel: table })),
        };
        return { ...now, spells: put(now.spells, next, old) };
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Nome" className="sm:col-span-2">
          <Write value={spell.name} onChange={(name) => set({ name })} />
        </Labeled>
        <Labeled label="Círculo">
          <Select
            value={String(spell.level)}
            options={Array.from({ length: 10 }, (_, at) => [String(at), circle(at)] as const)}
            onChange={(value) => set({ level: Number(value) })}
          />
        </Labeled>
        <Labeled label="Escola">
          <Select
            value={spell.school}
            options={SCHOOLS.map(same)}
            onChange={(school) => set({ school })}
          />
        </Labeled>
        {text('time', 'Tempo')}
        {text('range', 'Alcance')}
        {text('duration', 'Duração')}
        <Labeled label="Símbolo">
          <Select<SpellKind>
            value={spell.kind}
            options={(Object.keys(SPELL_KINDS) as SpellKind[]).map(
              (id) => [id, SPELL_KINDS[id].name] as const,
            )}
            onChange={(kind) => set({ kind })}
          />
        </Labeled>
        <Labeled label="Dano, como 3d6">
          <Write value={damage} onChange={setDamage} />
        </Labeled>
        {text('damageType', 'Tipo de dano')}
        <Labeled label="Resistência">
          <Select<Ability | ''>
            value={spell.save ?? ''}
            options={[['', 'Nenhuma'], ...ABILITIES.map((id) => [id, ABILITY_NAMES[id]] as const)]}
            onChange={(save) => {
              const { save: _old, ...rest } = spell;
              setSpell(save ? { ...rest, save } : rest);
            }}
          />
        </Labeled>
        <div className="flex flex-wrap items-end gap-1.5">
          {(
            [
              ['concentration', 'Concentração'],
              ['ritual', 'Ritual'],
              ['attack', 'Ataque de magia'],
            ] as const
          ).map(([key, name]) => (
            <Toggle key={key} on={spell[key] === true} onClick={() => set({ [key]: !spell[key] })}>
              {name}
            </Toggle>
          ))}
        </div>
      </div>
      <span className="lab mt-3">Classes</span>
      <div className="flex flex-wrap gap-1.5">
        {library.classes
          .filter((one) => one.casting)
          .map(({ id, name }) => (
            <Toggle
              key={id}
              on={spell.classes.includes(id)}
              onClick={() => set({ classes: toggled(spell.classes, id) })}
            >
              {name}
            </Toggle>
          ))}
      </div>
      <Labeled label="O que faz" className="mt-3">
        <Write area rows={5} value={spell.text} onChange={(value) => set({ text: value })} />
      </Labeled>
      <Labeled label="Em círculo maior" className="mt-3">
        <Write area rows={2} value={spell.higher ?? ''} onChange={(higher) => set({ higher })} />
      </Labeled>
    </EditorWindow>
  );
}

const PROPERTIES = [
  'acuidade',
  'leve',
  'pesada',
  'versátil',
  'duas mãos',
  'alcance',
  'arremesso',
  'munição',
  'recarga',
];
const DAMAGE_TYPES = [
  'contundente',
  'cortante',
  'perfurante',
  'fogo',
  'frio',
  'elétrico',
  'ácido',
  'radiante',
  'necrótico',
  'força',
  'veneno',
  'trovejante',
  'psíquico',
];
function GearEditor({ old }: { old: Gear | undefined }) {
  const { newId } = useDnd();
  const [gear, setGear] = useState<Gear>(
    () =>
      old ?? {
        id: `x-${newId()}`,
        name: '',
        english: '',
        weight: 0,
        price: 0,
        count: 1,
        group: 'Equipamento',
        own: true,
      },
  );
  const set = (changes: Partial<Gear>) => setGear({ ...gear, ...changes });
  const kind = gear.weapon ? 'arma' : gear.armor ? 'armadura' : 'objeto';
  /** Trocar o tipo guarda só o que vale para todos. */
  const change = (group: string, more: Partial<Gear>) => {
    const { id, name, weight, price, text } = gear;
    setGear({
      id,
      name,
      english: '',
      weight,
      price,
      count: 1,
      group,
      own: true,
      ...(text && { text }),
      ...more,
    });
  };
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar equipamento'}
      width={600}
      ready={!!gear.name.trim() && (kind !== 'arma' || /^(\d*d)?\d+$/.test(gear.damage ?? ''))}
      id={gear.id}
      save={(now) => ({ ...now, gear: put(now.gear, { ...gear, name: gear.name.trim() }, old) })}
    >
      <div className="mb-3 flex gap-1.5">
        <Toggle on={kind === 'objeto'} onClick={() => change('Equipamento', {})}>
          Objeto
        </Toggle>
        <Toggle
          on={kind === 'arma'}
          onClick={() =>
            change('Armas', {
              weapon: 'simples',
              damage: '1d6',
              damageType: 'cortante',
              properties: [],
            })
          }
        >
          Arma
        </Toggle>
        <Toggle
          on={kind === 'armadura'}
          onClick={() => change('Armaduras', { armor: 'leve', armorCa: 11 })}
        >
          Armadura
        </Toggle>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Nome" className="col-span-2">
          <Write value={gear.name} onChange={(name) => set({ name })} />
        </Labeled>
        <Labeled label="Preço (PO)">
          <NumberInput value={gear.price} step={0.01} onChange={(price) => set({ price })} />
        </Labeled>
        <Labeled label="Peso (kg)">
          <NumberInput value={gear.weight} step={0.01} onChange={(weight) => set({ weight })} />
        </Labeled>
        {kind === 'arma' && (
          <>
            <Labeled label="Dano, como 1d8">
              <Write
                value={gear.damage ?? ''}
                onChange={(damage) => set({ damage: damage.trim() })}
              />
            </Labeled>
            <Labeled label="Nas duas mãos">
              <Write
                value={gear.versatile ?? ''}
                placeholder="Se for versátil"
                onChange={(value) => set({ versatile: value.trim() })}
              />
            </Labeled>
            <Labeled label="Tipo">
              <Select
                value={gear.damageType ?? 'cortante'}
                options={DAMAGE_TYPES.map(same)}
                onChange={(damageType) => set({ damageType })}
              />
            </Labeled>
            <Labeled label="Categoria">
              <Select
                value={`${gear.weapon}${gear.ranged ? ' longe' : ''}`}
                options={[
                  ['simples', 'Simples, de perto'],
                  ['simples longe', 'Simples, à distância'],
                  ['marcial', 'Marcial, de perto'],
                  ['marcial longe', 'Marcial, à distância'],
                ]}
                onChange={(value) =>
                  set({
                    weapon: value.startsWith('simples') ? 'simples' : 'marcial',
                    ranged: value.endsWith('longe'),
                  })
                }
              />
            </Labeled>
            <div className="col-span-2 flex flex-wrap gap-1.5">
              {PROPERTIES.map((one) => (
                <Toggle
                  key={one}
                  on={gear.properties?.includes(one) ?? false}
                  onClick={() => set({ properties: toggled(gear.properties ?? [], one) })}
                >
                  {one}
                </Toggle>
              ))}
            </div>
          </>
        )}
        {kind === 'armadura' && (
          <>
            <Labeled label="Tipo">
              <Select<ArmorKind>
                value={gear.armor ?? 'leve'}
                options={[
                  ['leve', 'Leve'],
                  ['media', 'Média'],
                  ['pesada', 'Pesada'],
                  ['escudo', 'Escudo'],
                ]}
                onChange={(armor) => set({ armor, armorCa: armor === 'escudo' ? 2 : 11 })}
              />
            </Labeled>
            <Labeled label={gear.armor === 'escudo' ? 'Soma na CA' : 'CA base'}>
              <NumberInput
                value={gear.armorCa ?? 11}
                max={30}
                onChange={(armorCa) => set({ armorCa })}
              />
            </Labeled>
          </>
        )}
        <Labeled label="Descrição" className="col-span-2">
          <Write area rows={2} value={gear.text ?? ''} onChange={(text) => set({ text })} />
        </Labeled>
      </div>
    </EditorWindow>
  );
}

const MAGIC_GROUPS = [
  'Item maravilhoso',
  'Arma',
  'Armadura',
  'Anel',
  'Varinha',
  'Cajado',
  'Bastão',
  'Poção',
  'Pergaminho',
];
function MagicEditor({ old }: { old: MagicItem | undefined }) {
  const { newId } = useDnd();
  const [item, setItem] = useState<MagicItem>(
    () =>
      old ?? {
        id: `m-x-${newId()}`,
        name: '',
        english: '',
        text: '',
        rarity: 'Incomum',
        group: 'Item maravilhoso',
        own: true,
      },
  );
  const set = (changes: Partial<MagicItem>) => setItem({ ...item, ...changes });
  const effect = item.effect ?? {};
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar item mágico'}
      width={560}
      ready={!!item.name.trim()}
      id={item.id}
      save={(now) => ({ ...now, magic: put(now.magic, { ...item, name: item.name.trim() }, old) })}
    >
      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Nome" className="col-span-2">
          <Write value={item.name} onChange={(name) => set({ name })} />
        </Labeled>
        <Labeled label="Tipo">
          <Select
            value={item.group}
            options={MAGIC_GROUPS.map(same)}
            onChange={(group) => set({ group })}
          />
        </Labeled>
        <Labeled label="Raridade">
          <Select
            value={item.rarity}
            options={RARITIES.map(same)}
            onChange={(rarity) => set({ rarity })}
          />
        </Labeled>
        <Labeled label="Soma na CA">
          <NumberInput
            value={effect.ca ?? 0}
            min={-5}
            max={10}
            onChange={(ca) => set({ effect: { ...effect, ca } })}
          />
        </Labeled>
        <Labeled label="Soma nas resistências">
          <NumberInput
            value={effect.saves ?? 0}
            min={-5}
            max={10}
            onChange={(saves) => set({ effect: { ...effect, saves } })}
          />
        </Labeled>
        <div className="col-span-2">
          <Toggle
            on={item.attunement === true}
            onClick={() => set({ attunement: !item.attunement })}
          >
            Pede sintonia
          </Toggle>
        </div>
        <Labeled label="O que faz" className="col-span-2">
          <Write area rows={4} value={item.text} onChange={(text) => set({ text })} />
        </Labeled>
      </div>
    </EditorWindow>
  );
}

function NameField({
  value,
  onChange,
  taken,
}: {
  value: string;
  onChange: (value: string) => void;
  taken: boolean;
}) {
  return (
    <>
      <Labeled label="Nome">
        <Write value={value} onChange={onChange} />
      </Labeled>
      {taken && <p className="ac">Já existe um com esse nome.</p>}
    </>
  );
}
const isTaken = (
  list: readonly { name: string }[],
  name: string,
  old: { name: string } | undefined,
) => name.trim() !== old?.name && list.some((one) => one.name === name.trim());

function FeatEditor({ old }: { old: Feat | undefined }) {
  const { library } = useDnd();
  const [feat, setFeat] = useState<Feat>(old ?? { name: '', text: '', own: true });
  const taken = isTaken(library.feats, feat.name, old);
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar talento'}
      width={560}
      ready={!!feat.name.trim() && !taken}
      id={feat.name.trim()}
      save={(now) => ({ ...now, feats: put(now.feats, { ...feat, name: feat.name.trim() }, old) })}
    >
      <div className="grid gap-3">
        <NameField
          value={feat.name}
          taken={taken}
          onChange={(name) => setFeat({ ...feat, name })}
        />
        <Labeled label="Requisito">
          <Write
            value={feat.requires ?? ''}
            placeholder="Pode ficar vazio"
            onChange={(requires) => setFeat({ ...feat, requires })}
          />
        </Labeled>
        <Labeled label="O que faz">
          <Write area rows={4} value={feat.text} onChange={(text) => setFeat({ ...feat, text })} />
        </Labeled>
        <p className="dim">
          Se escrever “+1 em Força.” ou “+1 em Força ou Destreza.”, a ficha soma sozinha.
        </p>
      </div>
    </EditorWindow>
  );
}

function BackgroundEditor({ old }: { old: Background | undefined }) {
  const { library } = useDnd();
  const [background, setBackground] = useState<Background>(
    old ?? { name: '', skills: [], gives: '', text: '', own: true },
  );
  const set = (changes: Partial<Background>) => setBackground({ ...background, ...changes });
  const { name, skills } = background;
  const taken = isTaken(library.backgrounds, name, old);
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar antecedente'}
      width={560}
      ready={!!name.trim() && !taken && skills.length === 2}
      id={name.trim()}
      save={(now) => ({
        ...now,
        backgrounds: put(now.backgrounds, { ...background, name: name.trim() }, old),
      })}
    >
      <div className="grid gap-3">
        <NameField value={name} taken={taken} onChange={(value) => set({ name: value })} />
        <div role="group" aria-label="Duas perícias">
          <span className="lab">Duas perícias</span>
          <div className="flex flex-wrap gap-1.5">
            {SKILLS.map((skill) => (
              <Toggle
                key={skill.id}
                on={skills.includes(skill.id)}
                onClick={() => set({ skills: toggled(skills, skill.id).slice(-2) })}
              >
                {skill.name}
              </Toggle>
            ))}
          </div>
        </div>
        <Labeled label="Idiomas e ferramentas">
          <Write value={background.gives} onChange={(gives) => set({ gives })} />
        </Labeled>
        <Labeled label="O que faz">
          <Write area rows={4} value={background.text} onChange={(text) => set({ text })} />
        </Labeled>
      </div>
    </EditorWindow>
  );
}

const LISTS = [
  ['estilo', 'Estilo de luta'],
  ['metamagia', 'Metamagia'],
  ['invocacao', 'Invocação mística'],
] as const satisfies readonly (readonly [OptionList, string])[];
function OptionEditor({
  old,
  list = 'estilo',
}: {
  old: OwnOption | undefined;
  list?: OptionList | undefined;
}) {
  const { library } = useDnd();
  const [option, setOption] = useState<OwnOption>(old ?? { name: '', text: '', list, own: true });
  const set = (changes: Partial<OwnOption>) => setOption({ ...option, ...changes });
  const taken = isTaken(library.options[option.list], option.name, old);
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar opção'}
      width={560}
      ready={!!option.name.trim() && !taken}
      id={option.name.trim()}
      save={(now) => ({
        ...now,
        options: put(now.options, { ...option, name: option.name.trim() }, old),
      })}
    >
      <div className="grid gap-3">
        <Labeled label="Lista">
          <Select<OptionList>
            value={option.list}
            options={LISTS}
            onChange={(next) => set({ list: next })}
          />
        </Labeled>
        <NameField value={option.name} taken={taken} onChange={(name) => set({ name })} />
        <Labeled label="O que faz">
          <Write area rows={4} value={option.text} onChange={(text) => set({ text })} />
        </Labeled>
      </div>
    </EditorWindow>
  );
}
