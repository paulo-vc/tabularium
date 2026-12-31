import { useState } from 'react';
import {
  BACKGROUNDS,
  BONUSES,
  COUNTS,
  KINDS,
  OWN_SECTION,
  RESERVES,
  signed,
  type Ability,
  type Count,
  type Homebrew,
  type Item,
  type Reserve,
  type Trail,
} from './book';
import { useSac } from './context';
import {
  abilityArt,
  Block,
  Labeled,
  Line,
  NumberInput,
  Paper,
  Pick,
  Rich,
  Segments,
  Stepper,
  Window,
} from './parts';
import { stow } from './rules';

const named = (name: string) => name.trim().replace(/\s+/g, ' ');

/** Uma habilidade nova, uma do livro mudada para esta ficha, ou uma criação aberta de novo. */
export function AbilityEditor({
  from,
  replaces,
  edit = false,
  take = false,
  onClose,
}: {
  from?: Ability;
  /** A linha da ficha que passa a usar esta. */
  replaces?: string;
  /** Muda a própria criação, em vez de fazer outra. */
  edit?: boolean;
  /** Entra na ficha ao salvar. */
  take?: boolean;
  onClose?: () => void;
}) {
  const { library, setHomebrew, update, close, newId, say } = useSac();
  const own = from !== undefined && library.isOwn(from.id);
  const same = edit || (replaces !== undefined && own);
  const [draft, setDraft] = useState<Ability>(() => {
    const { levels = [], ...book } = from ?? { id: '', name: '', text: '' };
    return {
      kind: 'Combate',
      mark: '',
      ...book,
      // O que muda com o nível vira texto, para poder mudar.
      text: [book.text, ...levels.map(([level, text]) => `Nv ${level}: ${text}`)]
        .filter(Boolean)
        .join('\n'),
    };
  });
  const change = (next: Partial<Ability>) => setDraft((now) => ({ ...now, ...next }));
  const shut = onClose ?? close;
  const name = named(draft.name);
  const save = () => {
    const id = same && from ? from.id : newId();
    const { twoDice, bonus, ...rest } = draft;
    const ability: Ability = {
      ...rest,
      id,
      name,
      mark: named(draft.mark),
      ...(twoDice !== undefined && { twoDice }),
      bonus: Object.fromEntries(Object.entries(bonus ?? {}).filter(([, value]) => value !== 0)),
      ...(from && !same && !own && { base: from.id }),
    };
    setHomebrew((now) => ({
      ...now,
      abilities: same
        ? now.abilities.map((one) => (one.id === id ? ability : one))
        : [...now.abilities, ability],
    }));
    if (take || replaces)
      update(`Pegar ${name}`, (now) => {
        const line = now.abilities.find((one) => one.id === replaces);
        if (line) line.ref = id;
        else now.abilities.push({ id: newId(), ref: id });
      });
    say(take ? `${name} entrou na ficha.` : `${name} foi guardada.`);
    shut();
  };
  return (
    <Window
      title={from ? 'Mudar habilidade' : 'Criar habilidade'}
      width={620}
      onClose={shut}
      footer={
        <button type="button" className="bt cmp" disabled={!name} onClick={save}>
          Salvar habilidade
        </button>
      }
    >
      <div className="grid gap-3">
        <Labeled label="Nome">
          <input
            type="text"
            maxLength={80}
            value={draft.name}
            onChange={(event) => change({ name: event.target.value })}
          />
        </Labeled>
        <Segments
          label="Tipo"
          value={draft.kind}
          options={KINDS.map((kind) => [kind, kind] as const)}
          onChange={(kind) => change({ kind })}
        />
        <Labeled label="Do que trata, em uma palavra">
          <input
            type="text"
            maxLength={40}
            placeholder="Revólver, Cavalo, Conversa"
            value={draft.mark}
            onChange={(event) => change({ mark: event.target.value })}
          />
        </Labeled>
        <Labeled label="O que ela faz">
          <textarea
            rows={4}
            maxLength={2000}
            value={draft.text}
            onChange={(event) => change({ text: event.target.value })}
          />
        </Labeled>
        <div className="acs !mt-0">
          <button type="button" className="bt" onClick={() => change({ text: `${draft.text}{v}` })}>
            Pôr Vida no texto
          </button>
          <button type="button" className="bt" onClick={() => change({ text: `${draft.text}{d}` })}>
            Pôr Dor no texto
          </button>
        </div>
        {/\{[vd]\}/.test(draft.text) && (
          <p className="mu">
            Vai aparecer assim: <Rich>{draft.text}</Rich>
          </p>
        )}
        <Block title="O que ela muda na ficha">
          <p className="mu">A folha soma sozinha. Deixe em zero se não muda nada.</p>
          {BONUSES.map(([id, label]) => (
            <Line key={id} label={label}>
              <Stepper
                label={label}
                value={draft.bonus?.[id] ?? 0}
                min={-9}
                max={20}
                onChange={(value) => change({ bonus: { ...draft.bonus, [id]: value } })}
              />
            </Line>
          ))}
          <Labeled label="Antecedente que rola 2d6 e fica com o melhor">
            <Pick
              label="Antecedente que rola 2d6 e fica com o melhor"
              value={String(draft.twoDice ?? '')}
              options={[
                ['', 'Nenhum'],
                ...BACKGROUNDS.map(([one], index) => [String(index), one] as const),
              ]}
              onChange={(value) =>
                setDraft(({ twoDice: _, ...now }) =>
                  value ? { ...now, twoDice: Number(value) } : now,
                )
              }
            />
          </Labeled>
        </Block>
      </div>
    </Window>
  );
}

