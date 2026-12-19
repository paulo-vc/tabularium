import { useLiveQuery } from 'dexie-react-hooks';
import { FileTextIcon, Maximize2Icon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { DOCUMENT_TEMPLATE_LABELS, DocumentPreview } from './DocumentPreview';

/**
 * Documentos recebidos pelo jogador na campanha. Mostra só o que o Mestre mandou para ele ou
 * para toda a mesa, e continua disponível mesmo fora da sessão.
 */
export function PlayerDocuments({ campaignId }: { campaignId: string }) {
  const { documents } = useServices();
  const list = useLiveQuery(() => documents.list(campaignId), [documents, campaignId]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const received = list?.filter((doc) => doc.origin === 'recebido') ?? [];
  const active = received.find((doc) => doc.id === selectedId) ?? received[0] ?? null;

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2">
          <FileTextIcon className="size-4" />
          <h2>Documentos</h2>
        </CardTitle>
        {active && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFullscreen(true)}
            aria-label="Abrir documento em tela cheia"
          >
            <Maximize2Icon className="size-4" /> Tela cheia
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {received.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Nenhum documento recebido ainda. Os documentos que o Mestre mandar aparecem aqui.
          </p>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
            <ul className="space-y-1.5" aria-label="Documentos recebidos">
              {received.map((doc) => {
                const selected = doc.id === active?.id;
                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedId(doc.id)}
                      className={cn(
                        'hover:bg-secondary/70 flex w-full flex-col gap-0.5 rounded-sm border px-3 py-2 text-left transition-colors',
                        selected
                          ? 'border-foreground bg-secondary text-foreground font-medium'
                          : 'border-border bg-card text-muted-foreground',
                      )}
                    >
                      <span className="truncate text-sm">{doc.title}</span>
                      <span className="font-mono text-[0.6875rem] opacity-75">
                        {DOCUMENT_TEMPLATE_LABELS[doc.template]}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {active && (
              <div className="border-border flex min-h-72 items-center justify-center rounded-sm border bg-[#0e0d0c] p-4 sm:p-6">
                <DocumentPreview document={active} />
              </div>
            )}
          </div>
        )}
      </CardContent>

      {fullscreen && active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.title || 'Documento'}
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
          <DocumentPreview document={active} className="my-auto" />
        </div>
      )}
    </Card>
  );
}
