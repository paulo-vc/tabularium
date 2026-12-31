import type { SheetValues } from '@tabula/domain';
import { useState, type ReactNode } from 'react';
import {
  BLANK_ENTRIES,
  ownEntries,
  type FeatEntry,
  type GearEntry,
  type SpellEntry,
  type WeaponEntry,
} from './catalog';
import { CreateCard, Shell } from './dialogs';
import { ClassSigil } from './icons';
import type { Look } from './look';
import {
  ARMORS,
  classFrom,
  DEFENSES,
  draftFrom,
  START_CLASS,
  WEAPONS,
  type ClassDraft,
  type Magic,
} from './own-class';
import { Stepper } from './parts';
import {
  ANCESTRIES,
  ATTRIBUTES,
  BLANK_ANCESTRY,
  BLANK_BACKGROUND,
  CLASSES,
  creationsOf,
  plain,
  PROFICIENCY_NAMES,
  SKILLS,
  type AncestryData,
  type BackgroundData,
  type ClassData,
  type CreationKind,
  type FeatKind,
} from './rules';

export const KINDS: readonly (readonly [CreationKind, string, string])[] = [
  ['ancestralidades', 'Ancestralidade', 'Vida, atributos, sentidos e heranças.'],
  ['antecedentes', 'Antecedente', 'Atributos, perícia, saber e talento.'],
  ['classes', 'Classe', 'A partir de uma pronta. A ficha faz as contas.'],
  ['talentos', 'Talento', 'De classe, ancestralidade, perícia ou geral.'],
  ['magias', 'Magia', 'Truque, de círculo ou de foco.'],
  ['armas', 'Arma', 'Com dado, traços e proficiência.'],
  ['itens', 'Item', 'Para a mochila, com volume e preço.'],
];
type Entry =
  AncestryData | BackgroundData | ClassData | FeatEntry | SpellEntry | WeaponEntry | GearEntry;
export const entryName = (entry: Entry) => ('nome' in entry ? entry.nome : entry.name);
export const entriesOf = (values: SheetValues, kind: CreationKind): Entry[] =>
  kind === 'ancestralidades' || kind === 'antecedentes' || kind === 'classes'
    ? creationsOf(values)[kind]
    : ownEntries(values, kind);

// ---------- Partes dos editores ----------

const Text = ({
  label,
  value,
  rows,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  rows?: number;
  placeholder?: string;
  onChange: (value: string) => void;
}) => (
  <label className="campo" data-largo={rows ? true : undefined}>
    {label}
    {rows ? (
      <textarea
        rows={rows}
        maxLength={4000}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    ) : (
      <input
        maxLength={120}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    )}
  </label>
);
const Choose = <T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) => (
  <label className="campo">
    {label}
    <select
      value={value}
      onChange={(event) => {
        const next = options.find(([id]) => String(id) === event.target.value);
        if (next) onChange(next[0]);
      }}
    >
      {options.map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  </label>
);
/** Vários botões que se acendem. Com `max`, o mais antigo sai. */
const Chips = <T extends string>({
  label,
  value,
  options,
  max = 99,
  onChange,
}: {
  label: string;
  value: readonly T[];
  options: readonly (readonly [T, string])[];
  max?: number;
  onChange: (value: T[]) => void;
}) => (
  <div role="group" aria-label={label}>
    <p className="mut mb-1">{label}</p>
    <div className="chips">
      {options.map(([id, name]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value.includes(id)}
          onClick={() =>
            onChange(
              value.includes(id) ? value.filter((one) => one !== id) : [...value, id].slice(-max),
            )
          }
        >
          {name}
        </button>
      ))}
    </div>
  </div>
);
const ATTRIBUTE_OPTIONS = ATTRIBUTES.map(({ id, name }) => [id, name] as const);
const SKILL_OPTIONS = SKILLS.map(({ id, name }) => [id, name] as const);
const LEVELS = Array.from({ length: 20 }, (_, index) => [index + 1, String(index + 1)] as const);
const COSTS = [
  ['', 'Sempre ativo'],
  ['1', '1 ação'],
  ['2', '2 ações'],
  ['3', '3 ações'],
  ['r', 'Reação'],
  ['l', 'Ação livre'],
] as const;
const words = (text: string) =>
  text
    .split(',')
    .map((one) => one.trim())
    .filter(Boolean);