export type ItemKind = 'arma' | 'protecao' | 'item';
const kindOf = (item: Item): ItemKind => (item.weapon ? 'arma' : item.armor ? 'protecao' : 'item');

/** Uma arma, uma proteção ou um item da casa. */
export function ItemEditor({
  kind: first,
  from,
  replaces,
  edit = false,
  take = false,
  onClose,
}: {
  kind: ItemKind;
  from?: Item;
  /** A arma da ficha que passa a ser esta. */
  replaces?: string;
  edit?: boolean;
  take?: boolean;
  onClose?: () => void;
}) {
  const { library, setHomebrew, update, close, newId, say } = useSac();
  const same = from !== undefined && library.isOwn(from.id) && (edit || replaces !== undefined);
  const [kind, setKind] = useState<ItemKind>(from ? kindOf(from) : first);
  const [draft, setDraft] = useState(() => ({
    name: from?.name ?? '',
    price: from?.price?.[1] ?? 0,
    lowest: from?.price?.[0] ?? 0,
    slots: from?.slots ?? 1,
    amount: Number(/^(\d+)/.exec(from?.damage ?? '1')?.[1] ?? 1),
    hurts: from?.damage?.endsWith('Dor') ? 'Dor' : from && !from.damage ? '' : 'Vida',
    count: (from?.count ?? '') as Count | '',
    load: from?.load ?? 6,
    reserve: (from?.reserve ?? '') as Reserve | '',
    range: from?.range ?? '',
    text: [from?.text, from?.note].filter(Boolean).join(' '),
    armor: from?.armor ?? ([1, 2, 0, 0] as const),
  }));
  const change = (next: Partial<typeof draft>) => setDraft((now) => ({ ...now, ...next }));
  const shut = onClose ?? close;
  const name = named(draft.name);
  const [less, limit, actions, moves] = draft.armor;
  const save = () => {
    const id = same ? from.id : newId();
    // Um dano escrito de outro jeito ("1/2 Vida") fica como estava.
    const damage =
      from?.damage && !/^\d+ (Vida|Dor)$/.test(from.damage)
        ? from.damage
        : draft.hurts && `${draft.amount} ${draft.hurts}`;
    const item: Item = {
      id,
      name,
      section: from?.section ?? OWN_SECTION,
      slots: draft.slots,
      ...(draft.price > 0 && {
        price: [Math.min(draft.lowest || draft.price, draft.price), draft.price] as const,
      }),
      ...(draft.text.trim() && { text: draft.text.trim() }),
      ...(kind === 'arma' && {
        weapon: true,
        ...(damage && { damage }),
        ...(draft.range.trim() && { range: draft.range.trim() }),
        ...(draft.count && { count: draft.count, load: draft.load }),
        ...(draft.count === 'bala' && draft.reserve && { reserve: draft.reserve }),
      }),
      ...(kind === 'protecao' && { armor: draft.armor }),
    };
    setHomebrew((now) => ({
      ...now,
      items: same ? now.items.map((one) => (one.id === id ? item : one)) : [...now.items, item],
    }));
    let where = `${name} foi para a loja`;
    if (replaces)
      update(`Mudar ${name}`, (now) => {
        const weapon = now.weapons.find((one) => one.id === replaces);
        if (!weapon) return;
        weapon.ref = id;
        const total = item.load ?? 0;
        weapon.load = Array.from({ length: total }, (_, index) => weapon.load[index] ?? true);
      });
    else if (take)
      update(`Pegar ${name}`, (now) => {
        where = stow(now, item, 1, newId);
      });
    say(`${where}.`);
    shut();
  };
  return (
    <Window
      title={from ? 'Mudar produto' : 'Criar produto'}
      width={620}
      onClose={shut}
      footer={
        <button type="button" className="bt cmp" disabled={!name} onClick={save}>
          {take ? 'Salvar e pegar' : 'Salvar'}
        </button>
      }
    >
      <div className="grid gap-3">
        {!replaces && (
          <Segments
            label="É"
            value={kind}
            options={[
              ['arma', 'Arma'],
              ['protecao', 'Proteção'],
              ['item', 'Item'],
            ]}
            onChange={setKind}
          />
        )}
        <Labeled label="Nome">
          <input
            type="text"
            maxLength={80}
            value={draft.name}
            onChange={(event) => change({ name: event.target.value })}
          />
        </Labeled>
        {kind === 'arma' && (
          <>
            <Segments
              label="Causa"
              value={draft.hurts}
              options={[
                ['Vida', 'Vida'],
                ['Dor', 'Dor'],
                ['', 'Nada'],
              ]}
              onChange={(hurts) => change({ hurts })}
            />
            {draft.hurts && (
              <Line label="Dano">
                <Stepper
                  label="dano"
                  value={draft.amount}
                  min={1}
                  max={20}
                  onChange={(amount) => change({ amount })}
                />
              </Line>
            )}
            <Labeled label="Alcance">
              <input
                type="text"
                maxLength={60}
                placeholder="Corpo a corpo; Curto, 9 m; Médio, 30 m"
                value={draft.range}
                onChange={(event) => change({ range: event.target.value })}
              />
            </Labeled>
            <Segments
              label="Contar"
              value={draft.count}
              options={[
                ['', 'Nada'],
                ...(Object.keys(COUNTS) as Count[]).map((id) => [id, COUNTS[id].name] as const),
              ]}
              onChange={(count) => change({ count })}
            />
            {draft.count && (
              <Line label="Quantas leva">
                <Stepper
                  label="quantas leva"
                  value={draft.load}
                  min={1}
                  max={20}
                  onChange={(load) => change({ load })}
                />
              </Line>
            )}
            {draft.count === 'bala' && (
              <Labeled label="Recarrega da reserva de">
                <Pick
                  label="Recarrega da reserva de"
                  value={draft.reserve}
                  options={[
                    ['', 'Nenhuma: não gasta reserva'],
                    ...(Object.keys(RESERVES) as Reserve[]).map(
                      (id) => [id, RESERVES[id].name] as const,
                    ),
                  ]}
                  onChange={(reserve) => change({ reserve })}
                />
              </Labeled>
            )}
          </>
        )}
        {kind === 'protecao' &&
          (
            [
              ['Reduz por golpe', less, 0, 9],
              ['Aguenta quantas vezes', limit, 1, 9],
              ['Tira Ações', actions, 0, 5],
              ['Tira Movimentos', moves, 0, 5],
            ] as const
          ).map(([label, value, min, max], at) => (
            <Line key={label} label={label}>
              <Stepper
                label={label}
                value={value}
                min={min}
                max={max}
                onChange={(next) => {
                  const armor: [number, number, number, number] = [...draft.armor];
                  armor[at] = next;
                  change({ armor });
                }}
              />
            </Line>
          ))}
        <div className="grid grid-cols-3 gap-3">
          <Labeled label="Preço menor">
            <NumberInput
              label="Preço menor"
              value={draft.lowest}
              onChange={(lowest) => change({ lowest })}
            />
          </Labeled>
          <Labeled label="Preço maior">
            <NumberInput
              label="Preço maior"
              value={draft.price}
              onChange={(price) => change({ price })}
            />
          </Labeled>
          <Labeled label="Espaço">
            <NumberInput
              label="Espaço"
              max={50}
              value={draft.slots}
              onChange={(slots) => change({ slots })}
            />
          </Labeled>
        </div>
        <Labeled label="Descrição">
          <textarea
            rows={3}
            maxLength={1500}
            value={draft.text}
            onChange={(event) => change({ text: event.target.value })}
          />
        </Labeled>
      </div>
    </Window>
  );
}

