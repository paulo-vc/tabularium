import {
  addCombatant,
  BESTIARY_LIMIT,
  COMBATANT_LIMIT,
  startCombat,
  type Campaign,
  type Combatant,
  type Creature,
  type CreatureOrigin,
  cardsOnTable,
} from '@tabula/domain';
import { CopyPlusIcon, PaletteIcon, SearchIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { dealtCard } from '@/components/live/InitiativeCards';
import { turnKitOf } from '@/components/live/turn-kit';
import { useServices } from '@/app/services-context';
import { useDiceSettings } from '@/components/live/use-dice-table';
import { useLiveSession } from '@/components/live/use-live-session';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Colors } from './Colors';
import { Cover, CreatureSheet, glyphOf } from './CreatureSheet';
import { Creator } from './Creator';
import { DiceContext } from './dice';
import { EditorFrame } from './EditorFrame';
import { Encounter, type Line } from './Encounter';
import { readCreatures, saveCreatures } from './files';
import './monstros.css';
import { isPerson } from './person';
import { PeoplePart } from './PersonParts';
import { Count, Glyph, Section, type GlyphName } from './parts';
import { MONSTER, type MonsterSystem, type Version } from './system';
import { themeStyle, useTheme } from './themes';
import { useEncounter, type Entry } from './use-encounter';

