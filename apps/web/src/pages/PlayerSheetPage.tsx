import {
  defaultValue,
  type CompiledTemplate,
  type FieldValue,
  type RollResult,
} from '@tabula/domain';
import { OneShotPage } from '@/oneshot/OneShotPage';
import { oneShotPack } from '@/oneshot/pacote';
import type { HostPlayer } from '@tabula/sync';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeftIcon, EyeOffIcon } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { Link } from 'wouter';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { CharacterPortrait } from '@/components/sheet/Portrait';
import { replacedByNotes } from '@/components/sheet/hidden-fields';
import { SheetLayout } from '@/components/sheet/SheetLayout';
import { SharedSheetNotes } from '@/components/sheet/SheetNotes';
import { MysteriumSheet } from '@/components/sheet/mysterium/MysteriumSheet';
import { OnePieceSheet } from '@/components/sheet/one-piece/OnePieceSheet';
import { ONE_PIECE_TEMPLATE_ID } from '@/components/sheet/one-piece/rules';
import { DndSheet } from '@/components/sheet/dnd/lazy';
import { DND_TEMPLATE_ID } from '@/components/sheet/dnd/template-id';
import { PathfinderSheet } from '@/components/sheet/pathfinder/lazy';
import { PATHFINDER_TEMPLATE_ID } from '@/components/sheet/pathfinder/rules';
import { ChamadoDeCthulhuSheet } from '@/components/sheet/chamado-de-cthulhu/lazy';
import { CTHULHU_TEMPLATE_ID } from '@/components/sheet/chamado-de-cthulhu/template-id';
import { DeltaVerdeSheet } from '@/components/sheet/delta-verde/lazy';
import { DELTA_VERDE_TEMPLATE_ID } from '@/components/sheet/delta-verde/template-id';
import { SacramentoSheet } from '@/components/sheet/sacramento/lazy';
import { SACRAMENTO_TEMPLATE_ID } from '@/components/sheet/sacramento/template-id';
import { SegundaOrdemSheet } from '@/components/sheet/segunda-ordem/lazy';
import { SEGUNDA_ORDEM_TEMPLATE_ID } from '@/components/sheet/segunda-ordem/template-id';
import { VACUO_TEMPLATE_ID } from '@/components/sheet/vacuo/rules';
import { VacuoSheet } from '@/components/sheet/vacuo/VacuoSheet';
import {
  BonusContext,
  BonusEditorContext,
  BonusesButton,
  useBonusEffects,
  type BonusEditor,
} from '@/components/sheet/Bonuses';
import { pinnedFieldIds, SheetVitals } from '@/components/sheet/SheetVitals';
import { useSheetEditing } from '@/components/sheet/use-sheet-editing';
import { RestButton } from '@/components/sheet/RestButton';
import { RollContext, type GroupRoll } from '@/components/sheet/roll-context';
import { DiceButton } from '@/components/live/DiceWindow';
import { useRoller } from '@/components/live/use-roller';
import { useMediaQuery } from '@/components/use-media-query';
import { systemTheme } from '@/components/use-system-accent';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

/** Sistema com ficha própria (a mesma folha da página da ficha do jogador). */
const MYSTERIUM_TEMPLATE_ID = 'ordem-paranormal-2-mysterium';
/**
 * O Mestre vê e altera a ficha de um jogador durante a sessão. Campos comuns seguem para
 * o jogador; campos secretos ficam só neste aparelho.
 */
export function PlayerSheetPage({ campaignId, sheetId }: { campaignId: string; sheetId: string }) {
  const { campaignRepository, catalog } = useServices();
  const live = useLiveSession();
  const campaign = useLiveQuery(
    () => campaignRepository.get(campaignId),
    [campaignRepository, campaignId],
  );
  const template = useLiveQuery(
    async () => (campaign ? catalog.get(campaign.templateRef.id) : undefined),
    [catalog, campaign],
  );
  const compiled = useMemo(
    () => (template ? catalog.compile(template) : undefined),
    [catalog, template],
  );

  const active = live.kind === 'mestre' && live.campaignId === campaignId;
  const player = active ? live.players.find((p) => p.sheetId === sheetId) : undefined;
  const back = `/campanhas/${campaignId}`;

  if (!campaign || !compiled) return null;
  if (!player?.sheet) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <p className="text-muted-foreground">
          {active
            ? 'A ficha deste jogador ainda não chegou nesta sessão.'
            : 'Abra a sessão da campanha para ver e alterar as fichas dos jogadores.'}
        </p>
        <Button variant="outline" asChild>
          <Link href={back}>Voltar à campanha</Link>
        </Button>
      </div>
    );
  }

  return (
    <PlayerSheet
      campaignId={campaignId}
      player={player as HostPlayer & { sheet: NonNullable<HostPlayer['sheet']> }}
      compiled={compiled}
      back={back}
    />
  );
}

