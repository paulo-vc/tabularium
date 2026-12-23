import type { Campaign, CharacterSheet, SystemTemplate } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { PlusIcon } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { SheetPoster } from '@/components/SheetCard';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** As fichas de NPC da campanha que ainda existem neste aparelho. */
export function useCampaignNpcs(campaign: Campaign): CharacterSheet[] | undefined {
  const { sheetRepository } = useServices();
  return useLiveQuery(async () => {
    const sheets = await Promise.all((campaign.npcs ?? []).map((id) => sheetRepository.get(id)));
    return sheets.filter((sheet) => sheet !== undefined);
  }, [sheetRepository, campaign.npcs]);
}

/** NPCs e chefes com a ficha inteira do sistema. Só o Mestre vê; no combate, entram pela lista. */
export function CampaignNpcs({
  campaign,
  npcs,
  template,
}: {
  campaign: Campaign;
  npcs: readonly CharacterSheet[] | undefined;
  template: SystemTemplate | undefined;
}) {
  const { campaigns } = useServices();
  const [adding, setAdding] = useState(false);
  if (!npcs) return null;
  return (
    <section aria-labelledby="npcs-da-campanha" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="npcs-da-campanha" className="text-2xl font-semibold">
          NPCs
        </h2>
        <Button variant="outline" size="lg" onClick={() => setAdding(true)}>
          <PlusIcon /> Novo NPC
        </Button>
      </div>
      {npcs.length === 0 ? (
        <p className="text-muted-foreground rounded-md border border-dashed px-4 py-10 text-center text-sm text-balance">
          Aliados, vilões e chefes com a ficha inteira do sistema. Só você vê.
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4">
          {npcs.map((sheet, index) => (
            <li key={sheet.id}>
              <SheetPoster
                sheet={sheet}
                template={template}
                position={index}
                href={`/fichas/${sheet.id}`}
              >
                <Button
                  variant="outline"
                  className="self-start"
                  aria-label={`Tirar ${sheet.name} dos NPCs`}
                  onClick={() => void campaigns.removeNpc(campaign.id, sheet.id)}
                >
                  Tirar
                </Button>
              </SheetPoster>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <NewNpc campaign={campaign} npcs={npcs} onDone={() => setAdding(false)} />
        </DialogContent>
      </Dialog>
    </section>
  );
}

function NewNpc({
  campaign,
  npcs,
  onDone,
}: {
  campaign: Campaign;
  npcs: readonly CharacterSheet[];
  onDone: () => void;
}) {
  const { campaigns } = useServices();
  const [, navigate] = useLocation();
  const id = useId();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const own = useLiveQuery(() => campaigns.compatibleSheets(campaign), [campaigns, campaign]);
  const free = (own ?? []).filter((sheet) => !npcs.some((npc) => npc.id === sheet.id));

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const created = await campaigns.createNpc(campaign.id, name);
      if (created.ok) navigate(`/fichas/${created.value.id}`);
      else toast.error('Não foi possível criar o NPC', { description: created.error.message });
    } finally {
      setBusy(false);
    }
  };
  const bring = async (sheetId: string) => {
    const added = await campaigns.addNpc(campaign.id, sheetId);
    if (added.ok) onDone();
    else toast.error('Não foi possível trazer a ficha', { description: added.error.message });
  };
  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Novo NPC</DialogTitle>
        <DialogDescription>Uma ficha de {campaign.templateName}.</DialogDescription>
      </DialogHeader>
      <form onSubmit={(event) => void create(event)} className="space-y-2">
        <Label htmlFor={`${id}-nome`}>Nome</Label>
        <div className="flex gap-2">
          <Input
            id={`${id}-nome`}
            value={name}
            maxLength={100}
            autoFocus
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" disabled={!name.trim() || busy}>
            Criar
          </Button>
        </div>
      </form>
      {free.length > 0 && (
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-medium">Ou traga uma ficha que você já tem</h3>
          <ul className="space-y-1">
            {free.map((sheet) => (
              <li
                key={sheet.id}
                className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
              >
                <span className="truncate">{sheet.name}</span>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Trazer ${sheet.name}`}
                  onClick={() => void bring(sheet.id)}
                >
                  Trazer
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
