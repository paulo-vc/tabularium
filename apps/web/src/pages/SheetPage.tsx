import type { FieldValue } from '@tabula/domain';
import { OneShotPage } from '@/oneshot/OneShotPage';
import { oneShotPack } from '@/oneshot/pacote';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeftIcon,
  CopyIcon,
  DownloadIcon,
  EllipsisVerticalIcon,
  PrinterIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Link, useLocation } from 'wouter';
import type { OpenedSheet } from '@/app/sheets';
import { useServices } from '@/app/services-context';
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
import { downloadFile } from '@/lib/browser-files';
import { PortraitPicker } from '@/components/sheet/Portrait';
import { MysteriumSheet } from '@/components/sheet/mysterium/MysteriumSheet';
import { OnePieceSheet } from '@/components/sheet/one-piece/OnePieceSheet';
import { ONE_PIECE_TEMPLATE_ID } from '@/components/sheet/one-piece/rules';

export function SheetPage({ id }: { id: string }) {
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
          text={`Esta ficha usa o sistema "${opened.sheet.templateRef.id}", que não está instalado. Importe o sistema para abri-la.`}
        />
      );
    case 'atualizacao-pendente':
      return (
        <Message
          title="Atualização do sistema"
          text={`O sistema "${opened.compiled.template.name}" mudou para a versão ${opened.compiled.template.version}, com mudanças grandes. Campos removidos ficam guardados na ficha e voltam se o campo voltar a existir.`}
        >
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
      return <SheetEditor id={id} compiled={opened.compiled} />;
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
    <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
      <TriangleAlertIcon className="text-muted-foreground mx-auto size-10" />
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">{text}</p>
      <div className="flex justify-center gap-2">
        <Button variant="outline" asChild>
          <Link href="/fichas">Voltar às fichas</Link>
        </Button>
        {children}
      </div>
    </div>
  );
}

function SheetEditor({ id, compiled }: { id: string; compiled: OpenedReady['compiled'] }) {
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

  const name = useDraft(
    sheet?.name ?? '',
    (next: string) => {
      if (next.trim()) void services.sheets.rename(id, next);
    },
    400,
  );

  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!sheet) return null;
  // One-shot com personagens prontos: a ficha é a imagem do personagem.
  const pack = oneShotPack(compiled.template.id, services.oneShots);
  if (pack) {
    return (
      <OneShotPage
        pack={pack}
        values={values}
        onChange={onChange}
        back={playerCampaign ? `/campanhas/${playerCampaign.id}` : '/'}
        backLabel={playerCampaign ? 'Voltar à campanha' : 'Voltar às fichas'}
        onPick={async (character) => {
          // Em sequência: cada gravação lê a ficha inteira, e em paralelo uma apagaria a outra.
          await services.sheets.rename(id, character.nome);
          await services.sheets.setValue(id, 'personagem', character.id);
          await services.sheets.setValue(id, 'pv', { current: character.pv, max: character.pv });
          await services.sheets.setValue(id, 'pd', { current: character.pd, max: character.pd });
        }}
      />
    );
  }
  const { template } = compiled;
  const isMysterium = template.id === 'ordem-paranormal-2-mysterium';
  const isOnePiece = template.id === ONE_PIECE_TEMPLATE_ID;
  // Fichas próprias: o nome e o retrato ficam na folha.
  const ownSheet = isMysterium || isOnePiece;
  const bonusEditor: BonusEditor = {
    compiled,
    bonuses: sheet.bonuses ?? [],
    onChange: (bonuses) => void services.sheets.setBonuses(id, bonuses),
    newId: () => crypto.randomUUID(),
  };

  return (
    <div className="space-y-4" {...systemTheme(compiled.template)}>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          {/* Ficha de jogador: volta à campanha, de onde o jogador costuma vir. */}
          <Link
            href={playerCampaign ? `/campanhas/${playerCampaign.id}` : '/'}
            aria-label={playerCampaign ? 'Voltar à campanha' : 'Voltar às fichas'}
          >
            <ArrowLeftIcon />
          </Link>
        </Button>
        {!ownSheet && (
          <>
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
          </>
        )}
        <Badge variant="secondary">{template.name}</Badge>
        <div className="ml-auto flex items-center gap-1">
          <DiceButton className="max-md:hidden" />
          {/* A de One Piece descansa na própria folha, com os dados de vida. */}
          {!isOnePiece && (
            <RestButton compiled={compiled} values={values} derived={derived} onChange={onChange} />
          )}
          {/* Sem aba própria no sistema, os bônus ficam neste botão. */}
          {!template.bonusTab && <BonusesButton editor={bonusEditor} />}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Ações da ficha">
                <EllipsisVerticalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() =>
                  downloadFile(services.files.exportSheet({ ...sheet, values }, template))
                }
              >
                <DownloadIcon /> Exportar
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
        </div>
      </div>

      <RollContext value={roller}>
        <BonusContext value={bonusEffects}>
          <BonusEditorContext value={bonusEditor}>
            {isMysterium ? (
              <MysteriumSheet
                sheetId={id}
                sheetName={sheet.name}
                onRename={(next) => void services.sheets.rename(id, next)}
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
                sheetId={id}
                sheetName={sheet.name}
                onRename={(next) => void services.sheets.rename(id, next)}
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
            ) : (
              /* Em telas largas, o painel vira uma coluna fixa à esquerda da ficha. */
              <div className="space-y-4 xl:grid xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start xl:gap-6 xl:space-y-0 xl:has-[>:first-child:empty]:grid-cols-1">
                {/* Em telas largas, a coluna da esquerda é fixa: PV, defesa e as seções sempre à vista. */}
                <div className="space-y-4 empty:hidden max-xl:contents xl:sticky xl:top-6 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto">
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

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir "{sheet.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              A ficha será apagada deste dispositivo. Exporte antes se quiser guardar uma cópia.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                await services.sheets.delete(id);
                navigate('/fichas');
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type OpenedReady = Extract<OpenedSheet, { status: 'pronta' }>;
