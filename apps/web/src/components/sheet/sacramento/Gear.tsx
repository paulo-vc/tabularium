import { useState } from 'react';
import {
  COUNTS,
  matches,
  money,
  OWN_SECTION,
  priceText,
  RESERVES,
  SECTIONS,
  slotsText,
  VIOLENCE,
  type Item,
  type Reserve,
} from './book';
import { useRolls, useSac } from './context';
import { ItemEditor } from './Creations';
import { Cylinder } from './Cylinder';
import { art } from './look';
import { Damage, Line, NumberInput, Stepper, TextInput, Window } from './parts';
import { checkOf, diceText, ITEM_ROWS, stow, WEAPONS_MAX, type CarriedWeapon } from './rules';

export function GearPage() {
  const { character, sheet, library, update, open, go } = useSac();
  const { carried, worn, knife, packed } = sheet;
  const suggested = character.weapons.some(({ ref }) => library.item(ref)?.suggested);
  return (
    <>
      <div className="din preto">
        <img src={art('g-negocios')} alt="" />
        <span className="mu">Réis</span>
        <NumberInput
          label="Réis"
          value={character.money}
          onChange={(value) =>
            update('Réis', (now) => {
              now.money = value;
            })
          }
        />
      </div>
      <div className="mb-3 flex gap-2">
        <button type="button" className="bt cmp flex-1" onClick={() => go('catalogo')}>
          Ir à loja
        </button>
        <button type="button" className="bt flex-1" onClick={() => open(<QuickPick />)}>
          Pegar rápido
        </button>
      </div>
      <Armor />
      <div className="sub">
        <h3>Armas e munição</h3>
        <button type="button" className="lk" onClick={() => open(<ItemEditor kind="arma" take />)}>
          Criar arma própria
        </button>
      </div>
      <div className="arms">
        {character.weapons.map((weapon) => {
          const item = library.item(weapon.ref);
          return item && <Weapon key={weapon.id} weapon={weapon} item={item} />;
        })}
      </div>
      {character.weapons.length === 0 && <p className="vaz">Nenhuma arma. Passe na loja.</p>}
      {suggested && (
        <p className="mu mt-1.5">* Alcance sugerido. O livro não define o desta arma.</p>
      )}
      <div className="resv">
        <h3>Balas na reserva</h3>
        {(Object.keys(RESERVES) as Reserve[]).map((id) => (
          <Line key={id} label={RESERVES[id].name}>
            <Stepper
              label={`balas de ${RESERVES[id].of}`}
              value={character.reserve[id]}
              max={999}
              onChange={(value) =>
                update('Balas', (now) => {
                  now.reserve[id] = value;
                })
              }
            />
          </Line>
        ))}
      </div>
      <div className="sub mt-3.5">
        <h3>Itens</h3>
        <button type="button" className="lk" onClick={() => open(<ItemEditor kind="item" take />)}>
          Criar item
        </button>
      </div>
      <Pack />
      <p className={`mu mt-2 ${carried > ITEM_ROWS ? 'warn' : ''}`}>
        Mochila: {money(carried)} de {ITEM_ROWS} linhas. Armas no corpo: {worn} de {WEAPONS_MAX}
        {knife ? ', mais a faca' : ''}.
        {packed > 0 && ` ${packed} ${packed > 1 ? 'foram' : 'foi'} para a mochila.`}
      </p>
    </>
  );
}

