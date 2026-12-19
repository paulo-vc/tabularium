import { useState } from 'react';
import { DocumentReader } from '@/components/documents/DocumentReader';
import { useLiveSession } from './use-live-session';

/**
 * O documento que o Mestre acabou de mandar, por cima de qualquer tela do app. Fechado, ele
 * continua nos documentos da campanha.
 */
export function DocumentOverlay() {
  const live = useLiveSession();
  const presented = live.kind === 'jogador' ? live.presentedDocument : null;
  const [dismissed, setDismissed] = useState<string | null>(null);
  // A dispensa vale para esta exibição: mandado de novo, o documento volta a abrir.
  const showing = presented ? `${presented.doc.id}:${presented.since}` : null;
  return (
    <DocumentReader
      document={presented && showing !== dismissed ? presented.doc : null}
      onClose={() => setDismissed(showing)}
    />
  );
}
