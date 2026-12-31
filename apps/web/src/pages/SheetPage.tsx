import type {
  Campaign,
  CharacterSheet,
  CompiledTemplate,
  DerivedValues,
  FieldValue,
  SheetValues,
} from '@tabula/domain';
import { applyCharacter } from '@/oneshot/apply-character';
import { OneShotPage } from '@/oneshot/OneShotPage';
import { oneShotPack } from '@/oneshot/pacote';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeftIcon,
  CopyIcon,
  DownloadIcon,
  EllipsisVerticalIcon,
  PrinterIcon,
  SendIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import { Link, useLocation } from 'wouter';
import type { OpenedSheet } from '@/app/sheets';
import { useServices } from '@/app/services-context';
import { SendSheetDialog } from '@/components/friends/SendSheetDialog';
import { DeleteSheetButton, DeleteSheetDialog } from '@/components/sheet/DeleteSheet';
import { RestButton } from '@/components/sheet/RestButton';
import { replacedByNotes } from '@/components/sheet/hidden-fields';
import { SheetLayout } from '@/components/sheet/SheetLayout';
import { SheetNotes } from '@/components/sheet/SheetNotes';
import { pinnedFieldIds, SheetVitals } from '@/components/sheet/SheetVitals';
import { useDraft } from '@/components/sheet/use-draft';
import { useSheetEditing } from '@/components/sheet/use-sheet-editing';
import {
  BonusContext,
  BonusEditorContext,
  BonusesButton,
  useBonusEffects,
  type BonusEditor,
} from '@/components/sheet/Bonuses';
import { RollContext } from '@/components/sheet/roll-context';
import { DiceButton } from '@/components/live/DiceWindow';
import { useRoller } from '@/components/live/use-roller';
import { useMediaQuery } from '@/components/use-media-query';
import { systemTheme } from '@/components/use-system-accent';
import { useDeviceId } from '@/components/use-device';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { campaignPath } from '@/lib/campaign-path';
import { downloadFile } from '@/lib/browser-files';
import { isPhoneApp } from '@/lib/open-external';
import { PortraitPicker } from '@/components/sheet/Portrait';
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

/** O que a ficha entrega a quem desenha o cabeçalho e o menu dela de outro jeito. */
export interface SheetFrameProps {
  sheet: CharacterSheet;
  compiled: CompiledTemplate;
  values: SheetValues;
  derived: DerivedValues;
  onChange: (fieldId: string, value: FieldValue) => void;
  /** A campanha em que a ficha joga (`null`: nenhuma; `undefined`: carregando). */
  campaign: Campaign | null | undefined;
  bonusEditor: BonusEditor;
  /** `simples`: a do sistema; `propria`: folha desenhada; `imagem`: personagem de one-shot. */
  look: 'simples' | 'propria' | 'imagem';
  children: ReactNode;
}

/**
 * A ficha. `frame` troca o cabeçalho e o menu dela pelos de quem a abre: no app do celular, o
 * cabeçalho também leva à mesa (`phone/PhoneSheet`).
 */
export function SheetPage({
  id,
  frame,
}: {
  id: string;
  frame?: ComponentType<SheetFrameProps> | undefined;
}) {
  const services = useServices();
  const [opened, setOpened] = useState<OpenedSheet | null>(null);

  // Abrir reconcilia a ficha com o template (pode migrar e gravar), por isso fica fora da
  // consulta reativa, que precisa ser somente leitura.
  const reopen = useCallback(() => {
    services.sheets.open(id).then(setOpened, (error: unknown) => {
      toast.error('Erro ao abrir a ficha', { description: String(error) });
    });
  }, [services, id]);
  useEffect(reopen, [reopen]);

  if (!opened) return null;
  switch (opened.status) {
    case 'nao-encontrada':
      return <Message title="Ficha não encontrada" text="Ela pode ter sido excluída." />;
    case 'template-ausente':
      return (
        <Message
          title="Sistema não instalado"
          text={`Esta ficha usa o sistema "${opened.sheet.templateRef.id}", que não está instalado. ${
            isPhoneApp()
              ? 'Ele chega ao entrar na mesa do Mestre, ou por uma ficha nova do mesmo sistema.'
              : 'Importe o sistema para abri-la.'
          }`}
        >
          <DeleteSheetButton sheet={opened.sheet} />
        </Message>
      );
    case 'atualizacao-pendente':
      return (
        <Message
          title="Atualização do sistema"
          text={`O sistema "${opened.compiled.template.name}" mudou para a versão ${opened.compiled.template.version}, com mudanças grandes. Campos removidos ficam guardados na ficha e voltam se o campo voltar a existir.`}
        >
          <DeleteSheetButton sheet={opened.sheet} />
          <Button
            onClick={async () => {
              await services.sheets.migrate(opened.sheet, opened.compiled);
              reopen();
            }}
          >
            Atualizar ficha
          </Button>
        </Message>
      );
    case 'pronta':
      return <SheetEditor id={id} compiled={opened.compiled} frame={frame} />;
  }
}

