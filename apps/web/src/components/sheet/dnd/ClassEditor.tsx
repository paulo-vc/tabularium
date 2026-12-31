import { useState } from 'react';
import {
  ABILITIES,
  ABILITY_NAMES,
  BLANK_CLASS,
  CLASSES,
  isHalfCaster,
  SKILLS,
  type Ability,
  type ClassData,
  type ClassResource,
  type OwnClass,
} from './book';
import { ClassIcon } from './ClassIcon';
import { useDnd } from './context';
import { EditorWindow, Features, put, small, Toggle, toggled, Write } from './editor-parts';
import { IconButton, Labeled, NumberInput, Select } from './parts';

const DICE = ['6', '8', '10', '12'] as const;
const TRAINING = [
  ['light-armor', 'Armadura leve'],
  ['medium-armor', 'Média'],
  ['all-armor', 'Todas as armaduras'],
  ['shields', 'Escudos'],
  ['simple-weapons', 'Armas simples'],
  ['martial-weapons', 'Armas marciais'],
  ['thieves-tools', 'Ferramentas de ladrão'],
  ['herbalism-kit', 'Kit de herbalismo'],
] as const;
const MAGIC = [
  ['nenhuma', 'Não conjura'],
  ['metade', 'Um pouco, como paladino (até o 5º círculo)'],
  ['inteira', 'Conjurador completo, como mago (até o 9º)'],
] as const;
const CASTING = ['int', 'sab', 'car'] as const;
const SUBCLASS_LEVELS = [
  ['0', 'Não tem'],
  ['1', 'No 1º nível'],
  ['2', 'No 2º nível'],
  ['3', 'No 3º nível'],
] as const;
/** Quantos usos: fixo, ou preso a um número da ficha. */
const AMOUNTS: readonly (readonly [string, string])[] = [
  ['nivel', 'O nível na classe'],
  ['proficiencia', 'A proficiência'],
  ...ABILITIES.map((id) => [id, `Bônus de ${ABILITY_NAMES[id]}`] as const),
  ...Array.from({ length: 10 }, (_, at) => [String(at + 1), String(at + 1)] as const),
];

/** Uma classe do livro como ponto de partida, com tudo para mudar. */
const copyOf = (data: ClassData, now: OwnClass): OwnClass => ({
  ...now,
  icon: data.id,
  die: data.die,
  main: data.order.slice(0, 2),
  saves: [...data.saves],
  skillCount: data.skillCount,
  skills: data.skills.length ? [...data.skills] : BLANK_CLASS.skills,
  proficiencies: [...data.proficiencies],
  magic: !data.casting ? 'nenhuma' : isHalfCaster(data) ? 'metade' : 'inteira',
  ability: data.casting ?? 'int',
  mode: data.mode ?? 'conhece',
  list: data.casting ? data.id : '',
  subclassName: data.subclassName,
  subclassLevel: data.subclassLevel,
  features: data.features.map((one) => ({ ...one })),
  gear: data.id,
});

