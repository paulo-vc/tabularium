import { checkExpressionFor, computeDerived, describeRoll } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { DicesIcon, LockIcon, XIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { systemTheme } from '@/components/use-system-accent';
import { Button } from '@/components/ui/button';
import { useHeightVar } from '@/components/use-height-var';
import { isPhoneApp } from '@/lib/open-external';
import { cn } from '@/lib/utils';
import { SealMark, SealedTag } from './SealPanels';
import { useLiveSession } from './use-live-session';

/**
 * O pedido de rolagem do Mestre, em qualquer tela do app: o teste e o botão que rola pela
 * ficha (com o bônus dela). Lacrado, depois de rolar o cartão mostra o resultado só para quem
 * rolou, até o Mestre revelar.
 */
export function RollRequestNotice() {
  const { session, diceTable, campaignRepository, sheetRepository, catalog, attention } =
    useServices();
  const live = useLiveSession();
  const player = live.kind === 'jogador' ? live : null;
  const current = player?.seals.request ?? null;
  const sheetId = player?.sheetId;
  const campaignId = player?.campaignId;
  const sheet = useLiveQuery(
    async () => (sheetId ? sheetRepository.get(sheetId) : undefined),
    [sheetRepository, sheetId],
  );
  const campaign = useLiveQuery(
    async () => (campaignId ? campaignRepository.get(campaignId) : undefined),
    [campaignRepository, campaignId],
  );
  const templateId = campaign?.templateRef.id;
  const template = useLiveQuery(
    async () => (templateId ? catalog.get(templateId) : undefined),
    [catalog, templateId],
  );
  const compiled = useMemo(
    () => (template ? catalog.compile(template) : undefined),
    [catalog, template],
  );
  const fieldId = current?.request.fieldId;
  // A rolagem do teste nesta ficha (como o botão da ficha); sem o campo, o dado dos testes.
  const expression = useMemo(() => {
    const fallback = template?.checkDice ?? '1d20';
    if (!compiled || !sheet || fieldId === undefined) return fallback;
    const derived = computeDerived(compiled, sheet.values, sheet.bonuses);
    return checkExpressionFor(compiled, sheet.values, derived, fieldId) ?? fallback;
  }, [compiled, sheet, fieldId, template]);
  const [closed, setClosed] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);
  const card = useHeightVar('--pedido');
  const phone = isPhoneApp();

  const requestId = current?.request.id;
  const label = current?.request.label;
  useEffect(() => {
    if (requestId && label) attention.notify('O Mestre pediu uma rolagem', label);
  }, [requestId, label, attention]);

  if (!player || !current || closed === current.request.id) return null;
  const { request } = current;
  const result = player.seals.mine.find((entry) => entry.requestId === request.id);
  // Pedido às claras e já rolado: o resultado foi para a mesa, como sempre.
  if (current.answered && !result) return null;

  const roll = async () => {
    setRolling(true);
    try {
      const input = { label: request.label, expression, dice: template?.dice };
      if (!(await diceTable.askThrow(input))) return;
      const rolled = await session.roll({ ...input, requestId: request.id });
      if (!rolled.ok) {
        toast.error('Não foi possível rolar', { description: rolled.error.message });
      }
    } finally {
      setRolling(false);
    }
  };

  return (
    // Embaixo, acima do botão do chat: em cima ficam os dados 3D e os avisos das rolagens.
    <div className="celular:bottom-[calc(var(--barra-polegar,0px)+var(--escrita,0px)+0.625rem)] pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+var(--barra-polegar,0px))] z-[44] flex justify-center px-3">
      <section
        ref={card}
        aria-label={`Rolagem pedida: ${request.label}`}
        {...systemTheme(template)}
        className="mesa bg-card animate-in fade-in slide-in-from-bottom-2 pointer-events-auto relative w-full max-w-sm rounded-md border border-(--sistema-texto,var(--foreground)) p-4 shadow-2xl"
      >
        {result ? (
          <div className="flex items-center gap-3.5 pr-6">
            <SealMark className="h-[60px] w-16 text-[22px]">{result.result.total}</SealMark>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-(--sistema-texto,var(--foreground)) uppercase">
                <LockIcon aria-hidden className="size-2.5" /> Lacrada · só você vê
              </p>
              <h2 className="font-heading mt-1 text-2xl leading-none font-semibold">
                {request.label}
              </h2>
              <p className="text-muted-foreground mt-1 truncate font-mono text-xs">
                {describeRoll(result.result)}
              </p>
              <p className="text-muted-foreground mt-1.5 text-sm">Esperando o Mestre revelar.</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <p
              className={cn(
                'text-muted-foreground flex items-center gap-2 pr-6',
                phone ? 'text-sm' : 'font-mono text-[10px] tracking-[0.12em] uppercase',
              )}
            >
              {phone ? `${campaign?.gmName ?? 'O Mestre'} pediu um teste` : 'O Mestre pediu'}
              {request.sealed && <SealedTag className="ml-auto" />}
            </p>
            <h2 className="font-heading text-3xl leading-none font-semibold">{request.label}</h2>
            {request.sealed && (
              <p className="text-muted-foreground text-sm leading-snug">
                Só você vê o resultado até o Mestre revelar.
              </p>
            )}
            <Button
              type="button"
              size="lg"
              className="h-12 text-base"
              disabled={rolling}
              onClick={() => void roll()}
            >
              <DicesIcon /> Rolar {request.label}{' '}
              <span className="font-mono font-normal">{expression}</span>
            </Button>
          </div>
        )}
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="absolute top-2 right-2 size-8"
          aria-label={result ? 'Fechar' : 'Agora não'}
          onClick={() => setClosed(request.id)}
        >
          <XIcon />
        </Button>
      </section>
    </div>
  );
}