function Message({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="celular:px-4 mx-auto max-w-lg space-y-4 py-16 text-center">
      <TriangleAlertIcon className="text-muted-foreground mx-auto size-10" />
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">{text}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" asChild>
          <Link href="/fichas">Voltar às fichas</Link>
        </Button>
        {children}
      </div>
    </div>
  );
}

function SheetEditor({
  id,
  compiled,
  frame: Frame,
}: {
  id: string;
  compiled: OpenedReady['compiled'];
  frame: ComponentType<SheetFrameProps> | undefined;
}) {
  const services = useServices();
  const [, navigate] = useLocation();
  const sheet = useLiveQuery(() => services.sheetRepository.get(id), [services, id]);

  const persist = useCallback(
    (fieldId: string, value: FieldValue) => services.sheets.setValue(id, fieldId, value),
    [services, id],
  );
  const { values, derived, onChange } = useSheetEditing(
    compiled,
    sheet?.values,
    persist,
    sheet?.bonuses,
  );
  const bonusEffects = useBonusEffects(sheet?.bonuses);
  const roller = useRoller(compiled, { values, derived });
  // Telas largas: coluna fixa à esquerda com o painel e as seções sempre à vista.
  const wide = useMediaQuery('(min-width: 80rem)');
  // Ficha de jogador numa campanha: os campos secretos são do Mestre. Escondidos também
  // enquanto a consulta carrega, para não piscarem na tela.
  const deviceId = useDeviceId();
  // `null`: não é ficha de jogador; `undefined`: ainda carregando.
  const playerCampaign = useLiveQuery(
    async () =>
      deviceId ? ((await services.campaigns.playerCampaignOf(id, deviceId)) ?? null) : undefined,
    [services, id, deviceId],
  );
  // Ficha do Mestre guardada numa campanha dele (NPC ou personagem da mesa).
  const gmPlace = useLiveQuery(
    async () => (deviceId ? services.campaigns.gmPlaceOf(id, deviceId) : undefined),
    [services, id, deviceId],
  );
  const home = playerCampaign
    ? `/campanhas/${playerCampaign.id}`
    : gmPlace
      ? gmPlace.npc
        ? campaignPath(gmPlace.campaignId, 'consulta', 'npcs')
        : campaignPath(gmPlace.campaignId)
      : undefined;
  const isPlayerSheet = playerCampaign === undefined ? undefined : playerCampaign !== null;
  const hidden = useMemo(
    () =>
      new Set([
        ...(isPlayerSheet !== false
          ? compiled.template.fields.filter((f) => f.visibility === 'gm').map((f) => f.id)
          : []),
        ...replacedByNotes(compiled, values),
      ]),
    [isPlayerSheet, compiled, values],
  );
  const codex = useMemo(
    () => (compiled.template.codex ?? []).filter((page) => !page.gmOnly),
    [compiled],
  );

  /** Um nome em branco não troca o de antes. */
  const rename = (next: string) => {
    if (next.trim()) void services.sheets.rename(id, next);
  };
  const name = useDraft(sheet?.name ?? '', rename, 400);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sending, setSending] = useState(false);

  if (!sheet) return null;
  const bonusEditor: BonusEditor = {
    compiled,
    bonuses: sheet.bonuses ?? [],
    onChange: (bonuses) => void services.sheets.setBonuses(id, bonuses),
    newId: () => crypto.randomUUID(),
  };
  const framed = (look: SheetFrameProps['look'], content: ReactNode) =>
    Frame ? (
      <Frame
        sheet={sheet}
        compiled={compiled}
        values={values}
        derived={derived}
        onChange={onChange}
        campaign={playerCampaign}
        bonusEditor={bonusEditor}
        look={look}
      >
        {content}
      </Frame>
    ) : (
      content
    );
  // One-shot com personagens prontos: a ficha é a imagem do personagem.
  const pack = oneShotPack(compiled.template.id, services.oneShots);
  if (pack) {
    return framed(
      'imagem',
      <OneShotPage
        pack={pack}
        values={values}
        onChange={onChange}
        {...(!Frame && {
          back: home ?? '/fichas',
          backLabel: home ? 'Voltar à campanha' : 'Voltar às fichas',
          actions: <DeleteSheetButton sheet={sheet} iconOnly />,
        })}
        onPick={async (character) => {
          await services.sheets.rename(id, character.nome);
          await applyCharacter(services.sheets, id, character);
        }}
      />,
    );
  }
  const { template } = compiled;
  const isMysterium = template.id === 'ordem-paranormal-2-mysterium';
  const isOnePiece = template.id === ONE_PIECE_TEMPLATE_ID;
  // Fichas próprias: o nome e o retrato ficam na folha.
  const isVacuo = template.id === VACUO_TEMPLATE_ID;
  const isPathfinder = template.id === PATHFINDER_TEMPLATE_ID;
  const isDnd = template.id === DND_TEMPLATE_ID;
  const isSacramento = template.id === SACRAMENTO_TEMPLATE_ID;
  const isSegundaOrdem = template.id === SEGUNDA_ORDEM_TEMPLATE_ID;
  const isCthulhu = template.id === CTHULHU_TEMPLATE_ID;
  const isDeltaVerde = template.id === DELTA_VERDE_TEMPLATE_ID;
  const ownSheet =
    isMysterium ||
    isOnePiece ||
    isVacuo ||
    isPathfinder ||
    isDnd ||
    isSacramento ||
    isSegundaOrdem ||
    isCthulhu ||
    isDeltaVerde;

  // Com outra moldura, voltar, descansar e o menu ficam nela.
  const back = Frame ? null : (
    <Button variant="ghost" size="icon" asChild>
      {/* Ficha de uma campanha: volta a ela, de onde se costuma vir. */}
      <Link href={home ?? '/fichas'} aria-label={home ? 'Voltar à campanha' : 'Voltar às fichas'}>
        <ArrowLeftIcon />
      </Link>
    </Button>
  );
  const rest = Frame ? null : (
    <RestButton compiled={compiled} values={values} derived={derived} onChange={onChange} />
  );
  const tools = (
    <>
      <DiceButton className="max-md:hidden" />
      {/* Sem aba própria no sistema, os bônus ficam neste botão. As de D&D e de Sacramento têm os ajustes delas. */}
      {!template.bonusTab &&
        !Frame &&
        !isDnd &&
        !isSacramento &&
        !isSegundaOrdem &&
        !isCthulhu &&
        !isDeltaVerde && <BonusesButton editor={bonusEditor} />}
    </>
  );
  const menu = Frame ? null : (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Ações da ficha">
          <EllipsisVerticalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onSelect={() =>
            void downloadFile(services.files.exportSheet({ ...sheet, values }, template))
          }
        >
          <DownloadIcon /> Exportar
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setSending(true)}>
          <SendIcon /> Enviar a um amigo
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={async () => {
            const copy = await services.sheets.duplicate(id);
            if (copy) navigate(`/fichas/${copy.id}`);
          }}
        >
          <CopyIcon /> Duplicar
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(`/fichas/${id}/imprimir`)}>
          <PrinterIcon /> Imprimir ou PDF
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
          <Trash2Icon /> Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return framed(
    ownSheet ? 'propria' : 'simples',
    <div
      className={ownSheet ? 'folha-cheia' : 'space-y-4'}
      data-entrada={isOnePiece ? 'mare' : ownSheet ? 'corte' : undefined}
      {...systemTheme(compiled.template)}
    >
      {!ownSheet && !Frame && (
        <div className="flex flex-wrap items-center gap-2">
          {back}
          <PortraitPicker sheetId={id} name={sheet.name} portrait={sheet.portrait} />
          <Input
            aria-label="Nome da ficha"
            value={name.draft}
            maxLength={100}
            onChange={(event) => name.change(event.target.value)}
            onBlur={() => {
              name.blur();
              if (!name.draft.trim()) name.setDraft(sheet.name);
            }}
            className="h-10 max-w-md min-w-40 flex-1 border-transparent text-xl font-bold shadow-none hover:border-input"
          />
          <Badge variant="secondary">{template.name}</Badge>
          <div className="ml-auto flex items-center gap-1">
            {tools}
            {rest}
            {menu}
          </div>
        </div>
      )}

      <RollContext value={roller}>
        <BonusContext value={bonusEffects}>
          <BonusEditorContext value={bonusEditor}>
            {isMysterium ? (
              <MysteriumSheet
                back={back}
                tools={tools}
                menu={menu}
                rest={rest}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : isOnePiece ? (
              <OnePieceSheet
                back={back}
                tools={tools}
                menu={menu}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                bonusEditor={bonusEditor}
                table={
                  playerCampaign && deviceId
                    ? {
                        campaignId: playerCampaign.id,
                        gmId: playerCampaign.gmId,
                        userId: deviceId,
                      }
                    : undefined
                }
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : isVacuo ? (
              <VacuoSheet
                back={back}
                tools={tools}
                menu={menu}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                campaignId={playerCampaign?.id}
                newItemId={() => crypto.randomUUID()}
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : isPathfinder ? (
              <PathfinderSheet
                back={back}
                tools={tools}
                menu={menu}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : isDnd ? (
              <DndSheet
                back={back}
                tools={tools}
                menu={menu}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : isSegundaOrdem ? (
              <SegundaOrdemSheet
                campaignId={playerCampaign?.id}
                back={back}
                tools={tools}
                menu={menu}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : isCthulhu ? (
              <ChamadoDeCthulhuSheet
                campaignId={playerCampaign?.id}
                back={back}
                tools={tools}
                menu={menu}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : isDeltaVerde ? (
              <DeltaVerdeSheet
                campaignId={playerCampaign?.id}
                back={back}
                tools={tools}
                menu={menu}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : isSacramento ? (
              <SacramentoSheet
                campaignId={playerCampaign?.id}
                back={back}
                tools={tools}
                menu={menu}
                sheetId={id}
                sheetName={sheet.name}
                onRename={rename}
                portrait={sheet.portrait}
                compiled={compiled}
                values={values}
                derived={derived}
                onChange={onChange}
                newItemId={() => crypto.randomUUID()}
                notes={
                  <SheetNotes
                    sheetId={id}
                    notes={sheet.notes ?? []}
                    codex={codex}
                    campaignId={playerCampaign?.id}
                  />
                }
              />
            ) : (
              /* Em telas largas, o painel vira uma coluna fixa à esquerda da ficha. */
              <div className="space-y-4 xl:grid xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start xl:gap-6 xl:space-y-0 xl:has-[>:first-child:empty]:grid-cols-1">
                {/* Em telas largas, a coluna da esquerda é fixa: PV, defesa e as seções sempre à vista. */}
                <div className="space-y-4 empty:hidden max-xl:contents celular:xl:top-[calc(var(--topo-ficha,0px)+1.5rem)] celular:xl:max-h-[calc(100dvh-var(--topo-ficha,0px)-3rem)] xl:sticky xl:top-6 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto">
                  <SheetVitals
                    compiled={compiled}
                    values={values}
                    derived={derived}
                    onChange={onChange}
                    hiddenFieldIds={hidden}
                  />
                  {wide && (
                    <SheetLayout
                      part="lateral"
                      compiled={compiled}
                      values={values}
                      derived={derived}
                      onChange={onChange}
                      newItemId={() => crypto.randomUUID()}
                      hiddenFieldIds={hidden}
                      pinnedFieldIds={pinnedFieldIds(compiled, hidden)}
                    />
                  )}
                </div>
                <SheetLayout
                  part={wide ? 'principal' : undefined}
                  notes={
                    <SheetNotes
                      sheetId={id}
                      notes={sheet.notes ?? []}
                      codex={codex}
                      campaignId={playerCampaign?.id}
                    />
                  }
                  compiled={compiled}
                  values={values}
                  derived={derived}
                  onChange={onChange}
                  newItemId={() => crypto.randomUUID()}
                  hiddenFieldIds={hidden}
                  pinnedFieldIds={pinnedFieldIds(compiled, hidden)}
                />
              </div>
            )}
          </BonusEditorContext>
        </BonusContext>
      </RollContext>

      <SendSheetDialog sheet={{ ...sheet, values }} open={sending} onOpenChange={setSending} />
      <DeleteSheetDialog sheet={sheet} open={confirmDelete} onOpenChange={setConfirmDelete} />
    </div>,
  );
}

type OpenedReady = Extract<OpenedSheet, { status: 'pronta' }>;
