import { XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DocumentPreview } from '@/components/documents/DocumentPreview';
import { Button } from '@/components/ui/button';
import { useLiveSession } from './use-live-session';

/**
 * Documento recebido ao vivo pelo jogador: abre em tela cheia por cima de qualquer tela do
 * app, como a cutscene. O jogador pode fechar com o botão ou Esc e reler depois em Documentos.
 */
export function DocumentOverlay() {
  const live = useLiveSession();
  const presented = live.kind === 'jogador' ? live.presentedDocument : null;
  const [dismissed, setDismissed] = useState<string | null>(null);

  // A dispensa vale para esta exibição: enviado de novo, o documento volta a abrir.
  const showing = presented ? `${presented.doc.id}:${presented.since}` : null;
  const open = showing !== null && dismissed !== showing;

  useEffect(() => {
    if (!open || !showing) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDismissed(showing);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, showing]);

  if (!open || !presented) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={presented.doc.title || 'Documento do Mestre'}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-black/90 p-4"
    >
      <Button
        variant="ghost"
        size="sm"
        className="absolute top-3 right-3 text-white hover:bg-white/10 hover:text-white"
        autoFocus
        onClick={() => setDismissed(showing)}
      >
        <XIcon /> Fechar
      </Button>
      <DocumentPreview document={presented.doc} className="my-auto" />
    </div>
  );
}