/** A moldura de todos: nome, o que falta, Salvar e Apagar. */
function EditorShell({
  theme,
  title,
  missing,
  onSave,
  onDelete,
  onClose,
  children,
}: {
  theme: Look;
  title: string;
  /** O que ainda falta para salvar. */
  missing: string;
  onSave: () => void;
  onDelete?: (() => void) | undefined;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Shell theme={theme} title={title} wide onClose={onClose}>
      {children}
      <div className="linha pf-rodape">
        <button type="button" className="btn main" disabled={!!missing} onClick={onSave}>
          Salvar
        </button>
        {onDelete && (
          <button type="button" className="lnk ruim" onClick={onDelete}>
            Apagar
          </button>
        )}
        {missing && <span className="mut">{missing}</span>}
      </div>
    </Shell>
  );
}
interface EditorProps<T> {
  theme: Look;
  old?: T | undefined;
  /** Um nome que já existe confundiria a ficha, que guarda a escolha pelo nome. */
  taken: (name: string) => boolean;
  newId: () => string;
  onSave: (entry: T) => void;
  onDelete?: (() => void) | undefined;
  onClose: () => void;
}
const nameProblem = (name: string, taken: (name: string) => boolean) =>
  !name.trim() ? 'Falta o nome.' : taken(name) ? 'Já existe um com esse nome.' : '';

// ---------- Ancestralidade e antecedente ----------

function AncestryEditor({ old, taken, newId, onSave, ...frame }: EditorProps<AncestryData>) {
  const [data, setData] = useState<AncestryData>(
    () => old ?? { ...BLANK_ANCESTRY, id: `x-${newId()}` },
  );
  const [heritages, setHeritages] = useState(data.herancas.join('\n'));
  const set = (changes: Partial<AncestryData>) => setData({ ...data, ...changes });
  return (
    <EditorShell
      {...frame}
      title={old ? `Editar ${old.nome}` : 'Criar ancestralidade'}
      missing={nameProblem(data.nome, taken)}
      onSave={() =>
        onSave({
          ...data,
          nome: data.nome.trim(),
          herancas: heritages
            .split('\n')
            .map((one) => one.trim())
            .filter(Boolean),
        })
      }
    >
      <div className="campos">
        <Text
          label="Nome"
          value={data.nome}
          placeholder="Povo do Sal"
          onChange={(nome) => set({ nome })}
        />
        <Text label="Uma frase" value={data.texto ?? ''} onChange={(texto) => set({ texto })} />
        <Choose
          label="Vida inicial"
          value={data.pv}
          options={[6, 8, 10, 12].map((pv) => [pv, `${pv} PV`] as const)}
          onChange={(pv) => set({ pv })}
        />
        <Choose
          label="Tamanho"
          value={data.tamanho}
          options={[
            ['minusculo', 'Minúsculo'],
            ['pequeno', 'Pequeno'],
            ['medio', 'Médio'],
            ['grande', 'Grande'],
          ]}
          onChange={(tamanho) => set({ tamanho })}
        />
        <Choose
          label="Deslocamento"
          value={data.deslocamento}
          options={[4.5, 6, 7.5, 9, 10.5, 12].map(
            (speed) => [speed, `${String(speed).replace('.', ',')} m`] as const,
          )}
          onChange={(deslocamento) => set({ deslocamento })}
        />
        <Choose
          label="Visão"
          value={data.sentidos}
          options={['Visão normal', 'Visão na penumbra', 'Visão no escuro'].map(
            (one) => [one, one] as const,
          )}
          onChange={(sentidos) => set({ sentidos })}
        />
      </div>
      <Chips
        label="Atributos que aumentam"
        value={data.aumentos}
        options={ATTRIBUTE_OPTIONS}
        max={3}
        onChange={(aumentos) =>
          set({ aumentos, falha: data.falha.filter((id) => !aumentos.includes(id)) })
        }
      />
      <div className="contas">
        <Stepper
          label="Aumentos livres, à escolha de quem joga"
          value={data.livres}
          max={3}
          onChange={(livres) => set({ livres })}
        />
      </div>
      <Chips
        label="Atributo que diminui, se houver"
        value={data.falha}
        options={ATTRIBUTE_OPTIONS.filter(([id]) => !data.aumentos.includes(id))}
        max={1}
        onChange={(falha) => set({ falha })}
      />
      <div className="campos">
        <Text label="Idiomas" value={data.idiomas} onChange={(idiomas) => set({ idiomas })} />
        <Choose
          label="Talentos de ancestralidade"
          value={data.traco}
          options={[
            ['', 'Os de qualquer povo'],
            ...ANCESTRIES.map((one) => [one.traco, `Os de ${one.nome}, e os seus`] as const),
          ]}
          onChange={(traco) => set({ traco })}
        />
        <Text
          label="Heranças, uma por linha"
          rows={3}
          value={heritages}
          placeholder={'Sal das Marés\nSal das Minas'}
          onChange={setHeritages}
        />
      </div>
    </EditorShell>
  );
}

