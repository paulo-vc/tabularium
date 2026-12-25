import { XIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogPortal } from '@/components/ui/dialog';

/** Botões sobre o fundo escuro da imagem aberta. */
export const ON_IMAGE = 'text-white hover:bg-white/10 hover:text-white dark:hover:bg-white/10';

/** Uma imagem da campanha em tela cheia, com o nome, a descrição e o que dá para fazer com ela. */
export function FullImage({
  open,
  url,
  title,
  caption,
  actions,
  onClose,
}: {
  open: boolean;
  url: string | undefined;
  title: string;
  caption?: string | undefined;
  actions?: ReactNode;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPortal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col bg-black/90 text-white outline-none"
        >
          <div className="flex shrink-0 justify-end gap-1 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
            {actions}
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" className={ON_IMAGE}>
                <XIcon /> Fechar
              </Button>
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className="grid min-h-full content-center justify-items-center gap-3">
              {url && (
                <img
                  src={url}
                  alt={caption || title}
                  className="max-h-[75dvh] max-w-full rounded-md object-contain"
                />
              )}
              <DialogPrimitive.Title className="text-center text-2xl">
                {title}
              </DialogPrimitive.Title>
              {caption && (
                <p className="max-w-2xl text-center whitespace-pre-wrap text-white/80">{caption}</p>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