/** As proteções da mochila: vestir, tirar e marcar o que aguentaram. */
function Armor() {
  const { character, library, update, say } = useSac();
  const owned = [
    ...new Set(
      character.items.map(
        ({ ref, name }) => ((ref && library.item(ref)) || library.named(name))?.id ?? '',
      ),
    ),
  ].flatMap((id) => {
    const item = library.item(id);
    return item?.armor ? [{ item, armor: item.armor }] : [];
  });
  if (owned.length === 0) return null;
  return (
    <div className="mb-3.5">
      <h3>Proteção</h3>
      {owned.map(({ item, armor: [less, limit, actions, moves] }) => {
        const on = character.armor === item.id;
        const damage = character.armorDamage[item.id] ?? 0;
        return (
          <div className="pv2" key={item.id}>
            <div>
              <b>{item.name}</b>
              <small>
                Reduz {less} de dano por golpe
                {actions > 0 && `, −${actions} Ação`}
                {moves > 0 && `, −${moves} Movimento`}
                {damage >= limit && '. Quebrada'}
              </small>
            </div>
            <button
              type="button"
              className={`bt ${on ? 'on' : ''}`}
              aria-label={`${on ? 'Tirar' : 'Vestir'} ${item.name}`}
              onClick={() =>
                update(`${on ? 'Tirar' : 'Vestir'} ${item.name}`, (now) => {
                  now.armor = on ? '' : item.id;
                })
              }
            >
              {on ? 'Tirar' : 'Vestir'}
            </button>
            {on && (
              <div className="lm">
                <span>Limite</span>
                {Array.from({ length: limit }, (_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={index < damage ? 'c' : ''}
                    aria-pressed={index < damage}
                    aria-label={`Limite ${index + 1} de ${limit}`}
                    onClick={() => {
                      const next = index + 1 === damage ? index : index + 1;
                      update('Limite da proteção', (now) => {
                        now.armorDamage[item.id] = next;
                      });
                      if (next >= limit)
                        say(`${item.name} quebrou. Tire para não sofrer a penalidade.`);
                    }}
                  >
                    <i />
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const RELOAD = /Recarga: (\d+) aç(?:ão|ões)/;
/** Do que a folha já mostra em outro lugar, sobra o que é só desta arma. */
const extraNote = (note: string) =>
  note
    .replace(/^\d+ balas?\.? ?/, '')
    .replace(/Recarga: [^.]+\.? ?/, '')
    .replace(/^(1 de longe, 2 de perto|Só de perto)$/, '');

function Weapon({ weapon, item }: { weapon: CarriedWeapon; item: Item }) {
  const { character, sheet, library, update, spend, say } = useSac();
  const rolls = useRolls();
  const [editing, setEditing] = useState(false);
  const { load } = weapon;
  const full = load.filter(Boolean).length;
  const check = checkOf(character, sheet, library, VIOLENCE, item);
  const reload = RELOAD.exec(item.note ?? '');
  const extra = extraNote(item.note ?? '');
  const counts = item.count && COUNTS[item.count];
  const change = (label: string, edit: (now: CarriedWeapon) => void) =>
    update(label, (now) => {
      const one = now.weapons.find(({ id }) => id === weapon.id);
      if (one) edit(one);
    });
  const attack = () => {
    if (counts) {
      change(`Atirar com ${item.name}`, (now) => {
        const next = now.load.indexOf(true);
        if (next >= 0) now.load[next] = false;
      });
      if (full === 1)
        say(
          item.count === 'bala'
            ? `${item.name} sem balas. Recarregue.`
            : `${counts.name}: acabou. Recolha as que der.`,
        );
    }
    spend('acao');
    rolls.check(check, item.damage ?? '');
  };
  const refill = () => {
    const { reserve } = item;
    const missing = load.length - full;
    const taken = reserve ? Math.min(missing, character.reserve[reserve]) : missing;
    if (taken === 0) {
      say(`Sem balas de ${reserve ? RESERVES[reserve].of : 'reserva'} na reserva.`);
      return;
    }
    update(`Recarregar ${item.name}`, (now) => {
      const one = now.weapons.find(({ id }) => id === weapon.id);
      if (!one) return;
      if (reserve) now.reserve[reserve] -= taken;
      for (let left = taken; left > 0; left -= 1) one.load[one.load.indexOf(false)] = true;
    });
    if (reload) spend('acao', Number(reload[1]));
  };
  return (
    <article className="arm" aria-label={item.name}>
      <header>
        <h3>{item.name}</h3>
        <button
          type="button"
          className="lk"
          aria-label={`Editar ${item.name}`}
          onClick={() => setEditing(true)}
        >
          Editar
        </button>
        <button
          type="button"
          className="x"
          aria-label={`Remover ${item.name}`}
          onClick={() =>
            update(`Remover ${item.name}`, (now) => {
              now.weapons = now.weapons.filter(({ id }) => id !== weapon.id);
            })
          }
        >
          ×
        </button>
      </header>
      <dl>
        <div>
          <dt>Dano</dt>
          <dd>{item.damage ? <Damage text={item.damage} /> : 'Sem dano'}</dd>
        </div>
        <div>
          <dt>Alcance</dt>
          <dd>
            {item.range ?? '—'}
            {item.suggested && '*'}
          </dd>
        </div>
        <div>
          <dt>Ataque</dt>
          <dd>{diceText(check)}</dd>
        </div>
      </dl>
      {counts && item.count ? (
        <div className="tir">
          <Cylinder
            count={item.count}
            load={load}
            onToggle={(index) =>
              change('Balas', (now) => {
                now.load[index] = !now.load[index];
              })
            }
          />
          <div>
            <b>
              {full}
              <small> de {load.length}</small>
            </b>
            <button
              type="button"
              className="bt cmp"
              aria-label={`${counts.use} com ${item.name}`}
              disabled={full === 0}
              onClick={attack}
            >
              {counts.use}
            </button>
            <button
              type="button"
              className="bt"
              aria-label={`${counts.refill} ${item.name}`}
              disabled={full === load.length}
              onClick={refill}
            >
              {counts.refill}
            </button>
            {item.count === 'bala' ? (
              <small>{reload?.[0]}</small>
            ) : (
              <Stepper
                className="mini"
                label={counts.name.toLowerCase()}
                value={load.length}
                min={1}
                max={20}
                onChange={(total) =>
                  change(counts.name, (now) => {
                    if (total > now.load.length) now.load.push(true);
                    else {
                      const spent = now.load.indexOf(false);
                      now.load.splice(spent < 0 ? -1 : spent, 1);
                    }
                  })
                }
              />
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="bt cmp"
          aria-label={`Atacar com ${item.name}`}
          onClick={attack}
        >
          Atacar
        </button>
      )}
      {(item.text || extra) && (
        <p>
          {item.text} {extra && <b>{extra.replace(/\.$/, '')}.</b>}
        </p>
      )}
      {editing && (
        <ItemEditor
          kind="arma"
          from={item}
          replaces={weapon.id}
          onClose={() => setEditing(false)}
        />
      )}
    </article>
  );
}

/** A mochila: o que veio da loja e o que a pessoa escreve direto na linha. */
function Pack() {
  const { character, library, update } = useSac();
  const rows = character.items;
  const blank = Math.max(1, ITEM_ROWS - rows.length);
  return (
    <div className="itens">
      {Array.from({ length: rows.length + blank }, (_, index) => {
        const row = rows[index];
        const item = row && ((row.ref && library.item(row.ref)) || library.named(row.name));
        const change = (edit: { name?: string; slots?: number }) =>
          update('campo mochila', (now) => {
            while (now.items.length <= index)
              now.items.push({ id: `linha-${now.items.length}`, name: '', slots: 0 });
            const one = now.items[index];
            if (!one) return;
            Object.assign(one, edit);
            if (edit.name === undefined) return;
            // Escrever o nome de um item da loja traz o espaço dele.
            const known = library.named(edit.name);
            delete one.ref;
            if (known) Object.assign(one, { ref: known.id, slots: known.slots });
          });
        return (
          <div key={index}>
            <TextInput
              aria-label={`Item ${index + 1}`}
              value={row?.name ?? ''}
              onChange={(name) => change({ name })}
            />
            <NumberInput
              label={`Espaço do item ${index + 1}`}
              value={row?.slots ?? 0}
              max={99}
              onChange={(slots) => change({ slots })}
            />
            {row?.name ? (
              <button
                type="button"
                className="x"
                aria-label={`Remover ${row.name}`}
                onClick={() =>
                  update(`Remover ${row.name}`, (now) => {
                    now.items.splice(index, 1);
                    const { armor } = now;
                    if (armor && !now.items.some(({ ref }) => ref === armor)) now.armor = '';
                  })
                }
              >
                ×
              </button>
            ) : (
              <span />
            )}
            {item?.note && <small>{item.note}</small>}
          </div>
        );
      })}
    </div>
  );
}

/** Tudo da loja numa lista, para pegar sem pagar. */
function QuickPick() {
  const { library, update, openOver, newId, say } = useSac();
  const [query, setQuery] = useState('');
  const [section, setSection] = useState('Todos');
  const shown = library.items.filter(
    (one) =>
      (section === 'Todos' ||
        (section === OWN_SECTION ? library.isOwn(one.id) : one.section === section)) &&
      matches(query, one.name, one.note),
  );
  return (
    <Window title="Armazém do Oeste" width={900} full>
      <input
        type="search"
        aria-label="Buscar no catálogo"
        placeholder="Buscar"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="chips">
        {['Todos', ...SECTIONS, OWN_SECTION].map((one) => (
          <button
            key={one}
            type="button"
            className={`bt ${one === section ? 'on' : ''}`}
            aria-pressed={one === section}
            onClick={() => setSection(one)}
          >
            {one}
          </button>
        ))}
        <button
          type="button"
          className="bt cmp"
          onClick={() => openOver(<ItemEditor kind="item" take />)}
        >
          Criar item
        </button>
      </div>
      <div className="cats">
        {shown.map((item) => (
          <article className="ci" key={item.id} aria-label={item.name}>
            <h3>{item.name}</h3>
            <button
              type="button"
              className="bt"
              aria-label={`Pegar ${item.name}`}
              onClick={() => {
                let where = '';
                update(`Pegar ${item.name}`, (now) => {
                  where = stow(now, item, 1, newId);
                });
                say(`${where}.`);
              }}
            >
              Pegar
            </button>
            <small>
              {item.price ? `Rs ${priceText(item)}` : 'Não se vende'},{' '}
              {slotsText(item) || 'sem ocupar espaço'}
            </small>
            {(item.damage || item.note) && (
              <p>
                {item.damage && <b>Dano: {item.damage}. </b>}
                {item.note}
              </p>
            )}
          </article>
        ))}
        {shown.length === 0 && <p className="vaz">Nada encontrado.</p>}
      </div>
    </Window>
  );
}