function BackgroundEditor({
  old,
  taken,
  newId: _newId,
  onSave,
  ...frame
}: EditorProps<BackgroundData>) {
  const [data, setData] = useState<BackgroundData>(old ?? BLANK_BACKGROUND);
  const set = (changes: Partial<BackgroundData>) => setData({ ...data, ...changes });
  return (
    <EditorShell
      {...frame}
      title={old ? `Editar ${old.nome}` : 'Criar antecedente'}
      missing={
        nameProblem(data.nome, taken) ||
        (data.atributos.length === 0 ? 'Escolha ao menos um atributo.' : '')
      }
      onSave={() =>
        onSave({
          ...data,
          nome: data.nome.trim(),
          saber: data.saber.trim(),
          talento: data.talento.trim(),
        })
      }
    >
      <div className="campos">
        <Text
          label="Nome"
          value={data.nome}
          placeholder="Faroleiro"
          onChange={(nome) => set({ nome })}
        />
        <Text label="Uma frase" value={data.texto ?? ''} onChange={(texto) => set({ texto })} />
      </div>
      <Chips
        label="Dois atributos: quem joga aumenta um deles, e mais um livre"
        value={data.atributos}
        options={ATTRIBUTE_OPTIONS}
        max={2}
        onChange={(atributos) => set({ atributos })}
      />
      <div className="campos">
        <Choose
          label="Perícia treinada"
          value={data.pericia}
          options={SKILL_OPTIONS}
          onChange={(pericia) => set({ pericia })}
        />
        <Text
          label="Saber"
          value={data.saber}
          placeholder="Saber de Faróis"
          onChange={(saber) => set({ saber })}
        />
        <Text
          label="Talento que dá"
          value={data.talento}
          onChange={(talento) => set({ talento })}
        />
      </div>
    </EditorShell>
  );
}

// ---------- Classe ----------

const MAGICS: readonly (readonly [Magic, string])[] = [
  ['nenhuma', 'Não conjura'],
  ['tres', 'Conjurador, 3 magias por círculo'],
  ['quatro', 'Conjurador, 4 magias por círculo'],
  ['dois', 'Pouca magia: só os dois círculos mais altos'],
];
const TRAINING = [...WEAPONS, ...ARMORS].map((id) => [id, PROFICIENCY_NAMES[id]] as const);

