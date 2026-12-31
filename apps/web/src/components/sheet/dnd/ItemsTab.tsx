import { useState, type ReactNode } from 'react';
import {
  ABILITIES,
  ABILITY_NAMES,
  matches,
  RARITIES,
  type Ability,
  type Effect,
  type Gear,
  type MagicItem,
} from './book';
import type { Item } from './character';
import { useDnd, useRolls } from './context';
import { Icon } from './icons';
import {
  gearItem,
  gearText,
  goldOf,
  isMagic,
  magicItem,
  pay,
  priceText,
  receive,
  stack,
  weightText,
} from './items';
import {
  IconButton,
  Labeled,
  MoreList,
  NumberInput,
  SearchBox,
  Section,
  Select,
  TextInput,
  Window,
} from './parts';
import { effectOf, heal } from './rules';
import { Coins } from './SheetTab';

const POTIONS = ['pocao-cura', 'm-potion-of-healing'];
const isWar = ({ group }: Item) => group === 'Armas' || group === 'Armaduras';

export function ItemsTab() {
  const { character, sheet, library, update, open, say, newId, spend } = useDnd();
  const { roll, on } = useRolls();
  const [search, setSearch] = useState('');
  const { items } = character;
  const gearOf = (item: Item) => library.gearById.get(item.ref ?? '');
  const found = items.filter((item) =>
    matches(search, item.name, item.note, gearOf(item)?.english),
  );
  const rest = found.filter(({ equipped }) => !equipped);
  const groups = [
    ['Em uso', found.filter(({ equipped }) => equipped)],
    ['Armas e armaduras', rest.filter(isWar)],
    ['Itens mágicos', rest.filter((item) => isMagic(item) && !isWar(item))],
    ['Mochila', rest.filter((item) => !isWar(item) && !isMagic(item))],
  ] as const;
  /** Vestir uma armadura tira a outra; o escudo não conta. */
  const equip = (item: Item) =>
    update('Equipar', (now) => {
      const on = !item.equipped;
      const armor = gearOf(item)?.armor;
      for (const one of now.items) {
        const other = gearOf(one)?.armor;
        if (one.id === item.id) one.equipped = on;
        else if (on && armor && other && (armor === 'escudo') === (other === 'escudo')) {
          one.equipped = false;
        }
      }
    });
  const change = (item: Item, by: number) =>
    update('Quantidade', (now) => {
      const one = now.items.find(({ id }) => id === item.id);
      if (one) one.count = Math.max(0, one.count + by);
    });
  const drink = (item: Item) => {
    spend('acao');
    update('Beber poção', (now) => {
      const one = now.items.find(({ id }) => id === item.id);
      if (one) one.count -= 1;
      now.items = now.items.filter(({ id, count }) => id !== item.id || count > 0);
    });
    roll(item.name, '2d4+2', {
      then: (total) => update('Beber poção', (now) => heal(now, sheet.hpMax, total)),
    });
  };
  const full = sheet.capacity > 0 ? sheet.load / sheet.capacity : 0;
  return (
    <div className="lado">
      <div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="b p" onClick={() => open(<Shop />)}>
            <Icon name="bolsa" size={18} />
            Loja
          </button>
          <button type="button" className="b" onClick={() => open(<MagicShelf />)}>
            <Icon name="gema" size={18} />
            Itens mágicos
          </button>
          <button
            type="button"
            className="b"
            onClick={() => {
              const id = newId();
              update('Item', (now) => {
                now.items.push({ id, name: 'Item novo', count: 1, weight: 0 });
              });
              open(<ItemDialog id={id} />);
            }}
          >
            Item seu
          </button>
          {items.length > 8 && (
            <SearchBox value={search} onChange={setSearch} label="Buscar na mochila" />
          )}
        </div>
        {items.length === 0 && (
          <Section title="Mochila">
            <p>Vazia. Compre na loja ou crie um item.</p>
          </Section>
        )}
        {groups.map(
          ([title, list]) =>
            list.length > 0 && (
              <Section key={title} title={title}>
                {list.map((item) => {
                  const gear = gearOf(item);
                  const magic = library.magicById.get(item.ref ?? '');
                  const potion = POTIONS.includes(item.ref ?? '');
                  const usable = !potion && (gear?.weapon || gear?.armor || magic || item.effect);
                  return (
                    <div
                      key={item.id}
                      className="row flex flex-wrap items-center gap-x-2 gap-y-1 py-2"
                    >
                      <button
                        type="button"
                        className="lk min-w-[150px] flex-1"
                        onClick={() => open(<ItemDialog id={item.id} />)}
                      >
                        {item.name}
                        {item.magic ? ` +${item.magic}` : ''}
                        {item.attunes && (
                          <span className={`tag ml-2 ${item.attuned ? 'hot' : ''}`}>
                            {item.attuned ? 'sintonizado' : 'pede sintonia'}
                          </span>
                        )}
                        <span className="dim block text-[.92rem] leading-tight font-medium">
                          {[
                            gear
                              ? gearText(gear)
                              : magic && `${magic.group}, ${magic.rarity.toLowerCase()}`,
                            item.weight > 0 && weightText(item.weight * item.count),
                            item.note,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </button>
                      <div className="flex items-center">
                        <IconButton
                          icon="menos"
                          label={`Menos um: ${item.name}`}
                          disabled={item.count < 1}
                          onClick={() => change(item, -1)}
                        />
                        <b className="min-w-7 text-center">{item.count}</b>
                        <IconButton
                          icon="mais"
                          label={`Mais um: ${item.name}`}
                          onClick={() => change(item, 1)}
                        />
                      </div>
                      {potion && on && (
                        <button
                          type="button"
                          className="b s p"
                          disabled={item.count < 1}
                          onClick={() => drink(item)}
                        >
                          Beber
                        </button>
                      )}
                      {usable && (
                        <button
                          type="button"
                          className={`b s ${item.equipped ? 'sel' : ''}`}
                          aria-pressed={item.equipped === true}
                          aria-label={`Usar ${item.name}`}
                          onClick={() => {
                            if (!item.equipped && item.attunes && !item.attuned) {
                              say('Precisa de sintonia: abra o item e marque');
                            }
                            equip(item);
                          }}
                        >
                          {item.equipped ? 'Em uso' : 'Usar'}
                        </button>
                      )}
                      <IconButton
                        icon="lixo"
                        label={`Jogar fora ${item.name}`}
                        onClick={() => {
                          update('Jogar fora', (now) => {
                            now.items = now.items.filter(({ id }) => id !== item.id);
                          });
                          say(`${item.name} saiu. O botão desfazer traz de volta.`);
                        }}
                      />
                    </div>
                  );
                })}
              </Section>
            ),
        )}
      </div>
      <div>
        <Section title="Moedas">
          <Coins />
        </Section>
        <Section title="Carga">
          <div className="vb">
            <div>
              <i
                style={{
                  transform: `scaleX(${Math.min(1, full)})`,
                  ...(full <= 1 && {
                    background: 'linear-gradient(var(--ln2), var(--ln))',
                  }),
                }}
              />
            </div>
            <span>
              {weightText(sheet.load)} de {weightText(sheet.capacity)}
            </span>
          </div>
          {full > 1 && (
            <p className="ac mt-2">Acima do que sua Força carrega: deslocamento de 1,5 m.</p>
          )}
          <p className="mt-3">
            Sintonia: <b className={sheet.attuned > 3 ? 'ac' : ''}>{sheet.attuned} de 3</b>
          </p>
          {sheet.attuned > 3 && <p className="ac">São no máximo 3 itens sintonizados.</p>}
        </Section>
      </div>
    </div>
  );
}

const Tick = ({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) => (
  <label className="flex min-h-9 items-center gap-2">
    <input
      type="checkbox"
      className="size-5 accent-(--ac)"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
    {children}
  </label>
);

const EFFECTS = [
  ['ca', 'CA'],
  ['saves', 'Resistências'],
  ['checks', 'Testes'],
  ['spellDc', 'CD de magia'],
] as const satisfies readonly (readonly [keyof Effect, string])[];

function ItemDialog({ id }: { id: string }) {
  const { character, library, update, close, say } = useDnd();
  const item = character.items.find((one) => one.id === id);
  if (!item) return null;
  const gear = library.gearById.get(item.ref ?? '');
  const magic = library.magicById.get(item.ref ?? '');
  const effect = effectOf(item, library) ?? {};
  const set = (changes: Partial<Item>) =>
    update(`item ${id}`, (now) => {
      const one = now.items.find((other) => other.id === id);
      if (one) Object.assign(one, changes);
    });
  const setEffect = (changes: Partial<Effect>) => set({ effect: { ...effect, ...changes } });
  const fixed = ABILITIES.find((one) => effect.set?.[one]);
  const half = gear ? Math.floor((gear.price / (gear.count || 1)) * 50) / 100 : 0;
  return (
    <Window
      title={item.name || 'Item'}
      width={560}
      footer={
        <>
          {gear && gear.price > 0 && item.count > 0 && (
            <button
              type="button"
              className="b mr-auto"
              title="Vende pela metade do preço"
              onClick={() => {
                update('Vender', (now) => {
                  now.coins = receive(now.coins, half);
                  const one = now.items.find((other) => other.id === id);
                  if (one) one.count -= 1;
                  now.items = now.items.filter((other) => other.id !== id || other.count > 0);
                });
                say(`Vendido por ${priceText(half)}`);
                if (item.count <= 1) close();
              }}
            >
              Vender 1 por {priceText(half)}
            </button>
          )}
          <button type="button" className="b p" onClick={close}>
            Pronto
          </button>
        </>
      }
    >
      {(gear || magic) && (
        <p className="mb-3">
          {gear
            ? `${gearText(gear) || gear.group}. Vale ${priceText(gear.price)}.`
            : magic && `${magic.group}, ${magic.rarity.toLowerCase()}.`}{' '}
          {item.text || gear?.text || magic?.text}
        </p>
      )}
      {item.text && gear && (gear.weapon || gear.armor) && (
        <Labeled label={gear.weapon ? 'Que arma é' : 'Que armadura é'} className="mb-3">
          <Select
            value={gear.id}
            options={library.gear
              .filter((one) =>
                gear.weapon
                  ? one.weapon
                  : one.armor && (one.armor === 'escudo') === (gear.armor === 'escudo'),
              )
              .map((one) => [one.id, one.name] as const)}
            onChange={(next) => {
              const base = library.gearById.get(next);
              if (base) set({ ref: base.id, weight: base.weight, group: base.group });
            }}
          />
        </Labeled>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Nome" className="col-span-2">
          <TextInput value={item.name} maxLength={120} onChange={(name) => set({ name })} />
        </Labeled>
        <Labeled label="Quantidade">
          <NumberInput value={item.count} onChange={(count) => set({ count })} />
        </Labeled>
        <Labeled label="Peso de cada (kg)">
          <NumberInput value={item.weight} step={0.01} onChange={(weight) => set({ weight })} />
        </Labeled>
      </div>
      {(gear?.weapon || gear?.armor) && (
        <div className="mt-3" role="group" aria-label="Bônus mágico">
          <span className="lab">Bônus mágico</span>
          <div className="flex gap-1.5">
            {[0, 1, 2, 3].map((bonus) => (
              <button
                key={bonus}
                type="button"
                className={`b s ${(item.magic ?? 0) === bonus ? 'sel' : ''}`}
                aria-pressed={(item.magic ?? 0) === bonus}
                onClick={() => set({ magic: bonus })}
              >
                {bonus ? `+${bonus}` : 'Nenhum'}
              </button>
            ))}
          </div>
        </div>
      )}
      {gear?.weapon && (
        <div className="mt-2">
          {gear.versatile && (
            <Tick checked={item.twoHanded ?? false} onChange={(twoHanded) => set({ twoHanded })}>
              Uso com as duas mãos ({gear.versatile})
            </Tick>
          )}
          {gear.properties?.includes('leve') && (
            <Tick checked={item.offHand ?? false} onChange={(offHand) => set({ offHand })}>
              Vai na mão secundária
            </Tick>
          )}
          <Tick checked={item.proficient ?? false} onChange={(proficient) => set({ proficient })}>
            Contar como proficiente
          </Tick>
        </div>
      )}
      <div className="mt-2">
        <Tick
          checked={item.attunes ?? false}
          onChange={(attunes) => set({ attunes, ...(!attunes && { attuned: false }) })}
        >
          Pede sintonia
        </Tick>
        {item.attunes && (
          <Tick checked={item.attuned ?? false} onChange={(attuned) => set({ attuned })}>
            Estou sintonizado
          </Tick>
        )}
      </div>
      <h3 className="fc mt-4 mb-1">O que soma quando está em uso</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {EFFECTS.map(([key, name]) => (
          <Labeled key={key} label={name}>
            <NumberInput
              value={effect[key] ?? 0}
              min={-10}
              max={10}
              onChange={(value) => setEffect({ [key]: value })}
            />
          </Labeled>
        ))}
        <Labeled label="Deslocamento (m)">
          <NumberInput
            value={effect.speed ?? 0}
            min={-9}
            max={60}
            step={0.5}
            onChange={(speed) => setEffect({ speed })}
          />
        </Labeled>
        <Labeled label="Fixa atributo">
          <Select<Ability | ''>
            value={fixed ?? ''}
            options={[
              ['', 'Nenhum'],
              ...ABILITIES.map((one) => [one, ABILITY_NAMES[one]] as const),
            ]}
            onChange={(ability) =>
              setEffect({
                set: ability ? { [ability]: (fixed && effect.set?.[fixed]) || 19 } : undefined,
              })
            }
          />
        </Labeled>
        {fixed && (
          <Labeled label="em">
            <NumberInput
              value={effect.set?.[fixed] ?? 0}
              max={30}
              onChange={(value) => setEffect({ set: { [fixed]: value } })}
            />
          </Labeled>
        )}
      </div>
      <Labeled label="Anotação" className="mt-3">
        <TextInput area rows={2} value={item.note ?? ''} onChange={(note) => set({ note })} />
      </Labeled>
    </Window>
  );
}

// ---------- Loja ----------

const Done = () => {
  const { close } = useDnd();
  return (
    <button type="button" className="b p" onClick={close}>
      Pronto
    </button>
  );
};
function Shop() {
  const { character, library, update, say, newId } = useDnd();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const groups = [...new Set(library.gear.map((one) => one.group))];
  const found = library.gear.filter(
    (one) => (!group || one.group === group) && matches(search, one.name, one.english, one.text),
  );
  const take = (gear: Gear, paid: boolean) => {
    if (paid && !pay(character.coins, gear.price)) {
      say('Dinheiro insuficiente');
      return;
    }
    const contents = (gear.contents ?? [[gear.id, gear.count]]).flatMap(([id, count]) => {
      const one = library.gearById.get(id);
      return one ? [gearItem(one, newId(), count)] : [];
    });
    update(paid ? 'Comprar' : 'Pegar', (now) => {
      if (paid) now.coins = pay(now.coins, gear.price) ?? now.coins;
      for (const item of contents) stack(now.items, item);
    });
    say(`${gear.name} na mochila`);
  };
  return (
    <Window
      title="Loja"
      width={760}
      full
      footer={
        <>
          <span className="mr-auto self-center">
            Você tem <b>{goldOf(character.coins).toLocaleString('pt-BR')} PO</b>
          </span>
          <Done />
        </>
      }
    >
      <div className="mb-2 flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} />
        <div className="w-full sm:w-56">
          <Select
            label="Tipo"
            value={group}
            onChange={setGroup}
            options={[['', 'Tudo'], ...groups.map((one) => [one, one] as const)]}
          />
        </div>
      </div>
      <MoreList key={`${search}|${group}`} items={found}>
        {(gear) => {
          const facts = [gearText(gear), gear.weight > 0 && weightText(gear.weight)]
            .filter(Boolean)
            .join(', ');
          return (
            <div key={gear.id} className="row flex flex-wrap items-center gap-2 py-2">
              <div className="min-w-[170px] flex-1">
                <b>{gear.name}</b>
                {gear.count > 1 && <span className="dim"> ({gear.count})</span>}
                <div className="dim text-[.92rem] leading-tight">
                  {[facts, gear.text].filter(Boolean).join('. ')}
                </div>
              </div>
              <button
                type="button"
                className="b s"
                title="Sem pagar"
                aria-label={`Pegar ${gear.name} sem pagar`}
                onClick={() => take(gear, false)}
              >
                Pegar
              </button>
              <button
                type="button"
                className="b s p"
                aria-label={`Comprar ${gear.name} por ${priceText(gear.price)}`}
                onClick={() => take(gear, true)}
              >
                {priceText(gear.price)}
              </button>
            </div>
          );
        }}
      </MoreList>
    </Window>
  );
}

/** Os itens mágicos do livro, com busca: pegar põe na mochila. */
export function MagicList() {
  const { library, update, say, newId } = useDnd();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const [rarity, setRarity] = useState('');
  const groups = [...new Set(library.magic.map((one) => one.group))].sort();
  const found = library.magic
    .filter(
      (one) =>
        (!group || one.group === group) &&
        (!rarity || one.rarity === rarity) &&
        matches(search, one.name, one.english, one.text),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const take = (magic: MagicItem) => {
    const item = magicItem(magic, newId(), library);
    update('Item mágico', (now) => {
      now.items.push(item);
    });
    say(`${magic.name} na mochila`);
  };
  return (
    <>
      <div className="mb-2 flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} />
        <div className="grid flex-[1_1_260px] grid-cols-2 gap-2">
          <Select
            label="Tipo"
            value={group}
            onChange={setGroup}
            options={[['', 'Todo tipo'], ...groups.map((one) => [one, one] as const)]}
          />
          <Select
            label="Raridade"
            value={rarity}
            onChange={setRarity}
            options={[['', 'Toda raridade'], ...RARITIES.map((one) => [one, one] as const)]}
          />
        </div>
      </div>
      <MoreList key={`${search}|${group}|${rarity}`} items={found}>
        {(magic) => (
          <div key={magic.id} className="row flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <b>{magic.name}</b>
              <div className="dim text-[.92rem]">
                {magic.group}, {magic.rarity.toLowerCase()}
                {magic.attunement && ', pede sintonia'}. {magic.text}
              </div>
            </div>
            <button
              type="button"
              className="b s"
              aria-label={`Pegar ${magic.name}`}
              onClick={() => take(magic)}
            >
              Pegar
            </button>
          </div>
        )}
      </MoreList>
    </>
  );
}
const MagicShelf = () => (
  <Window title="Itens mágicos" width={760} full footer={<Done />}>
    <p className="dim mb-3">
      Arma ou armadura +1, +2 e +3: pegue a comum na loja e abra o item para dar o bônus.
    </p>
    <MagicList />
  </Window>
);
