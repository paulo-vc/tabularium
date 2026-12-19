import {
  changedSinceSent,
  DOCUMENT_TEMPLATES,
  isDocumentShared,
  type Campaign,
  type DocumentTemplate,
  type StoredDocument,
} from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { EyeIcon, PlusIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Redirect, useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { campaignPath } from '@/lib/campaign-path';
import { DocumentCard, DocumentCards } from './DocumentCards';
import { DocumentEditor } from './DocumentEditor';
import { DocumentThumb } from './DocumentPaper';
import { TEMPLATE_INFO } from './document-templates';
import { audienceText, type Recipient } from './recipients';

/** Os documentos do Mestre (Acervo › Documentos): a lista ou, com `openId`, um deles aberto. */
export function DocumentsPanel({
  campaign,
  openId,
}: {
  campaign: Campaign;
  openId?: string | undefined;
}) {
  const { documents } = useServices();
  const [, navigate] = useLocation();
  const list = useLiveQuery(() => documents.list(campaign.id), [documents, campaign.id]);
  const recipients = useRecipients(campaign);
  const [picking, setPicking] = useState(false);
  const [freshId, setFreshId] = useState<string | null>(null);

  const path = (id?: string) => campaignPath(campaign.id, 'acervo', 'documentos', id);
  const create = async (template: DocumentTemplate) => {
    const { fresh } = TEMPLATE_INFO[template];
    const doc = await documents.create(campaign.id, { template, title: fresh });
    setPicking(false);
    setFreshId(doc.id);
    navigate(path(doc.id));
  };

  if (!list) return null;
  const mine = list.filter((doc) => doc.origin === 'mestre');
  const open = mine.find((doc) => doc.id === openId);
  if (open) {
    return (
      <DocumentEditor
        key={open.id}
        campaignId={campaign.id}
        document={open}
        fresh={open.id === freshId}
        recipients={recipients}
        listPath={path()}
      />
    );
  }
  // Apagado, ou de outro aparelho. O recém-criado ainda vai chegar à lista.
  if (openId && openId !== freshId) return <Redirect to={path()} replace />;
  if (mine.length === 0) return <TemplatePicker onPick={(template) => void create(template)} />;
  return (
    <section aria-label="Documentos" className="space-y-3">
      <Button onClick={() => setPicking(true)}>
        <PlusIcon /> Documento
      </Button>
      <DocumentCards label="Documentos guardados">
        {mine.map((doc) => (
          <DocumentCard
            key={doc.id}
            document={doc}
            href={path(doc.id)}
            status={<Status document={doc} recipients={recipients} />}
          />
        ))}
      </DocumentCards>
      <Dialog open={picking} onOpenChange={setPicking}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Novo documento</DialogTitle>
            <DialogDescription className="sr-only">Escolha o modelo</DialogDescription>
          </DialogHeader>
          <TemplatePicker onPick={(template) => void create(template)} />
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Status({
  document,
  recipients,
}: {
  document: StoredDocument;
  recipients: readonly Recipient[];
}) {
  if (!isDocumentShared(document)) return <span>Rascunho</span>;
  return (
    <span className="text-foreground flex min-w-0 items-center gap-1">
      <EyeIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="wrap-anywhere">
        {audienceText(document, recipients)}
        {changedSinceSent(document) && ' · mudou'}
      </span>
    </span>
  );
}

/** Os seis modelos, pela cara de cada um. */
const TemplatePicker = ({ onPick }: { onPick: (template: DocumentTemplate) => void }) => (
  <div role="group" aria-label="Modelo" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {DOCUMENT_TEMPLATES.map((template) => {
      const { label, sample } = TEMPLATE_INFO[template];
      return (
        <button
          key={template}
          type="button"
          className="bg-card hover:border-foreground/40 rounded-md border text-left transition-colors"
          onClick={() => onPick(template)}
        >
          <DocumentThumb
            document={{ template, ...sample }}
            className="h-28 rounded-t-md border-b sm:h-36"
          />
          <span className="block px-2.5 py-2 text-sm font-semibold">{label}</span>
        </button>
      );
    })}
  </div>
);

/** A quem dá para mandar: quem já entrou na campanha e quem está na mesa agora. */
function useRecipients(campaign: Campaign): Recipient[] {
  const live = useLiveSession();
  const players =
    live.kind === 'mestre' && live.campaignId === campaign.id ? live.players : undefined;
  return useMemo(() => {
    const byId = new Map<string, Recipient>();
    for (const { userId, displayName } of campaign.members) {
      if (userId !== campaign.gmId) byId.set(userId, { userId, name: displayName, online: false });
    }
    for (const { userId, displayName, online } of players ?? []) {
      byId.set(userId, { userId, name: displayName, online });
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [campaign.gmId, campaign.members, players]);
}
