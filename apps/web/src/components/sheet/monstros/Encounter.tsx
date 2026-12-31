import {
  combatantEffects,
  damageCombatant,
  INITIATIVE_RANGE,
  nextTurn,
  removeCombatant,
  setCombatantEffects,
  startCombat,
  addCombatant,
  turnOf,
  turnOrder,
  updateCombatant,
  type Campaign,
  type Combatant,
  type Creature,
  type Tracker,
  type TurnSpent,
  cardsOnTable,
} from '@tabula/domain';
import { XIcon } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { dealtCard, MasterCard, SpendCard } from '@/components/live/InitiativeCards';
import { useServices } from '@/app/services-context';
import { strikeWith, turnKitOf, type TurnKit } from '@/components/live/turn-kit';
import { TurnPips } from '@/components/live/TurnPips';
import {
  clampInitiative,
  combatStart,
  useCombatSheets,
  useMissingInitiatives,
} from '@/components/live/combat-sheets';
import { useLiveSession } from '@/components/live/use-live-session';
import { CreatureSheet, glyphOf } from './CreatureSheet';
import { DiceContext, type RollDice } from './dice';
import { Count, Field, Glyph, Section, Select, Text } from './parts';
import { MONSTER, type Group, type MonsterSystem } from './system';
import type { Draft, Entry } from './use-encounter';

/** Uma linha do encontro já com a criatura na versão certa. */
export interface Line extends Entry {
  creature: Creature;
}

