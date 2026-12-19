import {
  canSeeDocument,
  changedSinceSent,
  DOCUMENT_BODY_LIMIT,
  DOCUMENT_META_LIMITS,
  DOCUMENT_TEMPLATES,
  isDocumentShared,
  type DocumentContent,
  type StoredDocument,
} from '@tabula/domain';
import { ArrowLeftIcon, EyeIcon, PinIcon, SendIcon, Trash2Icon, UndoIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { Link, useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { usePinToMural } from '@/components/mural/use-mural';
import { TabBar } from '@/components/TabBar';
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
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAutosave } from '@/components/use-autosave';
import { cn } from '@/lib/utils';
import { ConversationEditor } from './ConversationEditor';
import { DocumentPaper } from './DocumentPaper';
import { TEMPLATE_INFO } from './document-templates';
import { pinnable } from './pinnable';
import { audienceText, sentText, type Recipient } from './recipients';

const VIEWS = [
  { id: 'escrever', label: 'Escrever' },
  { id: 'ver', label: 'Ver' },
] as const;

/**
 * Um documento aberto: escreve-se de um lado e o papel muda do outro; sem largura para os dois,
 * em duas abas. Salva sozinho. Quem já recebeu só vê as mudanças quando ele é mandado de novo.
 */
export function DocumentEditor({
  campaignId,
  document,
  fresh,
  recipients,
  listPath,
}: {
  campaignId: string;
  document: StoredDocument;
  /** Recém-criado: começa pelo título. */
  fresh: boolean;
  recipients: readonly Recipient[];
  listPath: string;
}) {
  const { documents } = useServices();
  const [, navigate] = useLocation();
  const base = useId();
  const [view, setView] = useState<'escrever' | 'ver'>('escrever');
  const [removing, setRemoving] = useState(false);
  const [content, setContent] = useState<DocumentContent>({
    template: document.template,
    title: document.title,
    body: document.body,
    meta: document.meta ?? {},
  });
  const { later, flush } = useAutosave<DocumentContent>((changes) =>
    documents.update(campaignId, document.id, changes),
  );
  const edit = (changes: Partial<DocumentContent>) => {
    setContent((current) => ({ ...current, ...changes }));
    later(changes);
  };
  const info = TEMPLATE_INFO[content.template];

  return (
    <section aria-label="Documento aberto" className="@container space-y-3">
      <header className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon" className="-ml-1.5">
          <Link href={listPath} aria-label="Voltar aos documentos">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <p className="text-muted-foreground flex min-w-0 flex-1 items-center gap-1.5 text-sm">
          {isDocumentShared(document) && (
            <EyeIcon aria-hidden className="text-foreground size-4 shrink-0" />
          )}
          <span className="line-clamp-2">
            {audienceText(document, recipients)}
            {changedSinceSent(document) && ' · mudou depois de mandar'}
          </span>
        </p>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground"
          aria-label="Apagar o documento"
          title="Apagar o documento"
          onClick={() => setRemoving(true)}
        >
          <Trash2Icon />
        </Button>
        <SendMenu
          campaignId={campaignId}
          document={document}
          recipients={recipients}
          beforeSend={flush}
        />
      </header>

      <div className="@3xl:hidden">
        <TabBar label="Documento" variant="pilulas" tabs={VIEWS} active={view} onChange={setView} />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-2">
        <div className={cn('min-w-0 space-y-4', view !== 'escrever' && 'hidden @3xl:block')}>
          <div role="group" aria-label="Modelo" className="grid grid-cols-3 gap-1.5">
            {DOCUMENT_TEMPLATES.map((template) => (
              <button
                key={template}
                type="button"
                aria-pressed={content.template === template}
                className={cn(
                  'min-h-9 rounded-md border px-1 text-sm transition-colors pointer-coarse:min-h-11',
                  content.template === template
                    ? 'border-foreground/40 bg-accent font-medium'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                onClick={() => edit({ template })}
              >
                {TEMPLATE_INFO[template].label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${base}-titulo`}>{info.title}</Label>
            <Input
              id={`${base}-titulo`}
              value={content.title}
              maxLength={100}
              autoComplete="off"
              autoFocus={fresh}
              onFocus={(event) => fresh && event.target.select()}
              onChange={(event) => edit({ title: event.target.value })}
              onBlur={() => {
                // Sem título não há documento: volta o que estava guardado.
                if (!content.title.trim()) edit({ title: document.title });
                void flush();
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-x-3 gap-y-4 @sm:grid-cols-2">
            {info.fields.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={`${base}-${field.key}`}>{field.label}</Label>
                <Input
                  id={`${base}-${field.key}`}
                  value={content.meta?.[field.key] ?? ''}
                  maxLength={DOCUMENT_META_LIMITS[field.key]}
                  autoComplete="off"
                  placeholder={`Ex.: ${field.example}`}
                  onChange={(event) =>
                    edit({ meta: { ...content.meta, [field.key]: event.target.value } })
                  }
                  onBlur={() => void flush()}
                />
              </div>
            ))}
          </div>

          {content.template === 'celular' ? (
            <ConversationEditor body={content.body} onChange={(body) => edit({ body })} />
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor={`${base}-texto`}>Texto</Label>
              <Textarea
                id={`${base}-texto`}
                value={content.body}
                maxLength={DOCUMENT_BODY_LIMIT}
                className="min-h-48 @3xl:max-h-[60dvh]"
                onChange={(event) => edit({ body: event.target.value })}
                onBlur={() => void flush()}
              />
            </div>
          )}
        </div>

        <div
          className={cn(
            'grid min-h-80 min-w-0 place-items-center rounded-md border bg-[#0e0d0c] p-3 sm:p-5',
            '@3xl:sticky @3xl:top-6 @3xl:max-h-[calc(100dvh-3rem)] @3xl:overflow-y-auto',
            view !== 'ver' && 'hidden @3xl:grid',
          )}
        >
          <DocumentPaper document={{ ...content, title: content.title || document.title }} />
        </div>
      </div>

      <AlertDialog open={removing} onOpenChange={setRemoving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar "{document.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {isDocumentShared(document)
                ? 'O documento é apagado daqui e de quem o recebeu.'
                : 'O documento é apagado do Acervo.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                navigate(listPath, { replace: true });
                void documents.delete(campaignId, document.id);
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function SendMenu({
  campaignId,
  document,
  recipients,
  beforeSend,
}: {
  campaignId: string;
  document: StoredDocument;
  recipients: readonly Recipient[];
  beforeSend: () => Promise<void>;
}) {
  const { documents, session } = useServices();
  const pin = usePinToMural(campaignId);
  const send = async (target: 'todos' | string) => {
    await beforeSend();
    const sent = await documents.send(campaignId, document.id, target);
    if (!sent.ok) {
      toast.error('O documento não foi mandado', { description: sent.error.message });
      return;
    }
    // Sem sessão aberta não há tela onde abrir: cada um recebe ao entrar na próxima.
    session.presentDocument(campaignId, sent.value, target);
    toast.success(sentText(target, recipients));
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <SendIcon /> Mandar
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 pointer-coarse:*:min-h-11">
        <DropdownMenuItem onSelect={() => void send('todos')}>Todos</DropdownMenuItem>
        {recipients.map(({ userId, name }) => (
          <DropdownMenuItem key={userId} onSelect={() => void send(userId)}>
            <span className="truncate">{name}</span>
            {canSeeDocument(document, userId) && (
              <span className="text-muted-foreground ml-auto text-xs">já tem</span>
            )}
          </DropdownMenuItem>
        ))}
        {recipients.length === 0 && (
          <DropdownMenuLabel className="text-muted-foreground font-normal">
            Ninguém entrou na campanha ainda.
          </DropdownMenuLabel>
        )}
        <DropdownMenuSeparator className="pointer-coarse:min-h-0" />
        <DropdownMenuItem
          onSelect={() => {
            void beforeSend()
              .then(() => documents.list(campaignId))
              .then((list) => {
                const saved = list.find(({ id }) => id === document.id);
                if (saved) void pin(pinnable(saved));
              });
          }}
        >
          <PinIcon /> Fixar no mural
        </DropdownMenuItem>
        {isDocumentShared(document) && (
          <DropdownMenuItem
            onSelect={() => {
              void documents
                .unshare(campaignId, document.id)
                .then(() => toast.success('Os jogadores não veem mais o documento.'));
            }}
          >
            <UndoIcon /> Tirar dos jogadores
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
