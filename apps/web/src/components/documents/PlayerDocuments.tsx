import { useLiveQuery } from 'dexie-react-hooks';
import { FileTextIcon } from 'lucide-react';
import { useState } from 'react';
import { useServices } from '@/app/services-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DocumentCard, DocumentCards } from './DocumentCards';
import { DocumentReader } from './DocumentReader';

/** O que o Mestre mandou para este jogador, para reler mesmo fora da sessão. */
export function PlayerDocuments({ campaignId }: { campaignId: string }) {
  const { documents } = useServices();
  const list = useLiveQuery(() => documents.list(campaignId), [documents, campaignId]);
  const [openId, setOpenId] = useState<string | null>(null);
  const received = list?.filter((doc) => doc.origin === 'recebido') ?? [];
  if (received.length === 0) return null;
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileTextIcon className="size-4" />
          <h2>Documentos</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <DocumentCards label="Documentos recebidos">
          {received.map((doc) => (
            <DocumentCard key={doc.id} document={doc} onOpen={() => setOpenId(doc.id)} />
          ))}
        </DocumentCards>
      </CardContent>
      <DocumentReader
        document={received.find((doc) => doc.id === openId) ?? null}
        onClose={() => setOpenId(null)}
      />
    </Card>
  );
}