function ClassEditor({ old, taken, newId, onSave, ...frame }: EditorProps<ClassData>) {
  const [id] = useState(() => old?.id ?? `x-${newId()}`);
  const [base, setBase] = useState<ClassData>(old ?? START_CLASS);
  const [data, setData] = useState<ClassDraft>(() => draftFrom(base));
  const set = (changes: Partial<ClassDraft>) => setData((now) => ({ ...now, ...changes }));
  const setFeature = (index: number, changes: Partial<ClassDraft['ganhos'][number]>) =>
    set({ ganhos: data.ganhos.map((one, at) => (at === index ? { ...one, ...changes } : one)) });
  return (
    <EditorShell
      {...frame}
      title={old ? `Editar ${old.nome}` : 'Criar classe'}
      missing={
        nameProblem(data.nome, taken) ||
        (data.chave.length === 0 ? 'Escolha o atributo principal.' : '')
      }
      onSave={() => onSave(classFrom(data, base, id))}
    >
      {!old && (
        <>
          <Choose
            label="Começar de uma cópia de"
            value={base.id}
            options={CLASSES.map((one) => [one.id, one.nome] as const)}
            onChange={(next) => {
              const from = CLASSES.find((one) => one.id === next);
              if (!from) return;
              setBase(from);
              setData((now) => ({ ...draftFrom(from), nome: now.nome, texto: now.texto }));
            }}
          />
          <p className="mut">
            Pegue a mais parecida. As armas, as defesas e os talentos sobem de nível como os dela, e
            você muda o resto aqui.
          </p>
        </>
      )}
      <div className="campos">
        <Text
          label="Nome"
          value={data.nome}
          placeholder="Caçador de Sangue"
          onChange={(nome) => set({ nome })}
        />
        <Text label="Uma frase" value={data.texto} onChange={(texto) => set({ texto })} />
        <Choose
          label="Vida por nível"
          value={data.pv}
          options={[6, 8, 10, 12].map((pv) => [pv, `${pv} PV`] as const)}
          onChange={(pv) => set({ pv })}
        />
      </div>
      <div role="group" aria-label="Emblema">
        <p className="mut mb-1">Emblema</p>
        <div className="emblemas">
          {CLASSES.map((one) => (
            <button
              key={one.id}
              type="button"
              aria-pressed={data.emblema === one.id}
              aria-label={`Emblema de ${one.nome}`}
              title={one.nome}
              onClick={() => set({ emblema: one.id })}
            >
              <ClassSigil id={one.id} size={36} />
            </button>
          ))}
        </div>
      </div>
      <Chips
        label="Atributo principal. Com mais de um, quem joga escolhe"
        value={data.chave}
        options={ATTRIBUTE_OPTIONS}
        max={4}
        onChange={(chave) => set({ chave })}
      />
      <Chips
        label="O que sabe usar"
        value={data.treinos}
        options={TRAINING}
        onChange={(treinos) => set({ treinos })}
      />
      <Chips
        label="Defesas em que começa melhor"
        value={data.boas}
        options={DEFENSES.map((one) => [one, PROFICIENCY_NAMES[one]] as const)}
        onChange={(boas) => set({ boas })}
      />
      <Chips
        label="Perícias que a classe já dá"
        value={data.treinadas}
        options={SKILL_OPTIONS}
        onChange={(treinadas) => set({ treinadas })}
      />
      <div className="contas">
        <Stepper
          label="Perícias a mais, à escolha de quem joga"
          value={data.pericias}
          max={10}
          onChange={(pericias) => set({ pericias })}
        />
      </div>

      <h3 className="h3 mt-3">Magia</h3>
      <div className="campos">
        <Choose
          label="Conjura?"
          value={data.magia}
          options={MAGICS}
          onChange={(magia) => set({ magia })}
        />
        {data.magia !== 'nenhuma' && (
          <>
            <Choose
              label="Tradição"
              value={data.tradicao}
              options={[['', 'Quem joga escolhe'], ...TRADITIONS]}
              onChange={(tradicao) => set({ tradicao })}
            />
            <Choose
              label="Atributo"
              value={data.atributoMagia}
              options={ATTRIBUTE_OPTIONS.slice(3)}
              onChange={(atributoMagia) => set({ atributoMagia })}
            />
            <label className="ckl">
              <input
                type="checkbox"
                checked={data.espontanea}
                onChange={(event) => set({ espontanea: event.target.checked })}
              />
              Conjura sem preparar antes
            </label>
          </>
        )}
      </div>

      <h3 className="h3 mt-3">Habilidades por nível</h3>
      {data.ganhos.map((one, index) => (
        <div key={index} className="habilidade">
          <Choose
            label="Nível"
            value={one.nivel}
            options={LEVELS}
            onChange={(nivel) => setFeature(index, { nivel })}
          />
          <Text label="Nome" value={one.nome} onChange={(nome) => setFeature(index, { nome })} />
          <button
            type="button"
            className="lnk ruim"
            aria-label={`Tirar ${one.nome || 'habilidade'}`}
            onClick={() => set({ ganhos: data.ganhos.filter((_, at) => at !== index) })}
          >
            Tirar
          </button>
          <Text
            label="O que faz"
            rows={2}
            value={one.texto}
            onChange={(texto) => setFeature(index, { texto })}
          />
        </div>
      ))}
      <button
        type="button"
        className="btn justify-self-start"
        onClick={() => set({ ganhos: [...data.ganhos, { nivel: 1, nome: '', texto: '' }] })}
      >
        Mais uma habilidade
      </button>

      <h3 className="h3 mt-3">Caminhos</h3>
      <div className="campos">
        <Text
          label="Como se chama a escolha"
          value={data.rotulo}
          placeholder="Ordem, juramento, escola"
          onChange={(rotulo) => set({ rotulo })}
        />
        <Text
          label="As opções, uma por linha. Em branco, a classe não tem"
          rows={3}
          value={data.opcoes}
          onChange={(opcoes) => set({ opcoes })}
        />
      </div>
    </EditorShell>
  );
}