export function ClassEditor({ old }: { old: OwnClass | undefined }) {
  const { newId } = useDnd();
  const [base, setBase] = useState('');
  const [data, setData] = useState<OwnClass>(() =>
    old
      ? { ...BLANK_CLASS, ...old }
      : { ...BLANK_CLASS, id: `x-${newId()}`, features: [{ level: 1, name: '', text: '' }] },
  );
  const set = (changes: Partial<OwnClass>) => setData((now) => ({ ...now, ...changes }));
  const { main, saves, skills, skillCount, resources, magic } = data;
  const name = data.name.trim();
  const pair = (label: string, value: readonly Ability[], key: 'main' | 'saves') => (
    <div role="group" aria-label={label}>
      <span className="lab">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {ABILITIES.map((id) => (
          <Toggle
            key={id}
            on={value.includes(id)}
            onClick={() =>
              set({
                [key]: value.includes(id)
                  ? value.filter((one) => one !== id)
                  : [...value, id].slice(-2),
              })
            }
          >
            {ABILITY_NAMES[id]}
          </Toggle>
        ))}
      </div>
    </div>
  );
  const setResource = (index: number, changes: Partial<ClassResource>) =>
    set({
      resources: resources.map((one, at) => (at === index ? { ...one, ...changes } : one)),
    });
  const missing = !name
    ? 'Falta o nome.'
    : main.length < 2
      ? 'Faltam os dois atributos principais.'
      : saves.length < 2
        ? 'Faltam as duas resistências.'
        : skills.length < skillCount
          ? 'Marque mais perícias, ou diminua quantas ela escolhe.'
          : '';
  return (
    <EditorWindow
      title={old ? `Editar ${old.name}` : 'Criar classe'}
      width={760}
      full
      ready={!missing}
      id={data.id}
      save={(now) => ({
        ...now,
        classes: put(
          now.classes,
          {
            ...data,
            name,
            features: data.features.filter((one) => one.name.trim()),
            resources: resources.filter((one) => one.name.trim()),
          },
          old,
        ),
      })}
    >
      <div className="grid gap-3">
        {!old && (
          <Labeled label="Começar de">
            <Select
              value={base}
              options={[
                ['', 'Uma classe em branco'],
                ...CLASSES.map((one) => [one.id, `Uma cópia de ${one.name}`] as const),
              ]}
              onChange={(id) => {
                setBase(id);
                const from = CLASSES.find((one) => one.id === id);
                setData((now) =>
                  from
                    ? copyOf(from, now)
                    : { ...BLANK_CLASS, id: now.id, name: now.name, text: now.text },
                );
              }}
            />
          </Labeled>
        )}
        {base && (
          <p className="dim text-[.95rem]">
            A cópia traz os números e os textos das habilidades. O que gasta e volta com o descanso,
            como a Fúria, você põe em <b>Usos limitados</b>.
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-[1fr_130px]">
          <Labeled label="Nome">
            <Write
              value={data.name}
              placeholder="Caçador de Sangue"
              onChange={(value) => set({ name: value })}
            />
          </Labeled>
          <Labeled label="Dado de Vida">
            <Select
              value={String(data.die)}
              options={DICE.map((one) => [one, `d${one}`] as const)}
              onChange={(die) => set({ die: Number(die) })}
            />
          </Labeled>
        </div>
        <Labeled label="Uma frase">
          <Write value={data.text} onChange={(text) => set({ text })} />
        </Labeled>
        <div role="group" aria-label="Desenho">
          <span className="lab">Desenho</span>
          <div className="flex flex-wrap gap-1.5">
            {CLASSES.map((one) => (
              <button
                key={one.id}
                type="button"
                className={`b s ${data.icon === one.id ? 'sel' : ''}`}
                aria-pressed={data.icon === one.id}
                aria-label={`Desenho de ${one.name}`}
                title={one.name}
                onClick={() => set({ icon: one.id })}
              >
                <ClassIcon id={one.id} size={24} />
              </button>
            ))}
          </div>
        </div>
        {pair('Dois atributos principais', main, 'main')}
        {pair('Duas resistências', saves, 'saves')}
        <div role="group" aria-label="O que sabe usar">
          <span className="lab">O que sabe usar</span>
          <div className="flex flex-wrap gap-1.5">
            {TRAINING.map(([id, label]) => (
              <Toggle
                key={id}
                on={data.proficiencies.includes(id)}
                onClick={() => set({ proficiencies: toggled(data.proficiencies, id) })}
              >
                {label}
              </Toggle>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Perícias da classe">
          <div className="mb-2 flex items-center gap-2">
            <span>Escolhe</span>
            <NumberInput
              value={skillCount}
              max={6}
              aria-label="Quantas perícias escolhe"
              style={small}
              onChange={(value) => set({ skillCount: value })}
            />
            <span>perícias entre estas:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SKILLS.map((skill) => (
              <Toggle
                key={skill.id}
                on={skills.includes(skill.id)}
                onClick={() => set({ skills: toggled(skills, skill.id) })}
              >
                {skill.name}
              </Toggle>
            ))}
          </div>
        </div>
      </div>

      <h3 className="fc mt-6 mb-2">Magia</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Conjura?" className="sm:col-span-2">
          <Select value={magic} options={MAGIC} onChange={(value) => set({ magic: value })} />
        </Labeled>
        {magic !== 'nenhuma' && (
          <>
            <Labeled label="Atributo">
              <Select<Ability>
                value={data.ability}
                options={CASTING.map((id) => [id, ABILITY_NAMES[id]] as const)}
                onChange={(ability) => set({ ability })}
              />
            </Labeled>
            <Labeled label="Como escolhe as magias">
              <Select
                value={data.mode}
                options={[
                  ['conhece', 'Aprende algumas, sempre prontas'],
                  ['prepara', 'Prepara as do dia'],
                ]}
                onChange={(mode) => set({ mode })}
              />
            </Labeled>
            <Labeled label="Lista de magias" className="sm:col-span-2">
              <Select
                value={data.list}
                options={[
                  ['', 'Só as que eu criar para ela'],
                  ...CLASSES.filter((one) => one.casting).map(
                    (one) => [one.id, `A de ${one.name.toLowerCase()}, e as que eu criar`] as const,
                  ),
                ]}
                onChange={(list) => set({ list })}
              />
            </Labeled>
          </>
        )}
      </div>

      <h3 className="fc mt-6">Habilidades</h3>
      <p className="dim">O que ela ganha em cada nível.</p>
      <Features value={data.features} onChange={(features) => set({ features })} />

      <h3 className="fc mt-6">Usos limitados</h3>
      <p className="dim">O que gasta e volta com o descanso. Aparece no combate para marcar.</p>
      {resources.map((one, index) => (
        <div key={index} className="row flex flex-wrap items-end gap-2 py-3">
          <Labeled label="Nome" className="min-w-[150px] flex-1">
            <Write
              value={one.name}
              placeholder="Pontos de Sangue"
              onChange={(value) => setResource(index, { name: value })}
            />
          </Labeled>
          <Labeled label="Quantos">
            <Select
              value={one.amount}
              options={AMOUNTS}
              onChange={(amount) => setResource(index, { amount })}
            />
          </Labeled>
          <Labeled label="Volta no descanso">
            <Select
              value={one.rest}
              options={[
                ['curto', 'Curto'],
                ['longo', 'Longo'],
              ]}
              onChange={(rest) => setResource(index, { rest })}
            />
          </Labeled>
          <IconButton
            icon="lixo"
            label="Tirar uso"
            onClick={() => set({ resources: resources.filter((_, at) => at !== index) })}
          />
        </div>
      ))}
      <button
        type="button"
        className="b s mt-2"
        onClick={() =>
          set({ resources: [...resources, { name: '', amount: 'proficiencia', rest: 'longo' }] })
        }
      >
        Mais um uso
      </button>

      <h3 className="fc mt-6 mb-2">Subclasse e equipamento</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Escolhe subclasse">
          <Select
            value={String(data.subclassLevel)}
            options={SUBCLASS_LEVELS}
            onChange={(level) => set({ subclassLevel: Number(level) })}
          />
        </Labeled>
        {data.subclassLevel > 0 && (
          <Labeled label="Como ela se chama">
            <Write
              value={data.subclassName}
              placeholder="Ordem, caminho, escola"
              onChange={(value) => set({ subclassName: value })}
            />
          </Labeled>
        )}
        <Labeled label="Equipamento inicial">
          <Select
            value={data.gear}
            options={CLASSES.map((one) => [one.id, `O de ${one.name.toLowerCase()}`] as const)}
            onChange={(gear) => set({ gear })}
          />
        </Labeled>
      </div>
      {missing && <p className="ac mt-4">{missing}</p>}
    </EditorWindow>
  );
}
