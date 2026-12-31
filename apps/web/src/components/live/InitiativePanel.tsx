import {
  addCombatant,
  codexConditions,
  combatantEffects,
  CREATURE_HP_MAX,
  damageCombatant,
  INITIATIVE_RANGE,
  nextTurn,
  parseInitiativeInput,
  previousTurn,
  removeCombatant,
  setCombatantEffects,
  spendCombatant,
  startCombat,
  turnOf,
  turnOrder,
  updateCombatant,
  type CharacterSheet,
  type CodexPage,
  type CompiledTemplate,
  type Combatant,
  type Creature,
  type CreatureOrigin,
  type CustomDie,
  type PublicTracker,
  type Tracker,
  cardsOnTable,
  type SheetValues,
} from '@tabula/domain';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DicesIcon,
  EyeIcon,
  EyeOffIcon,
  PlusIcon,
  ScrollTextIcon,
  SkullIcon,
  SwordsIcon,
  Trash2Icon,
  UserIcon,
} from 'lucide-react';
import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import { useServices } from '@/app/services-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CampaignCreatureDialog } from '@/components/bestiary/CampaignCreatureDialog';
import { CreatureFace } from '@/components/bestiary/CreaturePortrait';
import { ConditionTags } from '@/components/codex/CodexPageDialog';
import {
  CombatantConditions,
  CombatantHp,
  ConditionBadge,
  CreatureSheetDialog,
} from './CombatCreature';
import { combatStart, useMissingInitiatives } from './combat-sheets';
import { useDiceSettings } from './use-dice-table';
import { CardTag, dealtCard, MasterCard, PlayerCards, SpendCard } from './InitiativeCards';
import { turnKitOf, type TurnKit } from './turn-kit';
import { TurnPips } from './TurnPips';
import { useInitiativeRoll } from './use-initiative-roll';
import { useLiveSession } from './use-live-session';

/** Quantas criaturas iguais o Mestre adiciona de uma vez. */
const MAX_AT_ONCE = 10;

const parseInitiative = (text: string): number | null => {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isInteger(value) && Math.abs(value) <= INITIATIVE_RANGE
    ? value
    : null;
};

/**
 * Iniciativa editável de um participante. Grava ao sair do campo ou com Enter, e não a cada
 * tecla: senão a lista se reordenaria no meio da digitação.
 */
function InitiativeInput({
  name,
  value,
  onCommit,
}: {
  name: string;
  value: number;
  onCommit: (value: number) => void;
}) {
  // Sem efeito para acompanhar o valor externo: quem usa remonta pela `key` quando ele muda.
  const [draft, setDraft] = useState(String(value));
  const commit = () => {
    const parsed = parseInitiative(draft);
    if (parsed === null) setDraft(String(value));
    else if (parsed !== value) onCommit(parsed);
  };
  return (
    <Input
      aria-label={`Iniciativa de ${name}`}
      inputMode="numeric"
      value={draft}
      aria-invalid={parseInitiative(draft) === null}
      className="h-8 w-14 shrink-0 text-center tabular-nums"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
      }}
    />
  );
}

function RoundTitle({ tracker }: { tracker: { phase: string; round: number } | null }) {
  return (
    <CardTitle className="flex items-center gap-2">
      <SwordsIcon className="size-4" />
      <h2>Combate</h2>
      {tracker && (
        <Badge variant="secondary">
          {tracker.phase === 'preparando' ? 'Preparando' : `Rodada ${tracker.round}`}
        </Badge>
      )}
    </CardTitle>
  );
}

const NO_DICE: readonly CustomDie[] = [];
const NO_NPCS: readonly CharacterSheet[] = [];
const NO_BESTIARY = { campaign: [], system: [] };
const NO_PAGES: readonly CodexPage[] = [];
/** Valor do seletor de criatura quando o Mestre digita uma avulsa. */
const AVULSA = '__avulsa__';

const pickKey = (origin: CreatureOrigin, id: string) => `${origin}:${id}`;

