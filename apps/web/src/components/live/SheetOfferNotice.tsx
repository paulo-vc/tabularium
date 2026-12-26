import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { campaignPath } from '@/lib/campaign-path';
import { isPhoneApp } from '@/lib/open-external';
import { useLiveSession } from './use-live-session';

/** Avisa quem já joga quando o Mestre separa uma ficha para ele. Na Mesa, ela já aparece. */
export function SheetOfferNotice() {
  const live = useLiveSession();
  const [place, navigate] = useLocation();
  const offers = live.kind === 'jogador' ? live.offers : undefined;
  const campaignId = live.kind === 'jogador' ? live.campaignId : undefined;
  const mine = live.kind === 'jogador' ? live.sheetId : undefined;
  const table = campaignId && (isPhoneApp() ? `/fichas/${mine}/mesa` : campaignPath(campaignId));
  const seen = useRef(new Set<string>());

  useEffect(() => {
    if (!offers || !table) return;
    for (const sheet of offers) {
      if (seen.current.has(sheet.id) || place === table) continue;
      toast.info(`O Mestre separou ${sheet.name} para você`, {
        action: { label: 'Ver', onClick: () => navigate(table) },
      });
    }
    seen.current = new Set(offers.map((sheet) => sheet.id));
  }, [offers, table, place, navigate]);

  return null;
}
