import { SwordsIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useRoute } from 'wouter';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { useHeightVar } from '@/components/use-height-var';
import { isPhoneApp } from '@/lib/open-external';
import { useDiceTable } from './use-dice-table';
import { useLiveSession } from './use-live-session';

/**
 * Avisos da sessão em qualquer tela do app: a vez do jogador no combate (faixa na tela,
 * som e aviso fora do app), o som das mensagens do chat e o aviso que não chegou ao Discord. As rolagens têm o aviso delas
 * (`RollNotice`).
 */
export function SessionNotices() {
  const { session, sounds, attention, discord } = useServices();
  const live = useLiveSession();

  useEffect(
    () =>
      session.onChat((message) => {
        void sounds.play(message.to === undefined ? 'mensagem' : 'sussurro');
      }),
    [session, sounds],
  );

  useEffect(
    () =>
      discord.onFailure((problem) =>
        toast.error('O aviso não chegou ao Discord', { description: problem.message }),
      ),
    [discord],
  );

  // A vez do jogador: uma vez por turno (rodada e participante ativo).
  const tracker = live.kind === 'jogador' ? live.initiative : null;
  const userId = live.kind === 'jogador' ? live.userId : null;
  const active = tracker?.combatants.find((c) => c.id === tracker.activeId);
  const myTurn = tracker?.phase === 'combate' && active !== undefined && active.userId === userId;
  const turnKey = myTurn && tracker ? `${tracker.round}:${tracker.activeId}` : null;
  const [dismissed, setDismissed] = useState<string | null>(null);

  const round = tracker?.round;
  const activeName = active?.name;
  useEffect(() => {
    if (!turnKey) return;
    void sounds.play('sua-vez');
    attention.notify('Sua vez!', `Rodada ${round}: é a vez de ${activeName ?? 'você'}.`);
  }, [turnKey, round, activeName, sounds, attention]);

  if (!turnKey || dismissed === turnKey || !tracker) return null;
  if (isPhoneApp()) return <PhoneTurnNotice onClose={() => setDismissed(turnKey)} />;
  return (
    <div
      role="alert"
      className="pointer-events-none fixed inset-x-0 top-20 z-[45] flex justify-center px-4"
    >
      <div className="bg-primary text-primary-foreground animate-in fade-in zoom-in-95 pointer-events-auto relative flex items-center gap-4 rounded-2xl px-6 py-4 shadow-2xl duration-300">
        <span
          aria-hidden
          className="ring-primary absolute inset-0 animate-ping rounded-2xl opacity-40 ring-4 [animation-iteration-count:3]"
        />
        <SwordsIcon className="size-8 shrink-0" aria-hidden />
        <div>
          <p className="text-2xl font-bold tracking-tight">É a sua vez!</p>
          <p className="text-sm opacity-90">
            Rodada {tracker.round}
            {active && ` · ${active.name}`}
          </p>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="hover:bg-primary-foreground/15 hover:text-primary-foreground ml-2"
          aria-label="Fechar aviso"
          onClick={() => setDismissed(turnKey)}
        >
          <XIcon />
        </Button>
      </div>
    </div>
  );
}

/** No celular, uma faixa baixa acima da barra. Onde a ordem de turno já está à vista, não aparece. */
function PhoneTurnNotice({ onClose }: { onClose: () => void }) {
  const [seesOrder] = useRoute('/fichas/:id/mesa');
  const { accent } = useDiceTable();
  const ref = useHeightVar('--vez');
  if (seesOrder) return null;
  return (
    <div
      ref={ref}
      role="alert"
      data-destaque={accent}
      className="animate-in fade-in slide-in-from-bottom-2 fixed inset-x-2.5 bottom-[calc(var(--barra-polegar,0px)+var(--escrita,0px)+var(--pedido,0px)+0.625rem)] z-[44] mx-auto flex max-w-lg items-center gap-3 rounded-sm bg-(--sistema,var(--primary)) py-1.5 pr-1.5 pl-4 text-(--sistema-tinta,var(--primary-foreground)) shadow-xl"
    >
      <p className="font-heading mr-auto text-2xl leading-none font-bold uppercase">É a sua vez</p>
      <Button
        size="icon"
        variant="ghost"
        className="size-11 hover:bg-black/10 hover:text-current"
        aria-label="Fechar aviso"
        onClick={onClose}
      >
        <XIcon />
      </Button>
    </div>
  );
}