// ---------- Talento, magia, arma e item ----------

const TRADITIONS = [
  ['arcana', 'Arcana'],
  ['divina', 'Divina'],
  ['ocultista', 'Ocultista'],
  ['primal', 'Primal'],
] as const;
const LETTERS = [
  ['a', 'Arcana'],
  ['d', 'Divina'],
  ['o', 'Ocultista'],
  ['p', 'Primal'],
] as const;
export const FEAT_KINDS: readonly (readonly [FeatKind, string])[] = [
  ['classe', 'De classe'],
  ['ancestralidade', 'De ancestralidade'],
  ['pericia', 'De perícia'],
  ['geral', 'Geral'],
];

function FeatEditor({
  old,
  start,
  taken,
  newId: _newId,
  onSave,
  ...frame
}: EditorProps<FeatEntry> & { start?: Partial<FeatEntry> | undefined }) {
  const [data, setData] = useState<FeatEntry>(old ?? { ...BLANK_ENTRIES.talentos, ...start });
  const set = (changes: Partial<FeatEntry>) => setData({ ...data, ...changes });
  return (
    <EditorShell
      {...frame}
      title={old ? `Editar ${old.name}` : 'Criar talento'}
      missing={nameProblem(data.name, taken)}
      onSave={() => onSave({ ...data, name: data.name.trim() })}
    >
      <div className="campos">
        <Text label="Nome" value={data.name} onChange={(name) => set({ name })} />
        <Choose
          label="Tipo"
          value={data.kind}
          options={FEAT_KINDS}
          onChange={(kind) => set({ kind })}
        />
        <Choose
          label="A partir do nível"
          value={data.level}
          options={LEVELS}
          onChange={(level) => set({ level })}
        />
        <Choose
          label="Custo"
          value={data.actions}
          options={COSTS}
          onChange={(actions) => set({ actions })}
        />
        <Text
          label="O que pede, se pedir"
          value={data.needs}
          placeholder="treinado em Atletismo"
          onChange={(needs) => set({ needs })}
        />
        <Text
          label="O que faz"
          rows={4}
          value={data.text ?? ''}
          onChange={(text) => set({ text })}
        />
      </div>
    </EditorShell>
  );
}