const PAGE = 40;
const PARTS = [
  ['galeria', 'Galeria', 'hidra'],
  ['criar', 'Criar', 'dado'],
  ['prontos', 'Prontos', 'bruxa'],
  ['npcs', 'NPCs', 'humanoide'],
  ['encontro', 'Encontro', 'espadas'],
] as const satisfies readonly (readonly [string, string, GlyphName])[];
type Part = (typeof PARTS)[number][0];
const VERSIONS: readonly (readonly [Version, string])[] = [
  ['fraco', 'Fraco'],
  ['normal', 'Normal'],
  ['elite', 'Elite'],
];
const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** A área de monstros do Mestre: criar, usar os prontos, montar o encontro e ir ao combate. */
export function MonsterStudio({ campaign, system }: { campaign: Campaign; system: MonsterSystem }) {
  const noun = system.noun ?? MONSTER;
  const title = noun.many.charAt(0).toUpperCase() + noun.many.slice(1);
  const { campaigns, session, diceTable } = useServices();
  const live = useLiveSession();
  // Com os dados na mesa, o resultado já aparece lá.
  const { enabled: tray } = useDiceSettings();
  const theme = useTheme(system.id, system.themes);
  const [draft, setDraft] = useEncounter(campaign.id);
  const [part, setPart] = useState<Part>('galeria');
  const [painting, setPainting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Creature | null>(null);
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [level, setLevel] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [version, setVersion] = useState<Version>('normal');
  const [amount, setAmount] = useState(1);
  const [adding, setAdding] = useState(false);
  const [undo, setUndo] = useState<{ run: () => void } | null>(null);
  const onUndo = useCallback((run: (() => void) | undefined) => setUndo(run ? { run } : null), []);
  const file = useRef<HTMLInputElement>(null);

  const cards = turnKitOf(system.template?.id)?.cards;
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const seated = active ? live.players.flatMap(({ sheet }) => (sheet ? [sheet] : [])) : [];
  // Os números do grupo vêm da mesa, até o Mestre escrever outros.
  const group = {
    players: draft.players ?? (seated.length || 4),
    level: draft.level ?? (seated.length ? system.tableLevel(seated) : 1),
  };
  const mark = useCallback(
    (list: readonly Creature[] | undefined) =>
      (list ?? [])
        .map((creature) => ({
          creature,
          level: system.levelOf(creature),
          kind: system.kindOf(creature),
          search: plain(`${creature.name} ${creature.kind ?? ''}`),
        }))
        .sort((a, b) => a.level - b.level || a.creature.name.localeCompare(b.creature.name, 'pt')),
    [system],
  );
  const own = useMemo(() => mark(campaign.bestiary), [mark, campaign.bestiary]);
  // Os NPCs têm a parte deles; a galeria fica com os monstros.
  const { people } = system;
  const gallery = people ? own.filter(({ creature }) => !isPerson(creature)) : own;
  const ready = useMemo(() => mark(system.template?.bestiary), [mark, system.template]);
  const wanted = plain(useDeferredValue(search));
  const matches = (one: (typeof own)[number]) =>
    (!wanted || one.search.includes(wanted)) &&
    (!kind || one.kind === kind) &&
    (!level || one.level === Number(level));
  const found = ready.filter(matches);
  const open = found.find(({ creature }) => creature.id === openId) ?? found[0];
  const full = own.length >= BESTIARY_LIMIT;
  const editing = own.find(({ creature }) => creature.id === editingId)?.creature;

  const go = (next: Part) => {
    setPart(next);
    setEditingId(null);
    setPainting(false);
    setSearch('');
    setKind('');
    setLevel('');
    setShown(PAGE);
  };

  // ---------- Encontro ----------

  const adjusted = (creature: Creature, to: Version) => system.adjust?.(creature, to) ?? creature;
  const lines: Line[] = draft.entries.flatMap((entry) => {
    const one = (entry.origin === 'campanha' ? own : ready).find(
      ({ creature }) => creature.id === entry.id,
    );
    return one ? [{ ...entry, creature: adjusted(one.creature, entry.kind) }] : [];
  });
  const count = lines.reduce((sum, line) => sum + line.count, 0);
  const change = (entry: Pick<Entry, 'origin' | 'id' | 'kind'>, by: number) =>
    setDraft((now) => {
      const same = (one: Entry) =>
        one.origin === entry.origin && one.id === entry.id && one.kind === entry.kind;
      const list = now.entries.some(same)
        ? now.entries.map((one) =>
            same(one) ? { ...one, count: Math.min(20, one.count + by) } : one,
          )
        : [...now.entries, { origin: entry.origin, id: entry.id, kind: entry.kind, count: by }];
      return { ...now, entries: list.filter((one) => one.count > 0) };
    });
  const toEncounter = (
    origin: CreatureOrigin,
    creature: Creature,
    to: Version = 'normal',
    many = 1,
  ) => {
    change({ origin, id: creature.id, kind: to }, many);
    toast.success(`${creature.name} entrou no encontro`);
  };
  /** A criatura que vai ao combate. A elite e a fraca entram antes no bestiário da campanha. */
  const settle = async ({ kind: to, creature }: Line) => {
    if (to === 'normal' || own.some((one) => one.creature.id === creature.id)) return true;
    const saved = await campaigns.saveCreature(campaign.id, creature);
    if (!saved.ok)
      toast.error(`Não foi possível guardar ${creature.name}`, {
        description: saved.error.message,
      });
    return saved.ok;
  };
  /** Rola a iniciativa de cada um e põe na ordem da mesa. */
  const toCombat = async (list: readonly Line[]) => {
    if (!active || adding) return false;
    const already = live.initiative?.combatants.length ?? live.players.length;
    const count = list.reduce((sum, line) => sum + line.count, 0);
    if (already + count > COMBATANT_LIMIT) {
      toast.error(`O combate aceita até ${COMBATANT_LIMIT} participantes`);
      return false;
    }
    setAdding(true);
    try {
      const created: Combatant[] = [];
      for (const line of list) {
        if (!(await settle(line))) return false;
        const { creature } = line;
        // Se já há "Lobo 1" e "Lobo 2" no combate, os novos seguem do 3.
        const taken = new Set(live.initiative?.combatants.map(({ name }) => name));
        const alone = line.count === 1 && !taken.has(creature.name);
        let number = 1;
        for (let index = 0; index < line.count; index++) {
          while (!alone && taken.has(`${creature.name} ${number}`)) number++;
          const name = (alone ? creature.name : `${creature.name} ${number}`).slice(0, 60);
          taken.add(name);
          const mine =
            cards &&
            dealtCard(
              cardsOnTable({ combatants: [...(live.initiative?.combatants ?? []), ...created] }),
              system.cards?.(creature),
            );
          const rolled = mine
            ? undefined
            : await session.roll({
                label: `Iniciativa: ${name}`,
                expression: system.initiativeDice(creature),
                secret: true,
              });
          if (rolled && !rolled.ok) {
            toast.error('Não foi possível rolar', { description: rolled.error.message });
            return false;
          }
          created.push({
            id: crypto.randomUUID(),
            name,
            initiative: rolled?.value.result.total ?? 0,
            ...mine,
            kind: 'npc',
            hidden: false,
            hp: { value: creature.hp, max: creature.hp },
            creature: {
              origin: line.kind === 'normal' ? line.origin : 'campanha',
              id: creature.id,
            },
          });
        }
      }
      const result = session.updateInitiative(campaign.id, (current) =>
        created.reduce(
          addCombatant,
          current ??
            startCombat(
              live.players.map((player) => ({
                id: player.sheetId,
                name: player.sheet?.name ?? player.displayName,
                userId: player.userId,
              })),
            ),
        ),
      );
      if (result.ok) {
        toast.success('No combate', { description: created.map(({ name }) => name).join(', ') });
      } else {
        toast.error('Não foi possível alterar o combate', { description: result.error.message });
      }
      return result.ok;
    } finally {
      setAdding(false);
    }
  };
  /** Um monstro sozinho, direto para a iniciativa. */
  const fight = async (
    origin: CreatureOrigin,
    creature: Creature,
    kind: Version = 'normal',
    count = 1,
  ) => {
    if (await toCombat([{ origin, id: creature.id, kind, count, creature }])) go('encontro');
  };
  const draw = (grade: string, wantedKind: string) => {
    const pool = ready.filter((one) => !wantedKind || one.kind === wantedKind);
    const drawn = system.encounter.draw(pool, grade, group);
    if (drawn.length === 0) {
      toast.error('Nada bateu com esse grupo', { description: 'Tente outro tipo ou dificuldade.' });
      return;
    }
    const before = draft.entries;
    setDraft((now) => ({
      ...now,
      entries: drawn.map((one) => ({
        origin: 'sistema',
        id: one.creature.id,
        kind: 'normal',
        count: one.count,
      })),
    }));
    if (before.length > 0) {
      toast('Encontro trocado', {
        action: {
          label: 'Desfazer',
          onClick: () => setDraft((now) => ({ ...now, entries: before })),
        },
      });
    }
  };

  // ---------- Guardar ----------

  /** Onde a criatura mora: com os NPCs ou com os monstros. */
  const home = (creature: Creature): Part => (people && isPerson(creature) ? 'npcs' : 'galeria');

  /** Guarda no bestiário da campanha e abre no editor. */
  const keep = async (creature: Creature, portrait?: File) => {
    const saved = await campaigns.saveCreature(campaign.id, creature, portrait);
    if (saved.ok) {
      go(home(creature));
      setEditingId(creature.id);
    } else toast.error('Não foi possível guardar', { description: saved.error.message });
  };
  const fresh = (creature: Creature, name = creature.name) => ({
    ...creature,
    id: crypto.randomUUID(),
    name: name.slice(0, 100),
  });
  const load = async (chosen: File) => {
    const read = readCreatures(await chosen.text(), system.id, system.fromEclipse);
    if (read.length === 0) {
      toast.error(`Não achei ${noun.many} deste sistema nesse arquivo`);
      return;
    }
    let done = 0;
    for (const creature of read.slice(0, BESTIARY_LIMIT - own.length)) {
      if ((await campaigns.saveCreature(campaign.id, creature)).ok) done++;
    }
    go('galeria');
    toast.success(done === 1 ? `1 ${noun.one} carregado` : `${done} ${noun.many} carregados`, {
      ...(done < read.length && {
        description: `${read.length - done} não couberam no bestiário da campanha.`,
      }),
    });
  };
  const rollFor = (name?: string) => (what: string, dice: string, done?: () => void) => {
    void (async () => {
      const label = `${name ? `${name}: ` : ''}${what}`;
      const custom = system.template?.dice;
      if (!(await diceTable.askThrow({ label, expression: dice, dice: custom }))) return;
      const result = await session.roll({ label, expression: dice, dice: custom, secret: true });
      if (result.ok) done?.();
      if (result.ok && !tray) toast(`${label}: ${result.value.result.total}`);
      if (!result.ok) toast.error('Não foi possível rolar', { description: result.error.message });
    })();
  };

  const filters = (
    <>
      <div className="relative flex-[1_1_230px]">
        <SearchIcon
          size={18}
          aria-hidden
          className="dim pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
        />
        <input
          type="search"
          aria-label="Buscar"
          placeholder="Buscar pelo nome"
          value={search}
          style={{ paddingLeft: '2.2rem' }}
          onChange={(event) => {
            setSearch(event.target.value);
            setShown(PAGE);
          }}
        />
      </div>
      <div className="grid w-full grid-cols-2 gap-2">
        <select aria-label="Tipo" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="">Todo tipo</option>
          {system.kinds.map(([one]) => (
            <option key={one}>{one}</option>
          ))}
        </select>
        <select
          aria-label={system.levelLabel}
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        >
          <option value="">Qualquer {system.levelLabel.toLowerCase()}</option>
          {system.levels
            .filter(([at]) => ready.some((one) => one.level === at))
            .map(([at, name]) => (
              <option key={at} value={at}>
                {name}
              </option>
            ))}
        </select>
      </div>
    </>
  );

  return (
    <DiceContext
      value={rollFor((editing ?? (part === 'prontos' ? open?.creature : undefined))?.name)}
    >
      <div
        className="mst"
        data-claro={theme.current.light ? 'true' : undefined}
        data-letra={system.letter}
        style={themeStyle(theme.current)}
      >
        <header className="bar">
          <div>
            <b className="fc block truncate leading-tight">{title}</b>
            <span className="dim block truncate text-[.86rem] leading-tight">{system.label}</span>
          </div>
          <nav aria-label={title}>
            {PARTS.filter(([id]) => id !== 'npcs' || people).map(([id, label, glyph]) => (
              <button
                key={id}
                type="button"
                className="tab"
                aria-current={!painting && part === id ? 'page' : undefined}
                onClick={() => go(id)}
              >
                <Glyph name={glyph} size={18} />
                {label}
                {id === 'encontro' && count > 0 && <span className="selo">{count}</span>}
              </button>
            ))}
          </nav>
          <button
            type="button"
            className="ib"
            aria-label="Cores"
            title="Cores"
            aria-expanded={painting}
            onClick={() => setPainting(!painting)}
          >
            <PaletteIcon size={20} />
          </button>
          <button
            type="button"
            className="ib"
            aria-label="Desfazer"
            title="Desfazer"
            disabled={!undo}
            onClick={() => undo?.run()}
          >
            <Undo2Icon size={20} />
          </button>
        </header>

        <div className="miolo">
          {painting && (
            <div className="mb-6">
              <Colors theme={theme} />
            </div>
          )}
          {editing && (
            <EditorFrame
              key={editing.id}
              system={system}
              campaignId={campaign.id}
              creature={editing}
              onUndo={onUndo}
              onBack={() =>
                go(home(own.find((one) => one.creature.id === editing.id)?.creature ?? editing))
              }
              onEncounter={() => toEncounter('campanha', editing)}
              onFight={active ? (creature) => void fight('campanha', creature) : undefined}
              onCopy={(creature, to) => void keep(fresh(adjusted(creature, to)))}
              onRemove={() => setRemoving(editing)}
            />
          )}

          {!editing && part === 'galeria' && (
            <>
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <div className="mr-auto">
                  <h1 className="fd text-[1.6rem] leading-tight">Seus {noun.many}</h1>
                  <p className="dim">{campaign.name}. Os jogadores não veem.</p>
                </div>
                <button type="button" className="b p" onClick={() => go('criar')}>
                  <Glyph name="dado" /> Criar {noun.one}
                </button>
                <button
                  type="button"
                  className="b"
                  disabled={full}
                  onClick={() => file.current?.click()}
                >
                  Carregar arquivo
                </button>
                <input
                  ref={file}
                  hidden
                  type="file"
                  accept=".json,application/json"
                  aria-label={`Arquivo de ${noun.many}`}
                  onChange={(event) => {
                    const [chosen] = event.target.files ?? [];
                    if (chosen) void load(chosen);
                    event.target.value = '';
                  }}
                />
                {own.length > 0 && (
                  <button
                    type="button"
                    className="b"
                    onClick={() =>
                      saveCreatures(
                        system.id,
                        own.map(({ creature }) => creature),
                      )
                    }
                  >
                    Salvar todos
                  </button>
                )}
              </div>
              {gallery.length > 5 && <div className="mb-4 flex flex-wrap gap-2">{filters}</div>}
              {gallery.length === 0 && (
                <div className="pan !py-12 text-center">
                  <span className="ac inline-block">
                    <Glyph name={system.empty ?? 'dragao'} size={90} />
                  </span>
                  <p className="fc mt-2 text-[1.25rem]">Nenhum {noun.one} ainda</p>
                  <p className="dim mb-4">
                    Gere um ao acaso, monte do seu jeito ou comece por um dos {ready.length}{' '}
                    prontos.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button type="button" className="b p" onClick={() => go('criar')}>
                      Criar o primeiro
                    </button>
                    <button type="button" className="b" onClick={() => go('prontos')}>
                      Ver os prontos
                    </button>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {(gallery.length > 5 ? gallery.filter(matches) : gallery).map((one) => (
                  <article key={one.creature.id} className="ge">
                    <Cover
                      system={system}
                      campaignId={campaign.id}
                      creature={one.creature}
                      onOpen={() => setEditingId(one.creature.id)}
                    />
                    <div className="flex-1 p-3">
                      <button
                        type="button"
                        className="lk fc text-[1.06rem] leading-tight"
                        onClick={() => setEditingId(one.creature.id)}
                      >
                        {one.creature.name}
                      </button>
                      <p className="dim text-[.92rem]">{one.kind}</p>
                      <p className="mt-1 text-[.94rem]">{system.summary(one.creature)}</p>
                    </div>
                    <div className="row flex justify-between px-1 py-0.5">
                      <button
                        type="button"
                        className="b g s"
                        aria-label={`Pôr ${one.creature.name} no encontro`}
                        onClick={() => toEncounter('campanha', one.creature)}
                      >
                        Ao encontro
                      </button>
                      {active && (
                        <button
                          type="button"
                          className="b g s"
                          disabled={adding}
                          aria-label={`Pôr ${one.creature.name} no combate`}
                          onClick={() => void fight('campanha', one.creature)}
                        >
                          <Glyph name="espadas" size={18} />
                        </button>
                      )}
                      <span className="flex">
                        <button
                          type="button"
                          className="ib"
                          disabled={full}
                          aria-label={`Duplicar ${one.creature.name}`}
                          onClick={() =>
                            void keep(fresh(one.creature, `${one.creature.name} (cópia)`))
                          }
                        >
                          <CopyPlusIcon size={18} />
                        </button>
                        <button
                          type="button"
                          className="ib"
                          aria-label={`Apagar ${one.creature.name}`}
                          onClick={() => setRemoving(one.creature)}
                        >
                          <Trash2Icon size={18} />
                        </button>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {!editing && part === 'criar' && (
            <Creator
              system={system}
              campaignId={campaign.id}
              startLevel={
                system.levels.some(([at]) => at === group.level)
                  ? group.level
                  : (system.levels[0]?.[0] ?? 1)
              }
              full={full}
              onKeep={keep}
              onFight={
                active
                  ? async (creature, portrait) => {
                      const saved = await campaigns.saveCreature(campaign.id, creature, portrait);
                      if (saved.ok) await fight('campanha', creature);
                      else {
                        toast.error('Não foi possível guardar', {
                          description: saved.error.message,
                        });
                      }
                    }
                  : undefined
              }
            />
          )}

          {!editing && part === 'prontos' && (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
              <Section title={`${ready.length} prontos de ${system.label}`}>
                <div className="mb-2 flex flex-wrap gap-2">{filters}</div>
                {found.length === 0 && (
                  <p className="dim py-3">
                    {ready.length === 0
                      ? 'Esta campanha usa uma versão do sistema sem bestiário. Atualize o sistema para ver os prontos.'
                      : `Nenhum ${noun.one} com esse filtro.`}
                  </p>
                )}
                {found.slice(0, shown).map((one) => (
                  <div key={one.creature.id} className="contents">
                    <button
                      type="button"
                      className="row flex w-full items-center gap-3 px-2 py-2 text-left"
                      aria-pressed={open === one}
                      onClick={() => {
                        setOpenId(one.creature.id);
                        setVersion('normal');
                        setAmount(1);
                      }}
                    >
                      <span className="ac">
                        <Glyph name={glyphOf(system, one.creature)} size={26} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b>{one.creature.name}</b>
                        <span className="dim block text-[.92rem]">
                          {one.kind}, {system.summary(one.creature)}
                        </span>
                      </span>
                      <b className="fc" aria-label={system.badge(one.level)}>
                        {String(one.level).replace('-', '−')}
                      </b>
                    </button>
                    {/* No celular a ficha abre logo abaixo do nome. */}
                    {openId === one.creature.id && (
                      <div className="py-2 lg:hidden">{readyCard(one.creature)}</div>
                    )}
                  </div>
                ))}
                {found.length > shown && (
                  <button
                    type="button"
                    className="b mt-2 w-full"
                    onClick={() => setShown(shown + PAGE)}
                  >
                    Mostrar mais ({found.length - shown})
                  </button>
                )}
              </Section>
              <div className="grid gap-3 max-lg:hidden lg:sticky lg:top-[64px]">
                {open && readyCard(open.creature)}
              </div>
            </div>
          )}

          {!editing && part === 'npcs' && people && (
            <PeoplePart
              system={system}
              people={people}
              campaignId={campaign.id}
              own={own.map(({ creature }) => creature).filter(isPerson)}
              full={full}
              busy={adding}
              onOpen={setEditingId}
              onKeep={(creature) => void keep(fresh(creature))}
              onFight={
                active
                  ? (creature) =>
                      void (async () => {
                        const one = fresh(creature);
                        const saved = await campaigns.saveCreature(campaign.id, one);
                        if (saved.ok) await fight('campanha', one);
                        else
                          toast.error('Não foi possível guardar', {
                            description: saved.error.message,
                          });
                      })()
                  : undefined
              }
            />
          )}

          {!editing && part === 'encontro' && (
            <Encounter
              system={system}
              campaign={campaign}
              lines={lines}
              draft={draft}
              setDraft={setDraft}
              group={group}
              fromTable={seated.length > 0 && draft.players === null && draft.level === null}
              adding={adding}
              onCount={change}
              onCombat={() =>
                void toCombat(lines).then((done) => {
                  // Quem já está no combate sai da lista, para não entrar duas vezes.
                  if (done) setDraft((now) => ({ ...now, entries: [] }));
                })
              }
              onDraw={draw}
              rollFor={rollFor}
              onGallery={() => go('galeria')}
            />
          )}

          <p className="dim mt-10 max-w-[80ch] text-[.86rem]">{system.credits}</p>
        </div>

        <AlertDialog open={removing !== null} onOpenChange={(now) => !now && setRemoving(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Apagar {removing?.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Ele sai do bestiário da campanha e não dá para desfazer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  if (!removing) return;
                  if (editingId === removing.id) go(home(removing));
                  void campaigns.removeCreature(campaign.id, removing.id);
                }}
              >
                Apagar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DiceContext>
  );

  /** A ficha de um pronto, com o que fazer com ele. */
  function readyCard(creature: Creature) {
    const shownCreature = adjusted(creature, version);
    return (
      <>
        {system.adjust && (
          <div role="group" aria-label="Força da criatura" className="flex gap-2">
            {VERSIONS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={version === id ? 'b s p' : 'b s'}
                aria-pressed={version === id}
                onClick={() => setVersion(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <CreatureSheet system={system} campaignId={campaign.id} creature={shownCreature} />
        <div className="flex w-full flex-wrap gap-2">
          <button
            type="button"
            className="b p flex-[1_1_160px]"
            disabled={full}
            onClick={() => void keep(fresh(shownCreature))}
          >
            Usar como base
          </button>
          <div className="flex flex-[1_1_190px] gap-1.5">
            <span className="w-16">
              <Count aria-label="Quantos" max={20} value={amount} onChange={setAmount} />
            </span>
            <button
              type="button"
              className="b flex-1"
              onClick={() => toEncounter('sistema', creature, version, amount)}
            >
              Pôr no encontro
            </button>
          </div>
          {active && (
            <button
              type="button"
              className="b flex-[1_1_100%]"
              disabled={adding}
              onClick={() => void fight('sistema', shownCreature, version, amount)}
            >
              <Glyph name="espadas" size={18} /> Pôr no combate com{' '}
              {cards ? 'a carta puxada' : 'a iniciativa rolada'}
            </button>
          )}
        </div>
      </>
    );
  }
}
