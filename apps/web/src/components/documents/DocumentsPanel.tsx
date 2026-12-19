import {
  DOCUMENT_BODY_LIMIT,
  DOCUMENT_TEMPLATES,
  isDocumentShared,
  type Campaign,
  type DocumentMeta,
  type DocumentTemplate,
  type StoredDocument,
} from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  EyeOffIcon,
  FileTextIcon,
  Maximize2Icon,
  PlusIcon,
  SaveIcon,
  SendIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { DOCUMENT_TEMPLATE_LABELS, DocumentPreview } from './DocumentPreview';

const TITLE_LABEL: Record<DocumentTemplate, string> = {
  pergaminho: 'Título',
  carta: 'Título',
  jornal: 'Manchete',
  policial: 'Título da ficha',
  email: 'Assunto',
  celular: 'Contato',
};

const EMPTY_META: DocumentMeta = {};

function audienceLabel(
  doc: StoredDocument,
  names: ReadonlyMap<string, string>,
): { text: string; shared: boolean } {
  if (doc.audience === 'todos') return { text: 'Todos', shared: true };
  if (Array.isArray(doc.audience) && doc.audience.length > 0) {
    if (doc.audience.length === 1) {
      const id = doc.audience[0] as string;
      return { text: names.get(id) ?? '1 jogador', shared: true };
    }
    return { text: `${doc.audience.length} jogadores`, shared: true };
  }
  return { text: 'Rascunho', shared: false };
}

/**
 * Documentos da campanha, do lado do Mestre (em Acervo → Documentos): seis modelos com prévia
 * ao vivo enquanto digita, lista de documentos guardados e envio para todos ou para um jogador.
 */