/** Uma trilha de Redenção da casa, que qualquer personagem desta ficha pode seguir. */
function TrailEditor({ from }: { from?: Trail }) {
  const { setHomebrew, close, newId, say } = useSac();
  const [draft, setDraft] = useState<Trail>(
    () =>
      from ?? {
        id: newId(),
        name: '',
        motto: '',
        steps: Array.from({ length: 4 }, () => ({ text: '', times: 1 })),
      },
  );
  const change = (next: Partial<Trail>) => setDraft((now) => ({ ...now, ...next }));
  const name = named(draft.name);
  const steps = draft.steps.filter(({ text }) => text.trim());
  const setStep = (index: number, next: Partial<Trail['steps'][number]>) =>
    change({ steps: draft.steps.map((one, at) => (at === index ? { ...one, ...next } : one)) });
  return (
    <Window
      title={from ? 'Mudar trilha' : 'Criar trilha'}
      width={620}
      footer={
        <button
          type="button"
          className="bt cmp"
          disabled={!name || steps.length === 0}
          onClick={() => {
            const trail = { ...draft, name, steps };
            setHomebrew((now) => ({
              ...now,
              trails: from
                ? now.trails.map((one) => (one.id === from.id ? trail : one))
                : [...now.trails, trail],
            }));
            say(`${name} está entre as trilhas.`);
            close();
          }}
        >
          Salvar trilha
        </button>
      }
    >
      <div className="grid gap-3">
        <Labeled label="Nome">
          <input
            type="text"
            maxLength={60}
            value={draft.name}
            onChange={(event) => change({ name: event.target.value })}
          />
        </Labeled>
        <Labeled label="O que move quem segue">
          <textarea
            rows={2}
            maxLength={400}
            value={draft.motto}
            onChange={(event) => change({ motto: event.target.value })}
          />
        </Labeled>
        <p className="mu">
          Uma boa trilha tem um problema, encrenca para a gangue, um sacrifício, alguém que ajuda
          mas cobra, e um fim. O último passo só abre depois dos outros.
        </p>
        <ol className="pss !m-0">
          {draft.steps.map((step, index) => (
            <li key={index}>
              <b>{index + 1}</b>
              <input
                type="text"
                aria-label={`Passo ${index + 1}`}
                maxLength={200}
                placeholder={
                  index === draft.steps.length - 1 ? 'Como tudo termina?' : 'Escreva o passo'
                }
                value={step.text}
                onChange={(event) => setStep(index, { text: event.target.value })}
              />
              <Stepper
                className="mini"
                label={`vezes do passo ${index + 1}`}
                value={step.times}
                min={1}
                max={5}
                onChange={(times) => setStep(index, { times })}
              />
            </li>
          ))}
        </ol>
        <div className="acs !mt-0">
          <button
            type="button"
            className="bt"
            disabled={draft.steps.length > 11}
            onClick={() => change({ steps: [...draft.steps, { text: '', times: 1 }] })}
          >
            Somar um passo
          </button>
          <button
            type="button"
            className="bt"
            disabled={draft.steps.length < 2}
            onClick={() => change({ steps: draft.steps.slice(0, -1) })}
          >
            Tirar o último
          </button>
        </div>
      </div>
    </Window>
  );
}