const parseHp = (text: string): number | null => {
  const value = Number(text.trim());
  return text.trim() !== '' && Number.isInteger(value) && value >= 1 && value <= CREATURE_HP_MAX
    ? value
    : null;
};

/** Ordem de turno, do lado do Mestre: monta o combate, define iniciativas e passa a vez. */
export function GameMasterInitiative({
  campaignId,
  checkDice = '1d20',
  dice = NO_DICE,
  bestiary = NO_BESTIARY,
  npcs = NO_NPCS,
  npcIds,
  compiled,
  codex = NO_PAGES,
}: {
  campaignId: string;
  /** Dado dos testes do sistema: um modificador ("+3") rola com ele. */
  checkDice?: string | undefined;
  /** Dados do sistema (`4dF`), aceitos nas iniciativas digitadas. */
  dice?: readonly CustomDie[] | undefined;
  /** Criaturas prontas: do bestiário da campanha e do sistema. */
  bestiary?: { campaign: readonly Creature[]; system: readonly Creature[] } | undefined;
  /** Fichas que podem entrar no combate, e o sistema para ler o PV e a iniciativa delas. */
  npcs?: readonly CharacterSheet[] | undefined;
  /** Quais já são NPCs da campanha. As outras viram ao entrar no combate. */
  npcIds?: readonly string[] | undefined;
  compiled?: CompiledTemplate | undefined;
  /** Códice do sistema: as condições sugeridas e a página de cada uma. */
  codex?: readonly CodexPage[] | undefined;
}) {
  const suggestions = useMemo(() => codexConditions(codex), [codex]);
  const { session, campaigns } = useServices();
  const missing = useMissingInitiatives(campaignId, compiled);
  // Com os dados 3D, as rolagens já aparecem na mesa de dados: sem aviso repetido.
  const { enabled: tray } = useDiceSettings();
  const live = useLiveSession();
  const base = useId();
  const [name, setName] = useState('');
  const [initiative, setInitiative] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [hidden, setHidden] = useState(false);
  const [hpText, setHpText] = useState('');
  const [picked, setPicked] = useState<{ origin: CreatureOrigin; id: string } | null>(null);
  const [pickedNpc, setPickedNpc] = useState<string | null>(null);
  const [sheetOf, setSheetOf] = useState<string | null>(null);
  const [editing, setEditing] = useState<Creature | null>(null);
  const [adding, setAdding] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  if (live.kind !== 'mestre' || live.campaignId !== campaignId) return null;
  const tracker = live.initiative;
  const kit = turnKitOf(compiled?.template.id);

  const change = (update: (current: Tracker | null) => Tracker | null) => {
    const result = session.updateInitiative(campaignId, update);
    if (!result.ok)
      toast.error('Não foi possível alterar o combate', { description: result.error.message });
  };
  const start = () =>
    change(() =>
      startCombat(
        live.players.map((player) => ({
          id: player.sheetId,
          name: player.sheet?.name ?? player.displayName,
          userId: player.userId,
        })),
      ),
    );
  const findCreature = (ref: { origin: CreatureOrigin; id: string } | undefined) =>
    ref &&
    (ref.origin === 'campanha' ? bestiary.campaign : bestiary.system).find((c) => c.id === ref.id);
  const pick = (value: string) => {
    setPicked(null);
    setPickedNpc(null);
    if (value === AVULSA) return;
    const npc = npcs.find((sheet) => value === `npc:${sheet.id}`);
    if (npc) {
      const start = compiled && combatStart(npc, compiled);
      setPickedNpc(npc.id);
      setName(npc.name.slice(0, 60));
      setInitiative(start?.initiative ?? '');
      setHpText(start?.hp ? String(start.hp.max) : '');
      return;
    }
    const [origin, id] = value.split(/:(.*)/s) as [CreatureOrigin, string];
    const creature = findCreature({ origin, id });
    if (!creature) return;
    setPicked({ origin, id });
    setName(creature.name);
    setInitiative(creature.initiative ?? '');
    setHpText(String(creature.hp));
  };
  const hasBestiary = bestiary.campaign.length + bestiary.system.length + npcs.length > 0;
  const hpValue = parseHp(hpText);
  const validHp = hpText.trim() === '' || hpValue !== null;
  const cards = kit?.cards;
  // A carta sai ao entrar: não há o que digitar.
  const parsedInitiative = cards
    ? ({ kind: 'valor', value: 0 } as const)
    : parseInitiativeInput(initiative, checkDice, dice);
  const count = Number(quantity);
  const validCount = Number.isInteger(count) && count >= 1 && count <= MAX_AT_ONCE;

  // Adiciona uma ou mais criaturas. Com modificador ou rolagem, cada uma rola a própria
  // iniciativa, em segredo (só o Mestre vê no registro).
  const add = async (event: FormEvent) => {
    // O NPC entra com o PV que tem na ficha agora, se o máximo não foi mudado aqui.
    const npc = npcs.find((sheet) => sheet.id === pickedNpc);
    const npcHp = npc && compiled ? combatStart(npc, compiled).hp : undefined;
    const hpOf = (max: number) => (npcHp?.max === max ? npcHp : { value: max, max });
    event.preventDefault();
    const baseName = name.trim();
    if (!baseName || !parsedInitiative || !validCount || !validHp || adding) return;
    setAdding(true);
    const tracked = live.initiative?.combatants ?? [];
    try {
      const created: Combatant[] = [];
      for (let i = 1; i <= count; i++) {
        const label = count > 1 ? `${baseName} ${i}` : baseName;
        let value = parsedInitiative.kind === 'valor' ? parsedInitiative.value : 0;
        if (!cards && parsedInitiative.kind === 'rolar') {
          const rolled = await session.roll({
            label: `Iniciativa: ${label}`,
            expression: parsedInitiative.expression,
            secret: true,
          });
          if (!rolled.ok) {
            toast.error('Não foi possível rolar', { description: rolled.error.message });
            return;
          }
          value = rolled.value.result.total;
        }
        const initiativeValue = Math.max(-INITIATIVE_RANGE, Math.min(INITIATIVE_RANGE, value));
        created.push({
          id: crypto.randomUUID(),
          name: label,
          initiative: initiativeValue,
          ...(cards && dealtCard(cardsOnTable({ combatants: [...tracked, ...created] }))),
          kind: 'npc',
          hidden,
          ...(hpValue !== null ? { hp: hpOf(hpValue) } : {}),
          ...(pickedNpc ? { npcSheetId: pickedNpc } : {}),
          ...(picked ? { creature: picked } : {}),
        });
      }
      if (pickedNpc && !npcIds?.includes(pickedNpc)) {
        const added = await campaigns.addNpc(campaignId, pickedNpc);
        if (!added.ok) {
          toast.error('Não foi possível trazer a ficha', { description: added.error.message });
          return;
        }
      }
      change((current) => current && created.reduce(addCombatant, current));
      if (parsedInitiative.kind === 'rolar' && !tray) {
        toast(created.map((c) => `${c.name}: ${c.initiative}`).join(' · '), {
          description: `Iniciativa (${parsedInitiative.expression})`,
        });
      }
      setName('');
      setInitiative('');
      setQuantity('1');
      setHpText('');
      setPicked(null);
      setPickedNpc(null);
      nameRef.current?.focus();
    } finally {
      setAdding(false);
    }
  };

  if (!tracker) {
    return (
      <Card>
        <CardHeader>
          <RoundTitle tracker={null} />
        </CardHeader>
        <CardContent>
          <Button onClick={start}>
            <SwordsIcon /> Iniciar combate
          </Button>
        </CardContent>
      </Card>
    );
  }

  const order = turnOrder(tracker.combatants);
  const empty = order.length === 0;
  // Jogadores da sessão que ainda não estão no combate (ex.: entraram depois do início).
  const outside = live.players.filter(
    (player) => !tracker.combatants.some((c) => c.id === player.sheetId),
  );
  const addPlayer = (player: (typeof outside)[number]) =>
    change(
      (t) =>
        t &&
        addCombatant(t, {
          id: player.sheetId,
          name: player.sheet?.name ?? player.displayName,
          initiative: 0,
          kind: 'jogador',
          userId: player.userId,
          hidden: false,
        }),
    );
  return (
    <Card>
      <CardHeader>
        <RoundTitle tracker={tracker} />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {missing.missing > 0 && (
            <Button onClick={() => void missing.roll()}>
              <DicesIcon />
              {missing.label}
            </Button>
          )}
          <Button
            variant={missing.missing > 0 ? 'outline' : 'default'}
            disabled={empty}
            onClick={() => change((current) => current && nextTurn(current))}
          >
            {tracker.phase === 'preparando' ? 'Começar' : 'Próximo turno'} <ChevronRightIcon />
          </Button>
          {tracker.phase === 'combate' && (
            <Button
              variant="outline"
              aria-label="Turno anterior"
              onClick={() => change((current) => current && previousTurn(current))}
            >
              <ChevronLeftIcon />
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => change(() => null)}
          >
            Encerrar combate
          </Button>
        </div>

        {outside.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Fora do combate:</span>
            {outside.map((player) => {
              const name = player.sheet?.name ?? player.displayName;
              return (
                <Button
                  key={player.sheetId}
                  size="sm"
                  variant="outline"
                  className="h-7"
                  aria-label={`Adicionar ${name} ao combate`}
                  onClick={() => addPlayer(player)}
                >
                  <PlusIcon /> {name}
                </Button>
              );
            })}
          </div>
        )}

        {empty ? (
          <p className="text-muted-foreground text-sm">Ninguém no combate. Adicione abaixo.</p>
        ) : (
          <ol aria-label="Ordem de turno" className="space-y-1">
            {order.map((combatant) => {
              const current = combatant.id === tracker.activeId;
              const effects = combatantEffects(tracker, combatant);
              const rounds = Object.fromEntries(
                effects.flatMap((e) => (e.rounds === undefined ? [] : [[e.name, e.rounds]])),
              );
              return (
                <li
                  key={combatant.id}
                  aria-current={current ? 'step' : undefined}
                  className={cn(
                    // Sem espaço (coluna estreita, celular), os botões descem para a linha de
                    // baixo e o nome continua inteiro.
                    'flex flex-wrap items-center gap-x-2 rounded-md border px-2 py-1',
                    current && 'border-primary bg-primary/10',
                    combatant.hidden && 'border-dashed',
                  )}
                >
                  {cards ? (
                    <MasterCard one={combatant} tracker={tracker} />
                  ) : (
                    <InitiativeInput
                      key={`${combatant.id}:${combatant.initiative}`}
                      name={combatant.name}
                      value={combatant.initiative}
                      onCommit={(value) =>
                        change((t) => t && updateCombatant(t, combatant.id, { initiative: value }))
                      }
                    />
                  )}
                  {combatant.kind === 'jogador' ? (
                    <UserIcon
                      className="text-muted-foreground size-4 shrink-0"
                      aria-label="Jogador"
                    />
                  ) : (
                    <CreatureFace
                      campaignId={campaignId}
                      creature={findCreature(combatant.creature)}
                      fallback={
                        <SkullIcon
                          className="text-muted-foreground size-4 shrink-0"
                          aria-label="Criatura"
                        />
                      }
                    />
                  )}
                  <span className="min-w-24 flex-1">
                    <span
                      className={cn(
                        'block truncate',
                        current && 'font-semibold',
                        combatant.hp?.value === 0 && 'text-muted-foreground line-through',
                      )}
                    >
                      {combatant.name}
                    </span>
                    <ConditionTags
                      conditions={effects.map((e) => e.name)}
                      rounds={rounds}
                      pages={codex}
                      className="pb-0.5"
                      onRemove={(condition) =>
                        change(
                          (t) =>
                            t &&
                            setCombatantEffects(
                              t,
                              combatant.id,
                              effects.filter((e) => e.name !== condition),
                            ),
                        )
                      }
                    />
                  </span>
                  {current && <Badge className="hidden sm:inline-flex">Agora</Badge>}
                  {cards && <SpendCard one={combatant} tracker={tracker} cards={cards} />}
                  {kit && tracker.phase === 'combate' && (
                    <TurnPips
                      kit={kit}
                      name={combatant.name}
                      turn={turnOf(tracker, combatant)}
                      lost={kit.lost?.(effects.map((e) => e.name)) ?? 0}
                      active={current}
                      onChange={(update) => session.changeTurn(combatant.id, update)}
                    />
                  )}
                  {combatant.hp && (
                    <CombatantHp
                      name={combatant.name}
                      hp={combatant.hp}
                      onDamage={(amount) =>
                        change((t) => t && damageCombatant(t, combatant.id, amount))
                      }
                    />
                  )}
                  <span className="ml-auto flex shrink-0 items-center">
                    <CombatantConditions
                      name={combatant.name}
                      effects={effects}
                      suggestions={suggestions}
                      onChange={(effects) =>
                        change((t) => t && setCombatantEffects(t, combatant.id, effects))
                      }
                    />
                    {findCreature(combatant.creature) && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Ficha de ${combatant.name}`}
                        title="Ficha da criatura (ataques e habilidades)"
                        onClick={() => setSheetOf(combatant.id)}
                      >
                        <ScrollTextIcon />
                      </Button>
                    )}
                    {npcs.some((sheet) => sheet.id === combatant.npcSheetId) && (
                      <Button size="icon" variant="ghost" asChild>
                        <Link
                          href={`/fichas/${combatant.npcSheetId}`}
                          aria-label={`Ficha de ${combatant.name}`}
                          title="Ficha do NPC"
                        >
                          <ScrollTextIcon />
                        </Link>
                      </Button>
                    )}
                    {combatant.kind === 'npc' && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-pressed={combatant.hidden}
                        aria-label={`${combatant.hidden ? 'Mostrar' : 'Ocultar'} ${combatant.name} para os jogadores`}
                        title={
                          combatant.hidden
                            ? 'Oculto para os jogadores'
                            : 'Visível para os jogadores'
                        }
                        onClick={() =>
                          change(
                            (t) =>
                              t && updateCombatant(t, combatant.id, { hidden: !combatant.hidden }),
                          )
                        }
                      >
                        {combatant.hidden ? <EyeOffIcon /> : <EyeIcon />}
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Tirar ${combatant.name} do combate`}
                      onClick={() => change((t) => t && removeCombatant(t, combatant.id))}
                    >
                      <Trash2Icon />
                    </Button>
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        <form
          onSubmit={(event) => void add(event)}
          className="grid grid-cols-3 items-end gap-2 border-t pt-3 [&>*]:min-w-0"
        >
          {hasBestiary && (
            <div className="col-span-3 space-y-1">
              <Label htmlFor={`${base}-bestiario`} className="text-xs">
                {npcs.length > 0 ? 'Do bestiário ou de uma ficha' : 'Do bestiário'}
              </Label>
              <Select
                value={
                  pickedNpc
                    ? `npc:${pickedNpc}`
                    : picked
                      ? pickKey(picked.origin, picked.id)
                      : AVULSA
                }
                onValueChange={pick}
              >
                <SelectTrigger id={`${base}-bestiario`} size="sm" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AVULSA}>Criatura avulsa (digitar)</SelectItem>
                  {npcs.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Fichas e NPCs</SelectLabel>
                      {npcs.map((sheet) => (
                        <SelectItem key={sheet.id} value={`npc:${sheet.id}`}>
                          {sheet.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  {bestiary.campaign.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Da campanha</SelectLabel>
                      {bestiary.campaign.map((creature) => (
                        <SelectItem key={creature.id} value={pickKey('campanha', creature.id)}>
                          {creature.name} · {creature.hp} PV
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  {bestiary.system.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Do sistema</SelectLabel>
                      {bestiary.system.map((creature) => (
                        <SelectItem key={creature.id} value={pickKey('sistema', creature.id)}>
                          {creature.name} · {creature.hp} PV
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="col-span-3 space-y-1">
            <Label htmlFor={`${base}-nome`} className="text-xs">
              Criatura
            </Label>
            <Input
              ref={nameRef}
              id={`${base}-nome`}
              value={name}
              maxLength={60}
              placeholder="ex.: Goblin 1"
              className="h-8"
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          {!cards && (
            <div className="space-y-1">
              <Label htmlFor={`${base}-ini`} className="text-xs">
                Iniciativa
              </Label>
              <Input
                id={`${base}-ini`}
                value={initiative}
                placeholder="+2"
                title={`Um número (15), um modificador (+2 rola ${checkDice}+2) ou uma rolagem (2d6+1)`}
                aria-describedby={`${base}-ini-ajuda`}
                aria-invalid={initiative.trim() !== '' && !parsedInitiative}
                className="h-8 w-full text-center font-mono"
                onChange={(event) => setInitiative(event.target.value)}
              />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor={`${base}-pv`} className="text-xs">
              PV
            </Label>
            <Input
              id={`${base}-pv`}
              inputMode="numeric"
              value={hpText}
              placeholder="—"
              title="Pontos de vida (opcional): com eles, dano e cura pelo combate"
              aria-invalid={!validHp}
              className="h-8 w-full text-center tabular-nums"
              onChange={(event) => setHpText(event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${base}-qtd`} className="text-xs">
              Qtd.
            </Label>
            <Input
              id={`${base}-qtd`}
              inputMode="numeric"
              value={quantity}
              aria-invalid={!validCount}
              className="h-8 w-full text-center"
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
          <div className="col-span-2 flex h-8 items-center gap-1.5">
            <Checkbox
              id={`${base}-oculto`}
              checked={hidden}
              onCheckedChange={(value) => setHidden(value === true)}
            />
            <Label htmlFor={`${base}-oculto`} className="text-xs font-normal">
              Oculto
            </Label>
          </div>
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={!name.trim() || !parsedInitiative || !validCount || !validHp || adding}
          >
            <PlusIcon /> Adicionar
          </Button>
          <p id={`${base}-ini-ajuda`} className="text-muted-foreground col-span-3 text-xs">
            {cards ? (
              'Cada um que entra puxa uma carta. Toque na carta para trocar ou marcar a que saiu no baralho de verdade.'
            ) : (
              <>
                Iniciativa: um número (<span className="font-mono">15</span>), um modificador (
                <span className="font-mono">+2</span> rola{' '}
                <span className="font-mono">{checkDice}+2</span>) ou uma rolagem (
                <span className="font-mono">2d6+1</span>). Com quantidade, cada criatura rola a sua.
              </>
            )}{' '}
            Com PV, dá dano e cura pelo combate; os jogadores veem só se ela está ferida.
          </p>
        </form>
      </CardContent>
      {(() => {
        const combatant = tracker.combatants.find((c) => c.id === sheetOf);
        const creature = findCreature(combatant?.creature) ?? null;
        return (
          <CreatureSheetDialog
            campaignId={campaignId}
            combatant={combatant}
            creature={creature}
            {...(kit &&
              combatant &&
              tracker.phase === 'combate' && {
                turn: {
                  kit,
                  now: turnOf(tracker, combatant),
                  active: combatant.id === tracker.activeId,
                },
              })}
            onDamage={(amount) =>
              change((t) => (t && combatant ? damageCombatant(t, combatant.id, amount) : t))
            }
            onSpend={(...spent) =>
              change((t) => (t && combatant ? spendCombatant(t, combatant.id, ...spent) : t))
            }
            onEdit={
              combatant?.creature?.origin === 'campanha' ? () => setEditing(creature) : undefined
            }
            onClose={() => setSheetOf(null)}
          >
            <CampaignCreatureDialog
              campaignId={campaignId}
              creature={editing}
              title={`Editar ${editing?.name ?? ''}`}
              checkDice={checkDice}
              dice={dice}
              onClose={() => setEditing(null)}
            />
          </CreatureSheetDialog>
        );
      })()}
    </Card>
  );
}

/** Ordem de turno, do lado do jogador: só leitura, com aviso quando é a vez dele. */
export function PlayerInitiative({
  campaignId,
  initiativeRoll,
  codex = NO_PAGES,
  kit,
  values,
}: {
  campaignId: string;
  /** A ficha do jogador, para saber quantas cartas ele puxa. */
  values?: SheetValues | undefined;
  /** O que cabe num turno, nos sistemas que contam ações. */
  kit?: TurnKit | undefined;
  /** Páginas do códice que o jogador pode ler: as condições abrem a página delas. */
  codex?: readonly CodexPage[] | undefined;
  /** Rolagem de iniciativa da ficha do jogador (ex.: "1d20+2"), se o sistema define uma. */
  initiativeRoll?: string | null | undefined;
}) {
  const { session } = useServices();
  const rollInitiative = useInitiativeRoll();
  const live = useLiveSession();
  const tracker: PublicTracker | null =
    live.kind === 'jogador' && live.campaignId === campaignId ? live.initiative : null;
  const userId = live.kind === 'jogador' ? live.userId : null;
  const mine = tracker?.combatants.find((c) => c.id === tracker.activeId)?.userId === userId;
  const myTurn = tracker?.phase === 'combate' && mine;
  const me = tracker?.combatants.find((c) => c.userId === userId);
  // Rola na preparação, ou durante o combate quem entrou depois (ainda com iniciativa 0).
  const canRoll = me !== undefined && (tracker?.phase === 'preparando' || me.initiative === 0);
  // O aviso (e o som) de "é a sua vez" vale em qualquer tela: ver `SessionNotices`.

  if (!tracker) return null;
  const order = turnOrder(tracker.combatants);
  return (
    <Card>
      <CardHeader>
        <RoundTitle tracker={tracker} />
        <CardDescription role="status">
          {tracker.phase === 'preparando'
            ? 'O Mestre está definindo a ordem de turno.'
            : myTurn
              ? 'É a sua vez!'
              : tracker.activeId === null
                ? 'Vez do Mestre.'
                : `Vez de ${order.find((c) => c.id === tracker.activeId)?.name ?? '…'}.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {kit?.cards && me && (
          <PlayerCards tracker={tracker} id={me.id} cards={kit.cards} values={values} />
        )}
        {canRoll && initiativeRoll && !kit?.cards && (
          <Button onClick={() => void rollInitiative(initiativeRoll)}>
            <DicesIcon /> Rolar iniciativa ({initiativeRoll})
          </Button>
        )}
        {myTurn && me && (
          <Button onClick={() => session.passTurn(me.id)}>
            Terminar a minha vez <ChevronRightIcon />
          </Button>
        )}
        <ol aria-label="Ordem de turno" className="space-y-1">
          {order.map((combatant) => {
            const current = combatant.id === tracker.activeId;
            return (
              <li
                key={combatant.id}
                aria-current={current ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-md border px-2 py-1 text-sm',
                  current && 'border-primary bg-primary/10 font-semibold',
                )}
              >
                {kit?.cards ? (
                  <CardTag one={combatant} />
                ) : (
                  <span className="text-muted-foreground w-8 text-right tabular-nums">
                    {combatant.initiative}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      'block truncate',
                      combatant.condition === 'caida' && 'text-muted-foreground line-through',
                    )}
                  >
                    {combatant.name}
                  </span>
                  <ConditionTags
                    conditions={combatant.effects ?? []}
                    rounds={combatant.effectRounds}
                    pages={codex}
                    className="pb-0.5 font-normal"
                  />
                </span>
                {kit && tracker.phase === 'combate' && combatant.kind === 'jogador' && (
                  <TurnPips
                    kit={kit}
                    name={combatant.name}
                    turn={combatant.turn}
                    active={current}
                    onChange={
                      combatant.userId === userId
                        ? (update) => session.changeTurn(combatant.id, update)
                        : undefined
                    }
                  />
                )}
                {combatant.condition && <ConditionBadge condition={combatant.condition} />}
                {combatant.userId === userId && <Badge variant="outline">Você</Badge>}
                {current && <Badge>Agora</Badge>}
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