function PlayerSheet({
  campaignId,
  player,
  compiled,
  back,
}: {
  campaignId: string;
  player: HostPlayer & { sheet: NonNullable<HostPlayer['sheet']> };
  compiled: CompiledTemplate;
  back: string;
}) {
  const { session, oneShots } = useServices();
  const { sheetId } = player;
  const secrets = useLiveQuery(
    () => session.secretValues(campaignId, sheetId),
    [session, campaignId, sheetId],
  );

  const secretIds = useMemo(
    () => new Set(compiled.template.fields.filter((f) => f.visibility === 'gm').map((f) => f.id)),
    [compiled],
  );
  // Ficha como o Mestre a vê: o que veio do jogador + os segredos guardados aqui.
  const stored = useMemo(() => {
    const values: Record<string, FieldValue> = { ...player.sheet.values, ...secrets };
    for (const field of compiled.template.fields) {
      if (values[field.id] !== undefined) continue;
      const initial = defaultValue(field);
      if (initial !== undefined) values[field.id] = initial;
    }
    return values;
  }, [player.sheet.values, secrets, compiled]);

  const persist = useCallback(
    async (fieldId: string, value: FieldValue) => {
      const result = await session.setPlayerValue(campaignId, sheetId, fieldId, value);
      if (!result.ok) throw new Error(result.error.message);
    },
    [session, campaignId, sheetId],
  );
  const { values, derived, onChange } = useSheetEditing(
    compiled,
    stored,
    persist,
    player.sheet.bonuses,
  );
  const hidden = useMemo(() => new Set(replacedByNotes(compiled, values)), [compiled, values]);
  const bonusEffects = useBonusEffects(player.sheet.bonuses);
  // O Mestre muda os bônus do jogador pela sessão (ex.: aplica uma maldição).
  const bonusEditor: BonusEditor = {
    compiled,
    bonuses: player.sheet.bonuses,
    onChange: (bonuses) => {
      void session.setPlayerBonuses(campaignId, sheetId, bonuses).then((result) => {
        if (!result.ok) {
          toast.error('Não foi possível alterar os bônus', { description: result.error.message });
        }
      });
    },
    newId: () => crypto.randomUUID(),
  };
  const roller = useRoller(compiled, { values, derived });
  // Telas largas: coluna fixa à esquerda com o painel e as seções sempre à vista.
  const wide = useMediaQuery('(min-width: 80rem)');
  // O Mestre rolando pela ficha do jogador: o registro mostra de quem é o teste.
  const playerRoller = useMemo(
    () => ({
      ...roller,
      roll: (label: string, expression: string, onResult?: (result: RollResult) => void) =>
        roller.roll(`${player.sheet.name}: ${label}`, expression, onResult),
      rollAll: (title: string, rolls: readonly GroupRoll[]) =>
        roller.rollAll(`${player.sheet.name}: ${title}`, rolls),
    }),
    [roller, player.sheet.name],
  );

  // One-shot: o Mestre vê a mesma ficha em imagem do jogador (e pode mexer no PV e no PD).
  const pack = oneShotPack(compiled.template.id, oneShots);
  if (pack) {
    return (
      <OneShotPage
        pack={pack}
        values={values}
        onChange={onChange}
        back={back}
        backLabel="Voltar à campanha"
        subtitle={player.displayName}
      />
    );
  }

  const status = (
    <p className="text-muted-foreground text-sm" role="status">
      {player.online
        ? 'Suas alterações aparecem para o jogador na hora.'
        : 'O jogador está offline: suas alterações chegam quando ele voltar à sessão.'}
      {secretIds.size > 0 && (
        <>
          {' '}
          Campos marcados com <EyeOffIcon className="inline size-3.5" /> ficam só neste aparelho.
        </>
      )}
    </p>
  );

  // Fichas próprias (Mysterium, One Piece, Vácuo, Pathfinder, D&D): o Mestre vê a mesma folha do jogador. O nome e o
  // retrato são do jogador e ficam só para ver; o resto chega a ele pela sessão.
  const isMysterium = compiled.template.id === MYSTERIUM_TEMPLATE_ID;
  const isOnePiece = compiled.template.id === ONE_PIECE_TEMPLATE_ID;
  const isVacuo = compiled.template.id === VACUO_TEMPLATE_ID;
  const isPathfinder = compiled.template.id === PATHFINDER_TEMPLATE_ID;
  const isDnd = compiled.template.id === DND_TEMPLATE_ID;
  const isSacramento = compiled.template.id === SACRAMENTO_TEMPLATE_ID;
  const isSegundaOrdem = compiled.template.id === SEGUNDA_ORDEM_TEMPLATE_ID;
  const isCthulhu = compiled.template.id === CTHULHU_TEMPLATE_ID;
  const isDeltaVerde = compiled.template.id === DELTA_VERDE_TEMPLATE_ID;
  if (
    isMysterium ||
    isOnePiece ||
    isVacuo ||
    isPathfinder ||
    isDnd ||
    isSacramento ||
    isSegundaOrdem ||
    isCthulhu ||
    isDeltaVerde
  ) {
    const backLink = (
      <Button variant="ghost" size="icon" asChild>
        <Link href={back} aria-label="Voltar à campanha">
          <ArrowLeftIcon />
        </Link>
      </Button>
    );
    const tools = (
      <>
        <DiceButton className="max-md:hidden" />
        {!compiled.template.bonusTab &&
          !isDnd &&
          !isSacramento &&
          !isSegundaOrdem &&
          !isCthulhu &&
          !isDeltaVerde && <BonusesButton editor={bonusEditor} />}
      </>
    );
    const rest = (
      <RestButton compiled={compiled} values={values} derived={derived} onChange={onChange} />
    );
    const notes =
      player.sheet.notes.length > 0 ? <SharedSheetNotes notes={player.sheet.notes} /> : undefined;
    const common = {
      back: backLink,
      tools,
      menu: null,
      sheetId,
      sheetName: player.sheet.name,
      portrait: player.sheet.portrait,
      compiled,
      values,
      derived,
      onChange,
      newItemId: () => crypto.randomUUID(),
    };
    return (
      <div
        className="folha-cheia"
        data-entrada={isOnePiece ? 'mare' : 'corte'}
        {...systemTheme(compiled.template)}
      >
        {/* Fora do esticamento da folha (`.folha-cheia > *`): quem joga e o aviso da sessão. */}
        <div className="flex flex-wrap items-center gap-2 px-4 pt-3 pb-1" style={{ flex: 'none' }}>
          <Badge variant="secondary">{player.displayName}</Badge>
          <Badge variant={player.online ? 'default' : 'outline'}>
            {player.online ? 'Online' : 'Offline'}
          </Badge>
          {status}
        </div>
        <RollContext value={playerRoller}>
          <BonusContext value={bonusEffects}>
            <BonusEditorContext value={bonusEditor}>
              {isMysterium ? (
                <MysteriumSheet {...common} rest={rest} notes={notes} />
              ) : isPathfinder ? (
                <PathfinderSheet {...common} notes={notes} />
              ) : isDnd ? (
                <DndSheet {...common} notes={notes} />
              ) : isSegundaOrdem ? (
                <SegundaOrdemSheet {...common} campaignId={campaignId} notes={notes} />
              ) : isCthulhu ? (
                <ChamadoDeCthulhuSheet {...common} campaignId={campaignId} notes={notes} />
              ) : isDeltaVerde ? (
                <DeltaVerdeSheet {...common} campaignId={campaignId} notes={notes} />
              ) : isSacramento ? (
                <SacramentoSheet {...common} campaignId={campaignId} notes={notes} />
              ) : isVacuo ? (
                <VacuoSheet {...common} campaignId={campaignId} notes={notes} />
              ) : (
                <OnePieceSheet {...common} bonusEditor={bonusEditor} notes={notes} />
              )}
            </BonusEditorContext>
          </BonusContext>
        </RollContext>
      </div>
    );
  }

  return (
    <div className="space-y-4" {...systemTheme(compiled.template)}>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href={back} aria-label="Voltar à campanha">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <CharacterPortrait
          portrait={player.sheet.portrait}
          name={player.sheet.name}
          className="size-12"
        />
        <h1 className="min-w-0 truncate text-xl font-bold">{player.sheet.name}</h1>
        <Badge variant="secondary">{player.displayName}</Badge>
        <Badge variant={player.online ? 'default' : 'outline'}>
          {player.online ? 'Online' : 'Offline'}
        </Badge>
        <div className="ml-auto flex items-center gap-1">
          <DiceButton className="max-md:hidden" />
          <RestButton compiled={compiled} values={values} derived={derived} onChange={onChange} />
          {!compiled.template.bonusTab && <BonusesButton editor={bonusEditor} />}
        </div>
      </div>
      {status}
      <RollContext value={playerRoller}>
        <BonusContext value={bonusEffects}>
          <BonusEditorContext value={bonusEditor}>
            {/* Em telas largas, o painel vira uma coluna fixa à esquerda da ficha. */}
            <div className="space-y-4 xl:grid xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start xl:gap-6 xl:space-y-0 xl:has-[>:first-child:empty]:grid-cols-1">
              {/* Em telas largas, a coluna da esquerda é fixa: PV, defesa e as seções sempre à vista. */}
              <div className="space-y-4 empty:hidden max-xl:contents xl:sticky xl:top-6 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto">
                <SheetVitals
                  compiled={compiled}
                  values={values}
                  derived={derived}
                  onChange={onChange}
                />
                {wide && (
                  <SheetLayout
                    part="lateral"
                    compiled={compiled}
                    values={values}
                    derived={derived}
                    onChange={onChange}
                    newItemId={() => crypto.randomUUID()}
                    secretFieldIds={secretIds}
                    hiddenFieldIds={hidden}
                    pinnedFieldIds={pinnedFieldIds(compiled, undefined, secretIds)}
                  />
                )}
              </div>
              <SheetLayout
                part={wide ? 'principal' : undefined}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                secretFieldIds={secretIds}
                hiddenFieldIds={hidden}
                notes={
                  player.sheet.notes.length > 0 && <SharedSheetNotes notes={player.sheet.notes} />
                }
                pinnedFieldIds={pinnedFieldIds(compiled, undefined, secretIds)}
              />
            </div>
          </BonusEditorContext>
        </BonusContext>
      </RollContext>
    </div>
  );
}
