import { SwordsIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DiceButton } from './DiceWindow';
import { PlayerInitiative } from './InitiativePanel';
import { useLiveSession } from './use-live-session';
import { useSheetTurn } from './use-sheet-turn';

/**
 * O que a mesa tem de mais usado, à mão em qualquer parte da folha: a ordem do combate, com o fim
 * da vez, e, no celular, os dados. Assim ninguém sai da ficha para isso.
 */
export function SheetDock({ sheetId, combat = true }: { sheetId: string; combat?: boolean }) {
  const live = useLiveSession();
  const table = useSheetTurn(sheetId);
  const mine = live.kind === 'jogador' && live.sheetId === sheetId ? live : null;
  return (
    <div
      data-atalhos-da-mesa
      className="fixed bottom-[calc(1rem+var(--barra-polegar,0px)+var(--rodape-ficha,0px))] left-4 z-40 flex gap-2 md:left-20 print:hidden"
    >
      {combat && mine && table && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant={table.active ? 'default' : 'secondary'} className="max-w-44 shadow-lg">
              <SwordsIcon />
              <span className="truncate">
                {table.phase === 'preparando'
                  ? 'Combate'
                  : table.active
                    ? 'Sua vez'
                    : `Vez: ${table.who}`}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            side="top"
            className="max-h-[60dvh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto p-0"
          >
            <PlayerInitiative campaignId={mine.campaignId} />
          </PopoverContent>
        </Popover>
      )}
      <DiceButton variant="secondary" className="shadow-lg md:hidden" />
    </div>
  );
}
