import type { Campaign, FieldValue } from '@tabula/domain';
import type { Ficha } from '@tabula/segunda-ordem';
import { ImagesIcon } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { Button } from '@/components/ui/button';
import { changesFrom, savedSheet, splitSheet, type Changes } from '../saved-sheet';
import { convertCharacter } from './convert';
import { saveArt } from './kit';
import { SheetMemory } from './memory';
import { Opening } from '../Opening';
import { useKit, useTableRolls } from './use-kit';

/** A mesa do Mestre de Segunda Ordem: cena em três fases, pistas, missões, criaturas e o criador. */
export function SegundaOrdemTable({
  campaign,
  open,
}: {
  campaign: Campaign;
  /** `criaturas` começa por elas; `rodada` é só a cena, na coluna do combate. */
  open?: 'criaturas' | 'rodada';
}) {
  const { session, device } = useServices();
  const live = useLiveSession();
  const kit = useKit(campaign.id);
  useTableRolls(kit, { campaignId: campaign.id, secret: true });
  const file = useRef<HTMLInputElement>(null);
  const [started, setStarted] = useState(false);
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const players = active ? live.players : null;

  const [memories] = useState(() => new Map<string, SheetMemory>());
  const seated = useMemo(() => {
    if (!kit || !players) return [];
    return players.flatMap(({ sheetId, sheet }) => {
      if (!sheet) return [];
      const memory = memories.get(sheetId) ?? new SheetMemory(kit);
      memories.set(sheetId, memory);
      const read = memory.read(sheet.values, sheet.portrait?.src ?? '');
      return read ? [{ id: sheetId, f: read }] : [];
    });
  }, [kit, players, memories]);

  if (!kit) return <Opening />;
  if (open === 'criaturas' && !started) {
    kit.abaDoMestre('cri');
    setStarted(true);
  }

  const changePlayer = (sheetId: string, sheet: Ficha) => {
    const now = players?.find((player) => player.sheetId === sheetId)?.sheet?.values;
    if (!now) return;
    const saved = kit.emTexto(sheet, savedSheet(now));
    const next: Changes = { ...convertCharacter(sheet).values, ...splitSheet(saved) };
    const changes: [string, FieldValue][] = changesFrom(now, next);
    memories.get(sheetId)?.keep({ ...now, ...next }, sheet);
    void (async () => {
      for (const [id, value] of changes) {
        const result = await session.setPlayerValue(campaign.id, sheetId, id, value);
        if (!result.ok) {
          toast.error('Não foi possível mudar a ficha', { description: result.error.message });
          return;
        }
      }
    })();
  };

  const loadArt = async (chosen: File) => {
    const count = await saveArt(device, await chosen.text());
    if (count === null) {
      toast.error('Este não é um arquivo de imagens da Segunda Ordem.');
      return;
    }
    toast.success(`${count} imagens guardadas neste aparelho`, {
      description: 'Elas aparecem quando você recarregar a página.',
      action: { label: 'Recarregar', onClick: () => location.reload() },
    });
  };

  return (
    <div className={`so2 ${open === 'rodada' ? 'rodada-segunda-ordem' : 'mestre-segunda-ordem'}`}>
      <kit.SegundaOrdem
        ponte={{
          modo: 'mestre',
          mesa: seated,
          aoMudarMesa: changePlayer,
          curta: open === 'rodada',
          ferramentas: (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Carregar imagens"
                title="Carregar imagens dos personagens e das criaturas"
                onClick={() => file.current?.click()}
              >
                <ImagesIcon />
              </Button>
              <input
                ref={file}
                type="file"
                accept="application/json,.json"
                hidden
                aria-label="Arquivo de imagens"
                onChange={(event) => {
                  const chosen = event.target.files?.[0];
                  event.target.value = '';
                  if (chosen) void loadArt(chosen);
                }}
              />
            </>
          ),
        }}
      />
    </div>
  );
}