function SpellEditor({
  old,
  start,
  taken,
  newId: _newId,
  onSave,
  ...frame
}: EditorProps<SpellEntry> & { start?: Partial<SpellEntry> | undefined }) {
  const [data, setData] = useState<SpellEntry>(old ?? { ...BLANK_ENTRIES.magias, ...start });
  const [damage, setDamage] = useState('');
  const set = (changes: Partial<SpellEntry>) => setData({ ...data, ...changes });
  return (
    <EditorShell
      {...frame}
      title={old ? `Editar ${old.name}` : 'Criar magia'}
      missing={nameProblem(data.name, taken)}
      onSave={() =>
        onSave({
          ...data,
          name: data.name.trim(),
          // A ficha acha o dano no texto, como nas do livro.
          text: damage.trim() ? `Dano ${damage.trim()}. ${data.text}`.trim() : data.text,
        })
      }
    >
      <div className="campos">
        <Text label="Nome" value={data.name} onChange={(name) => set({ name })} />
        <Choose
          label="Círculo"
          value={data.level}
          options={[
            [0, 'Truque'],
            ...LEVELS.slice(0, 10).map(([level]) => [level, `${level}º círculo`] as const),
          ]}
          onChange={(level) => set({ level })}
        />
        <Choose
          label="Custo"
          value={data.actions}
          options={COSTS.slice(1)}
          onChange={(actions) => set({ actions })}
        />
        <Choose
          label="Defesa do alvo"
          value={data.defense}
          options={[
            ['', 'Nenhuma'],
            ['CA', 'CA, com ataque de magia'],
            ['Fortitude', 'Fortitude'],
            ['Reflexos', 'Reflexos'],
            ['Vontade', 'Vontade'],
          ]}
          onChange={(defense) =>
            set({
              defense,
              traits: [
                ...data.traits.filter((one) => one !== 'ataque'),
                ...(defense === 'CA' ? ['ataque'] : []),
              ],
            })
          }
        />
        <Text
          label={old ? 'Pôr dano no texto' : 'Dano, se der'}
          value={damage}
          placeholder="2d6"
          onChange={setDamage}
        />
        <Text
          label="Alcance"
          value={data.range}
          placeholder="9 m"
          onChange={(range) => set({ range })}
        />
        <Text label="Alvo ou área" value={data.target} onChange={(target) => set({ target })} />
        <Text label="Duração" value={data.duration} onChange={(duration) => set({ duration })} />
      </div>
      <Chips
        label="Tradições que têm a magia"
        value={LETTERS.map(([id]) => id).filter((id) => data.traditions.includes(id))}
        options={LETTERS}
        onChange={(list) => set({ traditions: list.join('') })}
      />
      <label className="ckl">
        <input
          type="checkbox"
          checked={data.focus}
          onChange={(event) => set({ focus: event.target.checked, level: Math.max(1, data.level) })}
        />
        É magia de foco: gasta um ponto de foco, não um espaço
      </label>
      <Text label="O que faz" rows={5} value={data.text} onChange={(text) => set({ text })} />
    </EditorShell>
  );
}

function WeaponEditor({ old, taken, newId: _newId, onSave, ...frame }: EditorProps<WeaponEntry>) {
  const [data, setData] = useState<WeaponEntry>(old ?? BLANK_ENTRIES.armas);
  const [traits, setTraits] = useState(data.traits.join(', '));
  const set = (changes: Partial<WeaponEntry>) => setData({ ...data, ...changes });
  return (
    <EditorShell
      {...frame}
      title={old ? `Editar ${old.name}` : 'Criar arma'}
      missing={nameProblem(data.name, taken)}
      onSave={() => onSave({ ...data, name: data.name.trim(), traits: words(traits) })}
    >
      <div className="campos">
        <Text label="Nome" value={data.name} onChange={(name) => set({ name })} />
        <Choose
          label="Proficiência"
          value={data.category}
          options={(['desarmado', 'simples', 'marcial', 'avancada'] as const).map(
            (id) => [id, PROFICIENCY_NAMES[id]] as const,
          )}
          onChange={(category) => set({ category })}
        />
        <Choose
          label="Dado de dano"
          value={data.die}
          options={['1d4', '1d6', '1d8', '1d10', '1d12'].map((one) => [one, one] as const)}
          onChange={(die) => set({ die })}
        />
        <Choose
          label="Tipo de dano"
          value={data.damage}
          options={['cortante', 'perfurante', 'esmagamento', 'fogo', 'frio', 'elétrico'].map(
            (one) => [one, one] as const,
          )}
          onChange={(damage) => set({ damage })}
        />
        <Text
          label="Alcance, se for à distância"
          value={data.range}
          placeholder="18 m"
          onChange={(range) => set({ range })}
        />
        <Text
          label="Traços, separados por vírgula"
          value={traits}
          placeholder="ágil, acuidade"
          onChange={setTraits}
        />
      </div>
      <p className="mut">
        A ficha entende <b>ágil</b>, <b>acuidade</b>, <b>arremesso</b>, <b>mortal d8</b> e{' '}
        <b>fatal d10</b> nas contas.
      </p>
    </EditorShell>
  );
}

