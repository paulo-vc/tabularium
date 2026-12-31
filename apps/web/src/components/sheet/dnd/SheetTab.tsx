import { useState } from 'react';
import {
  ABILITIES,
  ABILITY_NAMES,
  ABILITY_SHORT,
  decimal,
  EXPERIENCE,
  signed,
  SKILLS,
  type ArmorKind,
} from './book';
import { Attacks } from './Attacks';
import { classLine, omit, type Sheet } from './rules';
import { COINS, type Coin, type StoryField } from './character';
import { useDnd, useRolls } from './context';
import { Stroke } from './icons';
import { Life } from './Life';
import {
  Check,
  IconButton,
  Labeled,
  NumberInput,
  Section,
  Select,
  TextInput,
  Window,
} from './parts';

const center = { textAlign: 'center' } as const;
const DOTS: Record<number, string> = { 0: '', 0.5: 'h', 1: 'f', 2: 'e' };

/** Os seis atributos em corrente, cada um com a resistência e as perícias dele. */
function Abilities() {
  const { character, sheet, update, open } = useDnd();
  const { disadvantage } = sheet;
  return (
    <section aria-label="Atributos, resistências e perícias">
      <div className="fx has">
        <h2 className="fc">Atributos</h2>
        <div className="end">
          <IconButton
            icon="lapis"
            label="Editar atributos e perícias"
            onClick={() => open(<AbilitiesDialog />)}
          />
        </div>
      </div>
      <div className="chain">
        {ABILITIES.map((id) => {
          const name = ABILITY_NAMES[id];
          const save = sheet.saves[id];
          return (
            <div key={id} className="abr">
              <Check
                name={`Teste de ${name}`}
                value={sheet.mods[id]}
                disadvantage={disadvantage.checks}
                className="abb"
                title={`${name}: ${sheet.scoreReason[id]}`}
              >
                <small className="fc">{ABILITY_SHORT[id]}</small>
                <b className="fc">{sheet.scores[id]}</b>
                <i>{signed(sheet.mods[id])}</i>
              </Check>
              <Check
                name={`Resistência de ${name}`}
                value={save.value}
                disadvantage={id === 'des' ? disadvantage.dexterity : disadvantage.saves}
                className={`svc fc ${save.proficient ? 'on' : ''}`}
                title={`Resistência de ${name}${save.proficient ? ', proficiente' : ''}`}
              >
                {signed(save.value)}
              </Check>
              <div className="skb">
                {SKILLS.filter(({ ability }) => ability === id).map((skill) => {
                  const { value, rank } = sheet.skills[skill.id] ?? { value: 0, rank: 0 };
                  const noisy = skill.id === 'furtividade' && sheet.stealthPenalty;
                  return (
                    <Check
                      key={skill.id}
                      name={skill.name}
                      value={value}
                      disadvantage={disadvantage.checks || noisy}
                      why={noisy ? 'A armadura atrapalha a Furtividade.' : undefined}
                      className="sk"
                      title={skill.text}
                    >
                      <span className={`dot ${DOTS[rank] ?? ''}`} />
                      <span>{skill.name}</span>
                      <b>{signed(value)}</b>
                    </Check>
                  );
                })}
                {id === 'con' && (
                  <p className="dim px-1 text-[.92rem]">
                    Constituição não tem perícia. Segura a vida e a concentração.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="dim mt-3 text-[.88rem]">
        Círculo colorido: resistência proficiente. Ponto cheio: perícia proficiente; com anel,
        dobrada.
        {Object.keys(character.skillRanks).length > 0 && (
          <>
            {' '}
            <button
              type="button"
              className="lk ac"
              onClick={() =>
                update('Perícias', (now) => {
                  now.skillRanks = {};
                })
              }
            >
              Desfazer ajustes à mão
            </button>
          </>
        )}
      </p>
    </section>
  );
}

const ADJUSTMENTS = [
  ['ca', 'CA'],
  ['iniciativa', 'Iniciativa'],
  ['deslocamento', 'Deslocamento (m)'],
  ['pv', 'PV máximos'],
  ['ataque', 'Ataques'],
  ['resistencias', 'Resistências'],
  ['cd', 'CD de magia'],
  ['proficiencia', 'Proficiência'],
] as const;

export function AbilitiesDialog() {
  const { character, sheet, update } = useDnd();
  const adjust = (id: string, value: number) =>
    update(`ajuste ${id}`, (now) => {
      if (value) now.adjust[id] = value;
      else now.adjust = omit(now.adjust, [id]);
    });
  return (
    <Window title="Atributos e perícias">
      <p className="dim mb-3">
        Aqui vai o valor base, sem raça e sem melhorias. O resto a ficha soma.
      </p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {ABILITIES.map((id) => (
          <label key={id} className="text-center">
            <span className="lab fc">{ABILITY_SHORT[id]}</span>
            <NumberInput
              value={character.base[id]}
              min={1}
              max={30}
              aria-label={ABILITY_NAMES[id]}
              style={{ ...center, fontWeight: 700 }}
              onChange={(value) =>
                update(`base ${id}`, (now) => {
                  now.base[id] = value;
                })
              }
            />
            <span className="dim text-[.9rem]">fica {sheet.scores[id]}</span>
          </label>
        ))}
      </div>
      <h3 className="fc mt-5 mb-1">Ajuste nos atributos</h3>
      <p className="dim mb-2 text-[.95rem]">Bênção, maldição ou regra da mesa.</p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {ABILITIES.map((id) => (
          <label key={id}>
            <span className="lab text-center">{ABILITY_SHORT[id]}</span>
            <NumberInput
              value={character.adjust[id] ?? 0}
              min={-20}
              max={20}
              aria-label={`Ajuste de ${ABILITY_NAMES[id]}`}
              style={center}
              onChange={(value) => adjust(id, value)}
            />
          </label>
        ))}
      </div>
      <h3 className="fc mt-5 mb-1">Perícias</h3>
      <p className="dim mb-2 text-[.95rem]">
        Use só para fugir do que classe, raça e antecedente dão.
      </p>
      <div className="grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
        {SKILLS.map(({ id, name }) => (
          <label key={id} className="flex items-center gap-2">
            <span className="flex-1">{name}</span>
            <span className="w-[150px]">
              <Select
                label={name}
                value={String(character.skillRanks[id] ?? '')}
                options={[
                  ['', 'Automático'],
                  ['0', 'Sem'],
                  ['1', 'Proficiente'],
                  ['2', 'Dobrada'],
                ]}
                onChange={(value) =>
                  update('Perícias', (now) => {
                    if (value) now.skillRanks[id] = Number(value);
                    else now.skillRanks = omit(now.skillRanks, [id]);
                  })
                }
              />
            </span>
          </label>
        ))}
      </div>
      <h3 className="fc mt-5 mb-2">Outros ajustes</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ADJUSTMENTS.map(([id, name]) => (
          <Labeled key={id} label={name}>
            <NumberInput
              value={character.adjust[id] ?? 0}
              min={-99}
              max={200}
              step={id === 'deslocamento' ? 0.5 : 1}
              aria-label={`Ajuste: ${name}`}
              onChange={(value) => adjust(id, value)}
            />
          </Labeled>
        ))}
      </div>
    </Window>
  );
}

// ---------- O anel ----------

const hexagon = (radius: number) =>
  Array.from({ length: 6 }, (_, at) => {
    const angle = (at * Math.PI) / 3;
    return `${175 + radius * Math.cos(angle)},${175 + radius * Math.sin(angle)}`;
  }).join(' ');
const PLACES = [
  [50, 13],
  [82, 31.5],
  [82, 68.5],
  [50, 87],
  [18, 68.5],
  [18, 31.5],
] as const;

function Hex({
  place,
  value,
  name,
  big = false,
  title,
  onClick,
}: {
  place: 0 | 1 | 2 | 3 | 4 | 5;
  value: string | number;
  name: string;
  big?: boolean;
  title?: string;
  onClick?: (() => void) | undefined;
}) {
  const [left, top] = PLACES[place];
  const props = {
    className: `hex ${big ? 'big' : ''}`,
    style: { left: `${left}%`, top: `${top}%` },
    title,
  };
  const inside = (
    <>
      <b className="fc">{value}</b>
      <small>{name}</small>
    </>
  );
  return onClick ? (
    <button type="button" {...props} onClick={onClick}>
      {inside}
    </button>
  ) : (
    <div {...props}>{inside}</div>
  );
}

/** O retrato no meio, com os seis números que mais se usa em volta. */
function Ring() {
  const { sheet, open, portraitPicker, rollInitiative } = useDnd();
  const { on } = useRolls();
  const caster = [...sheet.casting].sort((a, b) => b.dc - a.dc)[0];
  return (
    <div className="anel">
      <svg className="fr" viewBox="0 0 350 350" fill="none" stroke="var(--ln2)" aria-hidden>
        <circle cx="175" cy="175" r="118" strokeWidth="1.2" strokeDasharray="2 7" />
        <circle cx="175" cy="175" r="86" strokeWidth="1.2" />
        <polygon points={hexagon(99)} strokeWidth="1.4" />
        <polygon points={hexagon(93)} strokeWidth=".7" opacity=".7" />
        {hexagon(99)
          .split(' ')
          .map((point) => (
            <path
              key={point}
              transform={`translate(${point.replace(',', ' ')}) rotate(45)`}
              d="M-4-4h8v8h-8z"
              fill="var(--ac)"
              stroke="none"
            />
          ))}
      </svg>
      {portraitPicker}
      <Hex
        place={0}
        big
        value={sheet.ca}
        name="CA"
        title="Ver a conta"
        onClick={() =>
          open(
            <Window title={`CA ${sheet.ca}`} width={440}>
              <p>{sheet.caReason}.</p>
              {sheet.clumsy && (
                <p className="ac mt-2">
                  Você não é proficiente nesta armadura ou escudo: desvantagem em ataques, testes e
                  resistências de Força e Destreza, e sem conjurar.
                </p>
              )}
              <p className="dim mt-2">Para mudar, equipe a armadura na aba Itens.</p>
            </Window>,
          )
        }
      />
      <Hex
        place={1}
        value={signed(sheet.initiative)}
        name="Iniciativa"
        title="Rolar iniciativa"
        onClick={on ? rollInitiative : undefined}
      />
      <Hex place={2} value={decimal(sheet.speed)} name="metros" title="Deslocamento por turno" />
      <Hex place={3} value={signed(sheet.proficiency)} name="Proficiência" />
      <Hex
        place={4}
        value={sheet.perception}
        name="Percepção"
        title="Percepção passiva"
        onClick={() =>
          open(
            <Window title="Sentidos passivos" width={420}>
              <p>
                Percepção {sheet.perception}, Investigação {sheet.investigation} e Intuição{' '}
                {sheet.insight}.
              </p>
              <p className="dim mt-2">
                O mestre usa sem você rolar: é 10 mais o bônus da perícia.
                {sheet.darkvision > 0 &&
                  ` Você enxerga no escuro até ${decimal(sheet.darkvision)} m.`}
              </p>
            </Window>,
          )
        }
      />
      {caster ? (
        <Hex place={5} value={caster.dc} name="CD magia" title="CD das suas magias" />
      ) : (
        <Hex
          place={5}
          value={sheet.attacksPerAction}
          name={sheet.attacksPerAction > 1 ? 'ataques' : 'ataque'}
          title="Ataques na ação de Atacar"
        />
      )}
    </div>
  );
}

// ---------- As outras partes ----------

function Pending() {
  const { sheet, go } = useDnd();
  const [all, setAll] = useState(false);
  const { todo } = sheet;
  if (todo.length === 0) return null;
  return (
    <Section title="Falta escolher">
      {(all ? todo : todo.slice(0, 5)).map((one) => (
        <button key={one.id} type="button" className="todo row" onClick={() => go(one.go)}>
          {one.text}
        </button>
      ))}
      {todo.length > 5 && (
        <button type="button" className="lk ac mt-1" onClick={() => setAll(!all)}>
          {all ? 'Mostrar menos' : `Mostrar as outras ${todo.length - 5}`}
        </button>
      )}
    </Section>
  );
}

const COIN_NAMES: Record<Coin, [short: string, text: string]> = {
  pl: ['PL', 'Platina: vale 10 PO'],
  po: ['PO', 'Ouro'],
  pe: ['PE', 'Electro: vale meio PO'],
  pp: ['PP', 'Prata: 10 valem 1 PO'],
  pc: ['PC', 'Cobre: 100 valem 1 PO'],
};
export function Coins() {
  const { character, update } = useDnd();
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {COINS.map((coin) => {
        const [short, text] = COIN_NAMES[coin];
        return (
          <label key={coin} className="bag" title={text}>
            <svg
              viewBox="0 0 74 80"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden
            >
              <path
                fill="var(--pan2)"
                d="M29 20C16 30 5 45 5 58c0 13 10 19 32 19s32-6 32-19c0-13-11-28-24-38z"
              />
              <path
                fill="var(--pan2)"
                d="M27 19c-3-6-8-9-6-13 4-3 6 2 9 1 2-4 5-5 7-5s5 1 7 5c3 1 5-4 9-1 2 4-3 7-6 13z"
              />
              <path strokeWidth="3" stroke="var(--ac)" d="M27 20q10 4 20 0" />
            </svg>
            <NumberInput
              value={character.coins[coin]}
              max={9_999_999}
              aria-label={text}
              onChange={(value) =>
                update(`Moedas ${coin}`, (now) => {
                  now.coins[coin] = value;
                })
              }
            />
            <small>{short}</small>
          </label>
        );
      })}
    </div>
  );
}

/** Um texto solto da ficha: os da história, idiomas, ferramentas… */
export function StoryInput({
  id,
  label,
  strong = false,
  ...rest
}: {
  id: StoryField;
  label: string;
  strong?: boolean;
  area?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  const { character, update } = useDnd();
  return (
    <label className="block">
      <span className={`lab ${strong ? 'fc' : ''}`}>{label}</span>
      <TextInput
        value={character.story[id]}
        onChange={(value) =>
          update(`campo ${id}`, (now) => {
            now.story[id] = value;
          })
        }
        {...rest}
      />
    </label>
  );
}

const Personality = () => (
  <Section title="Personalidade">
    <div className="grid gap-3 sm:grid-cols-2">
      <StoryInput id="tracos" label="Traços" strong area rows={3} />
      <StoryInput id="ideais" label="Ideais" strong area rows={3} />
      <StoryInput id="vinculos" label="Vínculos" strong area rows={3} />
      <StoryInput id="defeitos" label="Defeitos" strong area rows={3} />
    </div>
  </Section>
);

const ARMOR_NAMES: Record<ArmorKind, string> = {
  leve: 'leves',
  media: 'médias',
  pesada: 'pesadas',
  escudo: 'escudos',
};
function weaponNames(
  { simpleWeapons, martialWeapons, weapons }: Sheet,
  nameOf: (id: string) => { name: string; martial: boolean } | undefined,
) {
  const kinds = [simpleWeapons && 'simples', martialWeapons && 'marciais'].filter(
    (one) => one !== false,
  );
  const single = [...weapons].flatMap((id) => {
    const weapon = nameOf(id);
    if (martialWeapons || (simpleWeapons && weapon && !weapon.martial)) return [];
    return [weapon?.name.toLowerCase() ?? id];
  });
  return [...kinds, ...single].join(', ') || 'nenhuma';
}
function Proficiencies() {
  const { sheet, library } = useDnd();
  const line = (label: string, text: string) =>
    text && (
      <p className="mt-1 first:mt-0">
        <b>{label}:</b> <span className="dim">{text}</span>
      </p>
    );
  return (
    <Section title="Proficiências">
      {line('Armaduras', [...sheet.armor].map((id) => ARMOR_NAMES[id]).join(', ') || 'nenhuma')}
      {line(
        'Armas',
        weaponNames(sheet, (id) => {
          const gear = library.gearById.get(id);
          return gear && { name: gear.name, martial: gear.weapon === 'marcial' };
        }),
      )}
      {line('Da classe e raça', sheet.tools.join(', '))}
      {line('Idiomas certos', sheet.languages.join(', '))}
      <div className="mt-3 grid gap-3">
        <StoryInput
          id="idiomas"
          label="Outros idiomas"
          placeholder={
            sheet.race?.languages.some((one) => one.includes('escolha'))
              ? 'A raça dá mais uma língua'
              : 'Élfico, Dracônico'
          }
        />
        <StoryInput
          id="ferramentas"
          label="Outras ferramentas"
          placeholder="Do antecedente e de talentos"
        />
      </div>
    </Section>
  );
}

function Header() {
  const { character, sheet, name, rename, update, go, library } = useDnd();
  const { level, race, subrace } = sheet;
  const next = EXPERIENCE[level];
  const before = EXPERIENCE[level - 1] ?? 0;
  const done = next
    ? Math.max(0, Math.min(100, ((character.experience - before) / (next - before)) * 100))
    : 100;
  const part = (label: string, text: string, target: string) => (
    <div className="flex-[1_1_84px]">
      <span className="lab">{label}</span>
      <button type="button" className="lk text-[1.08rem]" onClick={() => go(target)}>
        {text || 'Escolher'}
      </button>
    </div>
  );
  return (
    <div className="pan mb-5">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <label className="flex-[2_1_240px]">
          <span className="lab">Nome</span>
          {rename ? (
            <TextInput
              className="fd !text-[1.35rem]"
              value={name}
              placeholder="Quem é você?"
              maxLength={100}
              onChange={(text) => text.trim() && rename(text)}
            />
          ) : (
            <span className="fd block text-[1.35rem]">{name}</span>
          )}
        </label>
        {part(
          'Raça',
          (subrace && race?.id !== 'humano' ? subrace.name : race?.name) ?? '',
          'origem',
        )}
        {part('Classe', classLine(sheet, library), 'poderes')}
        {part('Antecedente', character.background, 'origem')}
        <button
          type="button"
          className={`b ${level && next && character.experience >= next ? 'p' : ''}`}
          disabled={level >= 20}
          onClick={() => go('nivel')}
        >
          <Stroke name="cima" size={18} />
          Subir de nível
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <b className="fc whitespace-nowrap">Nível {level}</b>
        <div className="h-[7px] flex-[1_1_120px] overflow-hidden rounded-full border border-(--ln) bg-(--bg)">
          <div className="h-full bg-(--ac)" style={{ width: `${done}%` }} />
        </div>
        <label className="flex items-center gap-2">
          <span className="dim">XP</span>
          <NumberInput
            value={character.experience}
            max={9_999_999}
            aria-label="Pontos de experiência"
            style={{ width: 92, textAlign: 'right' }}
            onChange={(value) =>
              update('XP', (now) => {
                now.experience = value;
              })
            }
          />
        </label>
        <span className="dim whitespace-nowrap">
          {next ? `de ${next.toLocaleString('pt-BR')}` : 'no máximo'}
        </span>
      </div>
    </div>
  );
}

export function SheetTab() {
  return (
    <>
      <Header />
      <div className="ficha-colunas">
        <div>
          <Abilities />
        </div>
        <div>
          <Ring />
          <Life />
          <Attacks />
        </div>
        <div>
          <Pending />
          <Personality />
          <Proficiencies />
          <Section title="Moedas">
            <Coins />
          </Section>
        </div>
      </div>
    </>
  );
}
