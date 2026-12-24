import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { campaignPath } from '@/lib/campaign-path';
import { useLiveSession } from './use-live-session';

/** Avisa quem já joga quando o Mestre separa uma ficha para ele. Na Mesa, ela já aparece. */
export function SheetOfferNotice() {
  const live = useLiveSession();
  const [place, navigate] = useLocation();
  const offers = live.kind === 'jogador' ? live.offers : undefined;
  const campaignId = live.kind === 'jogador' ? live.campaignId : undefined;
  const seen = useRef(new Set<string>());

  useEffect(() => {
    if (!offers || !campaignId) return;
    for (const sheet of offers) {
      if (seen.current.has(sheet.id) || place === campaignPath(campaignId)) continue;
      toast.info(`O Mestre separou ${sheet.name} para você`, {
        action: { label: 'Ver', onClick: () => navigate(campaignPath(campaignId)) },
      });
    }
    seen.current = new Set(offers.map((sheet) => sheet.id));
  }, [offers, campaignId, place, navigate]);

  return null;
}
