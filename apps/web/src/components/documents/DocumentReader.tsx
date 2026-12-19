import type { DocumentContent } from '@tabula/domain';
import { XIcon, type LucideIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { Dialog, DialogPortal } from '@/components/ui/dialog';
import { DocumentPaper } from './DocumentPaper';

const TOP_BUTTON = 'text-white hover:bg-white/10 hover:text-white dark:hover:bg-white/10';

/** Um documento em tela cheia. O papel rola; o botão de fechar fica sempre no lugar. */
export function DocumentReader({
  document,
  action,
  onClose,
}: {
  document: DocumentContent | null;
  /** O que mais dá para fazer com ele, ao lado de fechar. */
  action?: { label: string; icon: LucideIcon; run: () => void } | undefined;
  onClose: () => void;
}) {
  return (
    <Dialog open={document !== null} onOpenChange={(open) => !open && onClose()}>
      {document && (
        <DialogPortal>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col bg-black/90 outline-none"
          >
            <DialogPrimitive.Title className="sr-only">{document.title}</DialogPrimitive.Title>
            <div className="flex shrink-0 justify-end gap-1 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
              {action && (
                <Button variant="ghost" className={TOP_BUTTON} onClick={action.run}>
                  <action.icon /> {action.label}
                </Button>
              )}
              <DialogPrimitive.Close asChild>
                <Button variant="ghost" className={TOP_BUTTON}>
                  <XIcon /> Fechar
                </Button>
              </DialogPrimitive.Close>
            </div>
            <div
              // Rola também pelo teclado, sem nada para focar dentro do papel.
              tabIndex={0}
              role="group"
              aria-label="Documento"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
            >
              <div className="grid min-h-full place-items-center px-4 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))]">
                <DocumentPaper document={document} className="md:[--letra:1.25rem]" />
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPortal>
      )}
    </Dialog>
  );
}