function GearEditor({ old, taken, newId: _newId, onSave, ...frame }: EditorProps<GearEntry>) {
  const [data, setData] = useState<GearEntry>(old ?? BLANK_ENTRIES.itens);
  const set = (changes: Partial<GearEntry>) => setData({ ...data, ...changes });
  return (
    <EditorShell
      {...frame}
      title={old ? `Editar ${old.name}` : 'Criar item'}
      missing={nameProblem(data.name, taken)}
      onSave={() => onSave({ ...data, name: data.name.trim() })}
    >
      <div className="campos">
        <Text label="Nome" value={data.name} onChange={(name) => set({ name })} />
        <Choose
          label="Volume"
          value={data.bulk}
          options={[[0, 'Não pesa'], [0.1, 'Leve'], ...LEVELS.slice(0, 6)]}
          onChange={(bulk) => set({ bulk })}
        />
        <Text
          label="Preço"
          value={data.price}
          placeholder="5 PO"
          onChange={(price) => set({ price })}
        />
        <Text
          label="O que faz"
          rows={3}
          value={data.text ?? ''}
          onChange={(text) => set({ text })}
        />
      </div>
    </EditorShell>
  );
}

/** O editor de cada tipo de criação. */
export function CreationEditor({
  kind,
  old,
  start,
  values,
  ...props
}: Omit<EditorProps<Entry>, 'taken' | 'old'> & {
  kind: CreationKind;
  old?: Entry | undefined;
  /** Com o que começa: o nível do talento que falta, o círculo da magia. */
  start?: Partial<FeatEntry> | Partial<SpellEntry> | undefined;
  values: SheetValues;
}) {
  const book: readonly { nome: string }[] =
    kind === 'classes' ? CLASSES : kind === 'ancestralidades' ? ANCESTRIES : [];
  const names = new Set(
    [
      ...entriesOf(values, kind)
        .filter((one) => one !== old)
        .map(entryName),
      ...book.map((one) => one.nome),
    ]
      .map(plain)
      .filter((name) => !old || name !== plain(entryName(old))),
  );
  const common = { ...props, taken: (name: string) => names.has(plain(name)) };
  switch (kind) {
    case 'ancestralidades':
      return <AncestryEditor {...common} old={old as AncestryData | undefined} />;
    case 'antecedentes':
      return <BackgroundEditor {...common} old={old as BackgroundData | undefined} />;
    case 'classes':
      return <ClassEditor {...common} old={old as ClassData | undefined} />;
    case 'talentos':
      return (
        <FeatEditor
          {...common}
          old={old as FeatEntry | undefined}
          start={start as Partial<FeatEntry> | undefined}
        />
      );
    case 'magias':
      return (
        <SpellEditor
          {...common}
          old={old as SpellEntry | undefined}
          start={start as Partial<SpellEntry> | undefined}
        />
      );
    case 'armas':
      return <WeaponEditor {...common} old={old as WeaponEntry | undefined} />;
    case 'itens':
      return <GearEditor {...common} old={old as GearEntry | undefined} />;
  }
}

/** A área de criar, no Códice: o que dá para inventar e o que já foi inventado. */
export function CreationShelf({
  values,
  onOpen,
}: {
  values: SheetValues;
  onOpen: (kind: CreationKind, old?: Entry) => void;
}) {
  const made = KINDS.map(([kind, name]) => [kind, name, entriesOf(values, kind)] as const).filter(
    ([, , list]) => list.length > 0,
  );
  return (
    <div className="grid gap-5">
      <p className="mut">
        O que você cria fica guardado nesta ficha e aparece nas listas junto do livro.
      </p>
      <div className="grade2">
        {KINDS.map(([kind, name, text]) => (
          <CreateCard key={kind} title={name} text={text} onClick={() => onOpen(kind)} />
        ))}
      </div>
      {made.map(([kind, name, list]) => (
        <div key={kind}>
          <h3 className="h3">{name}</h3>
          <div className="fl">
            {list.map((entry) => (
              <button
                key={entryName(entry)}
                type="button"
                className="fr"
                onClick={() => onOpen(kind, entry)}
              >
                <span className="nm">
                  <b>{entryName(entry)}</b>
                </span>
                <span className="btn">Editar</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
export type { Entry };