const bonusText = ({ bonus = {}, twoDice }: Ability) =>
  [
    ...BONUSES.flatMap(([id, label]) => (bonus[id] ? [`${signed(bonus[id])} ${label}`] : [])),
    ...(twoDice === undefined ? [] : [`2d6 em ${BACKGROUNDS[twoDice]?.[0] ?? ''}`]),
  ].join(', ');

/** Tudo o que a pessoa inventou nesta ficha, para criar, mudar e apagar. */
export function CreationsPage() {
  const { homebrew, character, setHomebrew, update, open, ask } = useSac();
  const remove = async (list: keyof Homebrew, id: string, name: string) => {
    const used = character.abilities.some(({ ref }) => ref === id)
      ? 'Ela sai da ficha também.'
      : character.weapons.some(({ ref }) => ref === id)
        ? 'A arma sai da ficha também.'
        : 'Dá para desfazer logo depois.';
    if (!(await ask({ title: `Apagar ${name}?`, message: used, confirm: 'Apagar' }))) return;
    update(`Apagar ${name}`, (now) => {
      now.abilities = now.abilities.filter(({ ref }) => ref !== id);
      now.weapons = now.weapons.filter(({ ref }) => ref !== id);
    });
    setHomebrew((now) => ({ ...now, [list]: now[list].filter((one) => one.id !== id) }));
  };
  const groups = [
    {
      list: 'abilities',
      title: 'Habilidades',
      empty: 'Um jeito de atirar, um dom, um ofício que o livro não tem.',
      create: () => open(<AbilityEditor />),
      cards: homebrew.abilities.map((one) => ({
        id: one.id,
        name: one.name,
        about: [one.kind, one.mark.toLowerCase(), bonusText(one)].filter(Boolean).join(', '),
        text: one.text,
        picture: abilityArt(one),
        edit: () => open(<AbilityEditor from={one} edit />),
      })),
    },
    {
      list: 'items',
      title: 'Armas e produtos',
      empty: 'Armas, proteções e itens que só esta mesa vende. Aparecem na loja.',
      create: () => open(<ItemEditor kind="arma" />),
      cards: homebrew.items.map((one) => ({
        id: one.id,
        name: one.name,
        about: [
          one.weapon ? 'Arma' : one.armor ? 'Proteção' : 'Item',
          one.damage && `dano ${one.damage}`,
          one.range?.toLowerCase(),
        ]
          .filter(Boolean)
          .join(', '),
        text: one.text ?? '',
        picture: '',
        edit: () => open(<ItemEditor kind="arma" from={one} edit />),
      })),
    },
    {
      list: 'trails',
      title: 'Trilhas de Redenção',
      empty: 'Outra história para carregar, passo a passo.',
      create: () => open(<TrailEditor />),
      cards: homebrew.trails.map((one) => ({
        id: one.id,
        name: one.name,
        about: `${one.steps.length} passos`,
        text: one.motto,
        picture: '',
        edit: () => open(<TrailEditor from={one} />),
      })),
    },
  ] as const;
  return (
    <div className="tela">
      <Paper label="Criações">
        <h2 className="!text-[44px]">Criações</h2>
        <p className="mu">
          O que você inventa fica nesta ficha e aparece junto do que é do livro, na hora de
          escolher.
        </p>
        {groups.map(({ list, title, empty, create, cards }) => (
          <Block
            key={list}
            title={title}
            className="mt-3"
            end={
              <button type="button" className="bt cmp" onClick={create}>
                {list === 'abilities'
                  ? 'Criar habilidade'
                  : list === 'items'
                    ? 'Criar produto'
                    : 'Criar trilha'}
              </button>
            }
          >
            {cards.length === 0 ? (
              <p className="mu">{empty}</p>
            ) : (
              <div className="cats">
                {cards.map(({ id, name, about, text, picture, edit }) => (
                  <article className="ci" key={id} aria-label={name}>
                    {picture && <img className="hi" src={picture} alt="" />}
                    <h3>{name}</h3>
                    <span className="flex">
                      <button
                        type="button"
                        className="lk"
                        aria-label={`Mudar ${name}`}
                        onClick={edit}
                      >
                        Mudar
                      </button>
                      <button
                        type="button"
                        className="x"
                        aria-label={`Apagar ${name}`}
                        onClick={() => void remove(list, id, name)}
                      >
                        ×
                      </button>
                    </span>
                    <small>{about}</small>
                    <p>
                      <Rich>{text}</Rich>
                    </p>
                  </article>
                ))}
              </div>
            )}
          </Block>
        ))}
      </Paper>
    </div>
  );
}