/** A dificuldade, o sorteio e a ordem de iniciativa, ligada ao combate da mesa. */
export function Encounter({
  system,
  campaign,
  lines,
  draft,
  setDraft,
  group,
  fromTable,
  adding,
  onCount,
  onCombat,
  onDraw,
  rollFor,
  onGallery,
}: {
  system: MonsterSystem;
  campaign: Campaign;
  lines: readonly Line[];
  draft: Draft;
  setDraft: (next: Draft) => void;
  group: Group;
  /** O grupo saiu da mesa, e não do que o Mestre escreveu. */
  fromTable: boolean;
  adding: boolean;
  onCount: (line: Line, by: number) => void;
  onCombat: () => void;
  onDraw: (grade: string, kind: string) => void;
  /** Rola em nome de alguém; `done` é chamado quando os dados caem. */
  rollFor: (name?: string) => (what: string, dice: string, done?: () => void) => void;
  onGallery: () => void;
}) {
  const { session } = useServices();
  const live = useLiveSession();
  const [grade, setGrade] = useState(system.encounter.startGrade);
  const [kind, setKind] = useState('');
  const [seen, setSeen] = useState<{ creature: Creature; fighter?: string } | null>(null);
  const kit = turnKitOf(campaign.templateRef.id);
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const tracker = active ? live.initiative : null;
  const total = lines.reduce(
    (sum, { creature, count }) =>
      sum + system.encounter.weight(system.levelOf(creature), group) * count,
    0,
  );
  const { name, text } = system.encounter.describe(
    total,
    group,
    lines.reduce((sum, { count }) => sum + count, 0),
  );
  const find = ({ creature }: Combatant) => {
    if (!creature) return undefined;
    const list = creature.origin === 'campanha' ? campaign.bestiary : system.template?.bestiary;
    return list?.find(({ id }) => id === creature.id);
  };
  const fighter = tracker?.combatants.find(({ id }) => id === seen?.fighter);
  /** Quem está no combate ataca com as ações dele. */
  const rollSeen: RollDice = (what, dice) => {
    const roll = rollFor(fighter?.name ?? seen?.creature.name);
    const attack = seen?.creature.attacks.find((one) => one.roll && one.name === what);
    if (!kit || !attack || !fighter || tracker?.phase !== 'combate') return roll(what, dice);
    const turn = turnOf(tracker, fighter);
    const strike = strikeWith(kit, attack, dice, turn, tracker.activeId === fighter.id);
    roll(what, strike.roll, () => session.changeTurn(fighter.id, strike.spend));
  };
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)]">
      <div className="grid gap-5">
        <Section title="Dificuldade">
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Personagens" className="w-[84px]">
              <Count
                max={12}
                value={group.players}
                onChange={(players) => setDraft({ ...draft, players })}
              />
            </Field>
            {system.encounter.level && (
              <Field label="Nível do grupo" className="w-[96px]">
                <Count
                  max={20}
                  value={group.level}
                  onChange={(level) => setDraft({ ...draft, level })}
                />
              </Field>
            )}
            <div className="min-w-[200px] flex-1">
              <b className="fc text-[1.35rem]">{name}</b>
              <p className="dim text-[.95rem]">
                {text}
                {fromTable && ' O grupo é o da mesa.'}
              </p>
            </div>
          </div>
        </Section>

        <Section title="Sortear um encontro">
          <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <Select
              label="Dificuldade"
              value={grade}
              options={system.encounter.grades.map((one) => [one, one])}
              onChange={setGrade}
            />
            <Select
              label="Tipo"
              value={kind}
              options={[
                ['', 'Qualquer'],
                ...system.kinds.map(([one]): [string, string] => [one, one]),
              ]}
              onChange={setKind}
            />
            <button
              type="button"
              className="b p col-span-2 sm:col-span-1"
              onClick={() => onDraw(grade, kind)}
            >
              <Glyph name="dado" /> Sortear
            </button>
          </div>
          <p className="dim mt-2 text-[.93rem]">Usa os prontos e o grupo informado acima.</p>
        </Section>

        <Section title="Quem entra">
          {lines.length === 0 ? (
            <>
              <b>Ninguém no encontro.</b>
              <p className="dim mb-3">Sorteie acima, ou ponha da galeria e dos prontos.</p>
              <button type="button" className="b" onClick={onGallery}>
                Ir para a galeria
              </button>
            </>
          ) : (
            <>
              <ul aria-label="Criaturas do encontro">
                {lines.map((line) => (
                  <li
                    key={`${line.origin}:${line.id}:${line.kind}`}
                    className="row flex items-center gap-2 px-1 py-2"
                  >
                    <span className="ac">
                      <Glyph name={glyphOf(system, line.creature)} size={26} />
                    </span>
                    <button
                      type="button"
                      className="lk min-w-0 flex-1"
                      onClick={() => setSeen({ creature: line.creature })}
                    >
                      <span className="block truncate">{line.creature.name}</span>
                      <span className="dim block text-[.92rem] font-medium">
                        {system.badge(system.levelOf(line.creature))},{' '}
                        {system.summary(line.creature)}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="b s"
                      aria-label={`Tirar um ${line.creature.name}`}
                      onClick={() => onCount(line, -1)}
                    >
                      −
                    </button>
                    <b className="w-5 text-center tabular-nums">{line.count}</b>
                    <button
                      type="button"
                      className="b s"
                      aria-label={`Pôr mais um ${line.creature.name}`}
                      onClick={() => onCount(line, 1)}
                    >
                      +
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="b p"
                  disabled={!active || adding}
                  onClick={onCombat}
                >
                  <Glyph name="espadas" size={18} /> Pôr no combate
                </button>
                <button
                  type="button"
                  className="b"
                  onClick={() => setDraft({ ...draft, entries: [] })}
                >
                  Limpar
                </button>
                {!active && (
                  <span className="dim text-[.93rem]">
                    Inicie a sessão para mandar ao combate. O encontro fica guardado aqui.
                  </span>
                )}
              </div>
            </>
          )}
        </Section>

        {active && (
          <Round
            system={system}
            campaign={campaign}
            tracker={tracker}
            find={find}
            kit={kit}
            onSee={(creature, fighter) => setSeen({ creature, fighter })}
          />
        )}
      </div>
      <div className="lg:sticky lg:top-[64px]">
        {seen ? (
          <DiceContext value={rollSeen}>
            <CreatureSheet system={system} campaignId={campaign.id} creature={seen.creature} />
          </DiceContext>
        ) : (
          <div className="pan max-lg:hidden !py-12 text-center">
            <p className="dim">
              Toque no nome de um {(system.noun ?? MONSTER).one} para ver a ficha dele e rolar os
              ataques.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** A rodada do combate da mesa: a mesma que aparece no painel Combate. */
function Round({
  system,
  campaign,
  tracker,
  find,
  kit,
  onSee,
}: {
  system: MonsterSystem;
  campaign: Campaign;
  tracker: Tracker | null;
  find: (one: Combatant) => Creature | undefined;
  kit: TurnKit | undefined;
  onSee: (creature: Creature, fighter: string) => void;
}) {
  const { session, campaigns, catalog } = useServices();
  const live = useLiveSession();
  const campaignId = campaign.id;
  const compiled = useMemo(
    () => system.template && catalog.compile(system.template),
    [catalog, system.template],
  );
  const cards = turnKitOf(system.template?.id)?.cards;
  const missing = useMissingInitiatives(campaignId, compiled);
  const sheets = useCombatSheets(campaign);
  const [sheetId, setSheetId] = useState('');
  const [name, setName] = useState('');
  const [initiative, setInitiative] = useState('10');
  const update = (change: (now: Tracker) => Tracker | null) => {
    const players =
      live.kind === 'mestre'
        ? live.players.map((player) => ({
            id: player.sheetId,
            name: player.sheet?.name ?? player.displayName,
            userId: player.userId,
          }))
        : [];
    const result = session.updateInitiative(campaignId, (now) =>
      change(now ?? startCombat(players)),
    );
    if (!result.ok) {
      toast.error('Não foi possível alterar o combate', { description: result.error.message });
    }
    return result.ok;
  };
  const inCombat = (id: string) =>
    tracker?.combatants.some((one) => one.id === id || one.npcSheetId === id) ?? false;
  const seats = live.kind === 'mestre' ? live.players.filter((p) => !inCombat(p.sheetId)) : [];
  const free = sheets.filter(({ id }) => !inCombat(id));
  /** Uma ficha entra com a iniciativa dela já rolada: a de um jogador ou uma do Mestre. */
  const addSheet = async () => {
    const seat = seats.find((player) => player.sheetId === sheetId);
    const sheet = seat ? seat.sheet : free.find(({ id }) => id === sheetId);
    if (!sheet || !compiled) return;
    const start = combatStart(sheet, compiled);
    const count = cards ? await cards.count(sheet.values) : 1;
    const name = sheet.name.slice(0, 60);
    let initiative = 0;
    if (cards) initiative = 1;
    else if (start.initiative) {
      const rolled = await session.roll({
        label: `Iniciativa: ${name}`,
        expression: start.initiative,
        secret: !seat,
      });
      if (!rolled.ok) {
        toast.error('Não foi possível rolar', { description: rolled.error.message });
        return;
      }
      initiative = clampInitiative(rolled.value.result.total);
    }
    if (!seat && !campaign.npcs?.includes(sheetId)) {
      const added = await campaigns.addNpc(campaignId, sheetId);
      if (!added.ok) {
        toast.error('Não foi possível trazer a ficha', { description: added.error.message });
        return;
      }
    }
    const done = update((now) =>
      addCombatant(now, {
        name,
        initiative,
        ...(cards && dealtCard(cardsOnTable(now), count)),
        hidden: false,
        ...(seat
          ? { id: sheetId, kind: 'jogador', userId: seat.userId }
          : {
              id: crypto.randomUUID(),
              kind: 'npc',
              npcSheetId: sheetId,
              ...(start.hp && { hp: start.hp }),
            }),
      }),
    );
    if (done) setSheetId('');
  };
  const order = tracker ? turnOrder(tracker.combatants) : [];
  const started = tracker?.phase === 'combate';
  return (
    <Section title={started ? `Rodada ${tracker.round}` : 'Iniciativa'}>
      {order.length === 0 && (
        <p className="dim">
          Ninguém no combate. Os {(system.noun ?? MONSTER).many} entram com a{' '}
          {cards ? 'carta já puxada' : 'iniciativa já rolada'}.
        </p>
      )}
      <ul aria-label="Combate da mesa">
        {tracker &&
          order.map((one) => (
            <Fighter
              key={one.id}
              one={one}
              system={system}
              turn={started && tracker.activeId === one.id}
              creature={find(one)}
              effects={combatantEffects(tracker, one)
                .map((effect) => effect.name)
                .join(', ')}
              onSee={onSee}
              update={update}
              card={
                cards && (
                  <>
                    <MasterCard one={one} tracker={tracker} />
                    <SpendCard one={one} tracker={tracker} cards={cards} buttonClass="b s" />
                  </>
                )
              }
              {...(kit && started && { actions: { kit, now: turnOf(tracker, one) } })}
            />
          ))}
      </ul>
      {order.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {missing.missing > 0 && (
            <button type="button" className="b p" onClick={() => void missing.roll()}>
              <Glyph name="dado" size={18} /> {missing.label}
            </button>
          )}
          <button
            type="button"
            className={missing.missing > 0 ? 'b' : 'b p'}
            onClick={() => update(nextTurn)}
          >
            {started ? 'Passar a vez' : 'Começar'}
          </button>
          <button
            type="button"
            className="b"
            disabled={!started}
            onClick={() =>
              update((now) => ({ ...now, phase: 'preparando', round: 1, activeId: null }))
            }
          >
            Recomeçar
          </button>
          <button type="button" className="b" onClick={() => update(() => null)}>
            Encerrar o combate
          </button>
        </div>
      )}
      {seats.length + free.length > 0 && (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <Select
            label="Pôr uma ficha"
            className="min-w-0 flex-[1_1_160px]"
            value={sheetId}
            options={[
              ['', 'Escolha a ficha'],
              ...seats.map((player): [string, string] => [
                player.sheetId,
                `${player.sheet?.name ?? player.displayName} (jogador)`,
              ]),
              ...free.map((sheet): [string, string] => [sheet.id, sheet.name]),
            ]}
            onChange={setSheetId}
          />
          <button type="button" className="b" disabled={!sheetId} onClick={() => void addSheet()}>
            {cards ? 'Puxar carta e pôr na ordem' : 'Rolar e pôr na ordem'}
          </button>
        </div>
      )}
      <form
        className="mt-4 flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const value = Math.trunc(Number(initiative));
          if (!name.trim() || (!cards && !Number.isFinite(value))) return;
          const done = update((now) =>
            addCombatant(now, {
              id: crypto.randomUUID(),
              name: name.trim().slice(0, 60),
              initiative: clampInitiative(value),
              ...(cards && dealtCard(cardsOnTable(now))),
              kind: 'npc',
              hidden: false,
            }),
          );
          if (done) setName('');
        }}
      >
        <Text
          label="Mais alguém"
          className="min-w-0 flex-[1_1_160px]"
          placeholder="Nome"
          maxLength={60}
          value={name}
          onChange={setName}
        />
        {!cards && (
          <Text
            label="Iniciativa"
            className="w-[80px]"
            center
            value={initiative}
            onChange={setInitiative}
          />
        )}
        <button type="submit" className="b" disabled={!name.trim()}>
          Pôr na ordem
        </button>
      </form>
    </Section>
  );
}

function Fighter({
  one,
  system,
  turn,
  creature,
  effects,
  onSee,
  update,
  actions,
  card,
}: {
  /** A carta, no lugar do número. */
  card?: ReactNode;
  one: Combatant;
  system: MonsterSystem;
  turn: boolean;
  creature: Creature | undefined;
  effects: string;
  onSee: (creature: Creature, fighter: string) => void;
  update: (change: (now: Tracker) => Tracker) => boolean;
  actions?: { kit: TurnKit; now: TurnSpent } | undefined;
}) {
  const { session } = useServices();
  const [amount, setAmount] = useState('');
  const hit = (sign: 1 | -1) => {
    const value = Math.trunc(Number(amount));
    if (!(value > 0)) return;
    update((now) => damageCombatant(now, one.id, sign * value));
    setAmount('');
  };
  return (
    <li
      className="row px-2 py-2.5"
      data-vez={turn}
      aria-current={turn ? 'true' : undefined}
      style={one.hp?.value === 0 ? { opacity: 0.55 } : undefined}
    >
      <div className="flex items-center gap-2">
        {card ?? (
          <input
            // Muda por fora quando o valor de lá muda; aqui, só vale ao sair do campo.
            key={one.initiative}
            defaultValue={one.initiative}
            inputMode="numeric"
            aria-label={`Iniciativa de ${one.name}`}
            style={{ textAlign: 'center', width: 52, padding: '0.4rem 0' }}
            onBlur={(event) => {
              const value = Math.trunc(Number(event.target.value));
              if (event.target.value.trim() && Math.abs(value) <= INITIATIVE_RANGE) {
                if (value !== one.initiative)
                  update((now) => updateCombatant(now, one.id, { initiative: value }));
              } else event.target.value = String(one.initiative);
            }}
          />
        )}
        {creature && (
          <span className="ac">
            <Glyph name={glyphOf(system, creature)} size={26} />
          </span>
        )}
        {creature ? (
          <button
            type="button"
            className="lk min-w-0 flex-1 truncate"
            onClick={() => onSee(creature, one.id)}
          >
            {one.name}
          </button>
        ) : (
          <b className="min-w-0 flex-1 truncate">{one.name}</b>
        )}
        {actions && (
          <span className="ac">
            <TurnPips
              kit={actions.kit}
              name={one.name}
              turn={actions.now}
              lost={actions.kit.lost?.(effects.split(', ')) ?? 0}
              active={turn}
              onChange={(change) => session.changeTurn(one.id, change)}
            />
          </span>
        )}
        {creature && (
          <span className="dim max-sm:hidden">{system.summary(creature).split(',')[0]}</span>
        )}
        <button
          type="button"
          className="ib"
          aria-label={`Tirar ${one.name}`}
          onClick={() => update((now) => removeCombatant(now, one.id))}
        >
          <XIcon size={20} />
        </button>
      </div>
      {one.hp && (
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <div
            className="vb min-w-0 flex-[1_1_150px]"
            role="meter"
            aria-label={`Vida de ${one.name}`}
            aria-valuemin={0}
            aria-valuenow={one.hp.value}
            aria-valuemax={one.hp.max}
          >
            <div>
              <i style={{ transform: `scaleX(${one.hp.value / one.hp.max})` }} />
            </div>
            <span>
              {one.hp.value} / {one.hp.max}
            </span>
          </div>
          <button type="button" className="b s" onClick={() => hit(1)}>
            Dano
          </button>
          <input
            inputMode="numeric"
            aria-label={`Dano ou cura em ${one.name}`}
            placeholder="0"
            value={amount}
            style={{ textAlign: 'center', width: 62 }}
            onChange={(event) => setAmount(event.target.value)}
          />
          <button type="button" className="b s" onClick={() => hit(-1)}>
            Cura
          </button>
        </div>
      )}
      <input
        key={effects}
        className="mt-1.5"
        defaultValue={effects}
        placeholder="Condições, separadas por vírgula"
        aria-label={`Condições de ${one.name}`}
        onBlur={(event) => {
          const next = event.target.value;
          if (next !== effects) update((now) => setCombatantEffects(now, one.id, next.split(',')));
        }}
      />
    </li>
  );
}