export function DocumentsPanel({ campaign }: { campaign: Campaign }) {
  const { documents, session } = useServices();
  const live = useLiveSession();
  const baseId = useId();
  const list = useLiveQuery(() => documents.list(campaign.id), [documents, campaign.id]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [template, setTemplate] = useState<DocumentTemplate>('jornal');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [meta, setMeta] = useState<DocumentMeta>(EMPTY_META);
  const [target, setTarget] = useState<'todos' | string>('todos');
  const [busy, setBusy] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [removing, setRemoving] = useState<StoredDocument | null>(null);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const inSession = live.kind === 'mestre' && live.campaignId === campaign.id;

  // Destinatários disponíveis: jogadores conhecidos na sessão ou membros da campanha.
  const recipients = useMemo(() => {
    const byId = new Map<string, string>();
    for (const member of campaign.members) {
      if (member.userId !== campaign.gmId) byId.set(member.userId, member.displayName);
    }
    if (live.kind === 'mestre' && live.campaignId === campaign.id) {
      for (const player of live.players) {
        byId.set(player.userId, player.displayName);
      }
    }
    return [...byId.entries()].map(([userId, name]) => ({ userId, name }));
  }, [campaign.gmId, campaign.members, campaign.id, live]);

  const recipientNames = useMemo(
    () => new Map(recipients.map((r) => [r.userId, r.name])),
    [recipients],
  );

  const editingDoc = useMemo(
    () => (editingId ? (list?.find((doc) => doc.id === editingId) ?? null) : null),
    [editingId, list],
  );

  const startNew = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setMeta(EMPTY_META);
  };

  const selectDoc = (doc: StoredDocument) => {
    setEditingId(doc.id);
    setTemplate(doc.template);
    setTitle(doc.title);
    setBody(doc.body);
    setMeta(doc.meta ?? EMPTY_META);
  };

  const updateMeta = (key: keyof DocumentMeta, value: string) => {
    setMeta((current) => ({ ...current, [key]: value }));
  };

  const persist = async (): Promise<StoredDocument | null> => {
    const draft = { template, title, body, meta };
    const result = editingId
      ? await documents.update(campaign.id, editingId, draft)
      : await documents.create(campaign.id, draft);
    if (!result.ok) {
      toast.error('Não foi possível guardar', { description: result.error.message });
      return null;
    }
    setEditingId(result.value.id);
    return result.value;
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      const saved = await persist();
      if (saved) toast.success('Documento guardado.');
    } finally {
      setBusy(false);
    }
  };

  const handleSend = async () => {
    setBusy(true);
    try {
      const saved = await persist();
      if (!saved) return;
      const marked = await documents.markSent(campaign.id, saved.id, target);
      if (!marked.ok) {
        toast.error('Não foi possível mandar', { description: marked.error.message });
        return;
      }
      const sent = session.presentDocument(campaign.id, marked.value, target);
      if (!sent.ok) {
        toast.error('Não foi possível mandar', { description: sent.error.message });
        return;
      }
      const who =
        target === 'todos' ? 'todos os jogadores' : (recipientNames.get(target) ?? 'o jogador');
      toast.success(`Mandado para ${who}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleUnshare = async () => {
    if (!editingId) return;
    setBusy(true);
    try {
      const result = await documents.unshare(campaign.id, editingId);
      if (result.ok) toast.success('Retirado da lista dos jogadores.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (doc: StoredDocument) => {
    await documents.delete(campaign.id, doc.id);
    if (editingId === doc.id) startNew();
    setRemoving(null);
    toast.success('Documento apagado.');
  };

  const previewDoc = { template, title, body, meta };

  return (
    <div className="space-y-4">
      {list && list.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileTextIcon className="size-4" />
              <h2>Guardados ({list.length})</h2>
            </CardTitle>
            <Button size="sm" variant="outline" onClick={startNew}>
              <PlusIcon /> Novo documento
            </Button>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-wrap gap-2" aria-label="Documentos guardados">
              {list.map((doc) => {
                const status = audienceLabel(doc, recipientNames);
                const selected = doc.id === editingId;
                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectDoc(doc)}
                      className={cn(
                        'hover:bg-secondary/70 flex items-center gap-2 rounded-sm border px-3 py-1.5 text-left text-sm transition-colors',
                        selected
                          ? 'border-foreground bg-secondary text-foreground font-medium'
                          : 'border-border bg-card text-muted-foreground',
                      )}
                    >
                      <span className="max-w-44 truncate">{doc.title}</span>
                      <span className="font-mono text-[0.6875rem] opacity-75">
                        {DOCUMENT_TEMPLATE_LABELS[doc.template]}
                      </span>
                      <Badge
                        variant={status.shared ? 'default' : 'secondary'}
                        className="px-1.5 py-0 text-[0.625rem]"
                      >
                        {status.text}
                      </Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
              <h2>{editingDoc ? 'Editar documento' : 'Novo documento'}</h2>
              {editingDoc && (
                <div className="flex items-center gap-1">
                  {isDocumentShared(editingDoc) && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void handleUnshare()}
                      title="Retirar da lista dos jogadores"
                    >
                      <EyeOffIcon className="size-4" /> Retirar
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Apagar ${editingDoc.title}`}
                    onClick={() => setRemoving(editingDoc)}
                  >
                    <Trash2Icon className="size-4" />
                  </Button>
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="space-y-1.5">
              <span className="text-muted-foreground font-mono text-xs">Modelo</span>
              <div
                className="grid grid-cols-2 gap-1.5 sm:grid-cols-3"
                role="group"
                aria-label="Modelo do documento"
              >
                {DOCUMENT_TEMPLATES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={template === item}
                    onClick={() => setTemplate(item)}
                    className={cn(
                      'min-h-10 rounded-sm border px-2.5 py-1.5 text-sm transition-colors',
                      template === item
                        ? 'border-foreground bg-secondary text-foreground font-medium'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {DOCUMENT_TEMPLATE_LABELS[item]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${baseId}-titulo`}>{TITLE_LABEL[template]}</Label>
              <Input
                id={`${baseId}-titulo`}
                value={title}
                maxLength={100}
                placeholder={
                  template === 'jornal'
                    ? 'Desaparecimento na Mata do Sabiá'
                    : template === 'celular'
                      ? 'Número desconhecido'
                      : 'Título do documento'
                }
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>

            {template === 'jornal' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-pub`}>Nome do jornal</Label>
                  <Input
                    id={`${baseId}-pub`}
                    value={meta.publication ?? ''}
                    maxLength={80}
                    placeholder="Gazeta do Vale"
                    onChange={(event) => updateMeta('publication', event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-data`}>Data / edição</Label>
                  <Input
                    id={`${baseId}-data`}
                    value={meta.date ?? ''}
                    maxLength={80}
                    placeholder="Terça-feira · Edição 412"
                    onChange={(event) => updateMeta('date', event.target.value)}
                  />
                </div>
              </div>
            )}

            {template === 'policial' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-carimbo`}>Carimbo</Label>
                  <Input
                    id={`${baseId}-carimbo`}
                    value={meta.stamp ?? ''}
                    maxLength={30}
                    placeholder="SIGILOSO"
                    onChange={(event) => updateMeta('stamp', event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-caso`}>Caso</Label>
                  <Input
                    id={`${baseId}-caso`}
                    value={meta.to ?? ''}
                    maxLength={100}
                    placeholder="Nº 0347/24"
                    onChange={(event) => updateMeta('to', event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-resp`}>Responsável</Label>
                  <Input
                    id={`${baseId}-resp`}
                    value={meta.from ?? ''}
                    maxLength={100}
                    placeholder="Del. Souza"
                    onChange={(event) => updateMeta('from', event.target.value)}
                  />
                </div>
              </div>
            )}

            {template === 'email' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-de`}>De</Label>
                  <Input
                    id={`${baseId}-de`}
                    value={meta.from ?? ''}
                    maxLength={100}
                    placeholder="desconhecido@mail.com"
                    onChange={(event) => updateMeta('from', event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-para-email`}>Para</Label>
                  <Input
                    id={`${baseId}-para-email`}
                    value={meta.to ?? ''}
                    maxLength={100}
                    placeholder="você"
                    onChange={(event) => updateMeta('to', event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-hora`}>Data / hora</Label>
                  <Input
                    id={`${baseId}-hora`}
                    value={meta.date ?? ''}
                    maxLength={80}
                    placeholder="03:12"
                    onChange={(event) => updateMeta('date', event.target.value)}
                  />
                </div>
              </div>
            )}

            {template === 'carta' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-data-carta`}>Data (opcional)</Label>
                  <Input
                    id={`${baseId}-data-carta`}
                    value={meta.date ?? ''}
                    maxLength={80}
                    placeholder="14 de outubro"
                    onChange={(event) => updateMeta('date', event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${baseId}-ass`}>Assinatura (opcional)</Label>
                  <Input
                    id={`${baseId}-ass`}
                    value={meta.from ?? ''}
                    maxLength={100}
                    placeholder="Com apreço, M."
                    onChange={(event) => updateMeta('from', event.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor={`${baseId}-texto`}>Texto</Label>
              <Textarea
                id={`${baseId}-texto`}
                value={body}
                rows={6}
                maxLength={DOCUMENT_BODY_LIMIT}
                placeholder={
                  template === 'celular'
                    ? 'Uma mensagem por linha. Comece com ">" para mensagens do outro lado.'
                    : 'Escreva o conteúdo do documento…'
                }
                onChange={(event) => setBody(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${baseId}-destino`}>Mandar para</Label>
              <select
                id={`${baseId}-destino`}
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                className="border-input bg-background ring-offset-background focus-visible:ring-ring flex h-10 w-full rounded-sm border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
              >
                <option value="todos">Todos</option>
                {recipients.map((recipient) => (
                  <option key={recipient.userId} value={recipient.userId}>
                    {recipient.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                disabled={!title.trim() || !inSession || busy}
                title={inSession ? undefined : 'Abra a sessão para mandar à mesa'}
                onClick={() => void handleSend()}
              >
                <SendIcon /> Mandar agora
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!title.trim() || busy}
                onClick={() => void handleSave()}
              >
                <SaveIcon /> Guardar
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground font-mono text-xs">Prévia ao vivo</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setFullscreen(true)}
              aria-label="Ver prévia em tela cheia"
            >
              <Maximize2Icon className="size-4" /> Tela cheia
            </Button>
          </div>
          <div className="border-border flex min-h-80 items-center justify-center rounded-sm border bg-[#0e0d0c] p-4 sm:p-6">
            <DocumentPreview document={previewDoc} />
          </div>
        </div>
      </div>

      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewDoc.title || 'Prévia do documento'}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-black/90 p-4"
        >
          <Button
            variant="ghost"
            size="sm"
            className="absolute top-3 right-3 text-white hover:bg-white/10 hover:text-white"
            autoFocus
            onClick={() => setFullscreen(false)}
          >
            <XIcon /> Fechar
          </Button>
          <DocumentPreview document={previewDoc} className="my-auto" />
        </div>
      )}

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar "{removing?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              O documento sai do Acervo e da lista dos jogadores na próxima sincronização.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (removing) void handleDelete(removing);
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
