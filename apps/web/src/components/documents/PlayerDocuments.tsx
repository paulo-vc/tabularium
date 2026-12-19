import { useLiveQuery } from 'dexie-react-hooks';
import { PinIcon } from 'lucide-react';
import { useState } from 'react';
import { useServices } from '@/app/services-context';
import { usePinToMural } from '@/components/mural/use-mural';
import { DocumentCard, DocumentCards } from './DocumentCards';
import { DocumentReader } from './DocumentReader';
import { pinnable } from './pinnable';

/** O que o Mestre mandou para este jogador, para reler mesmo fora da sessão. */
export function PlayerDocuments({ campaignId }: { campaignId: string }) {
  const { documents } = useServices();
  const list = useLiveQuery(() => documents.list(campaignId), [documents, campaignId]);
  const [openId, setOpenId] = useState<string | null>(null);
  const pin = usePinToMural(campaignId);
  if (!list) return null;
  const received = list.filter((doc) => doc.origin === 'recebido');
  const open = received.find((doc) => doc.id === openId);
  return (
    <section aria-label="Documentos">
      {received.length === 0 ? (
        <p className="text-muted-foreground rounded-md border border-dashed px-4 py-10 text-center text-sm text-balance">
          Nenhum documento ainda. O que o Mestre mandar fica guardado aqui.
        </p>
      ) : (
        <DocumentCards label="Documentos recebidos">
          {received.map((doc) => (
            <DocumentCard key={doc.id} document={doc} onOpen={() => setOpenId(doc.id)} />
          ))}
        </DocumentCards>
      )}
      <DocumentReader
        document={open ?? null}
        action={open && { label: 'Fixar no mural', icon: PinIcon, run: () => pin(pinnable(open)) }}
        onClose={() => setOpenId(null)}
      />
    </section>
  );
}
