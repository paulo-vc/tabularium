import { PORTRAIT_LARGE_SIDE, type FieldValue, type Portrait } from '@tabula/domain';
import {
  FlipHorizontal2Icon,
  FlipVertical2Icon,
  ImageIcon,
  LoaderCircleIcon,
  MoveIcon,
  RotateCcwIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  ZoomInIcon,
} from 'lucide-react';
import { useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  embedImage,
  isSafeDataImage,
  MINI_IMAGE_LIMITS,
  processImage,
  SHEET_IMAGES_MAX_CHARS,
} from '@/lib/image-processing';
import { cn } from '@/lib/utils';
import { MysteriumEmblem } from './MysteriumGlyphs';
import type { MysteriumPortraitStyle } from './themes';

const ACCEPT = 'image/png,image/jpeg,image/webp';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function approxKb(dataUrl: string): string {
  const comma = dataUrl.indexOf(',');
  const base64Len = comma >= 0 ? dataUrl.length - comma - 1 : dataUrl.length;
  const kb = (base64Len * 0.75) / 1024;
  return `${kb.toFixed(kb < 10 ? 1 : 0).replace('.', ',')} KB`;
}

/**
 * Palco interativo do retrato do personagem na Frente da ficha Mysterium:
 * - com o mouse, arraste direto na imagem para enquadrar (X/Y); no toque, arrastar rola a
 *   página, e o enquadramento fica nos controles de "Enquadrar";
 * - popover de ajustes (zoom 1×–3,5×, posição, inverter H/V, moldura ou PNG recortado, reset);
 * - soltar arquivo direto sobre o quadro para subir em WebP otimizado (até 768 px).
 */
export function MysteriumPortraitStage({
  sheetId,
  sheetName,
  editable = true,
  portrait,
  portraitStyle,
  zoom,
  posX,
  posY,
  flipH,
  flipV,
  onChange,
}: {
  sheetId: string;
  sheetName: string;
  /** Falso quando o Mestre vê a ficha de um jogador: o retrato é do jogador, só o enquadramento muda. */
  editable?: boolean | undefined;
  portrait: Portrait | undefined;
  portraitStyle: MysteriumPortraitStyle;
  zoom: number;
  posX: number;
  posY: number;
  flipH: boolean;
  flipV: boolean;
  onChange: (fieldId: string, value: FieldValue) => void;
}) {
  const { sheets } = useServices();
  const input = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const dragStart = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const activeX = dragPos ? dragPos.x : posX;
  const activeY = dragPos ? dragPos.y : posY;

  const uploadFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const result = await sheets.setPortrait(sheetId, file, PORTRAIT_LARGE_SIDE);
      if (!result.ok) {
        toast.error('Não foi possível usar a imagem', { description: result.error.message });
      }
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const onDropFile = (event: DragEvent) => {
    event.preventDefault();
    setDraggingFile(false);
    if (!editable) return;
    const file = event.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) void uploadFile(file);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!portrait || event.button !== 0 || event.pointerType === 'touch') return;
    const target = event.target as HTMLElement;
    if (target.closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      startX: posX,
      startY: posY,
    };
    setDragPos({ x: posX, y: posY });
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const box = frameRef.current?.getBoundingClientRect();
    const w = Math.max(120, box?.width ?? 280);
    const h = Math.max(180, box?.height ?? 420);
    const dirX = flipH ? 1 : -1;
    const dirY = flipV ? 1 : -1;
    const dx = ((event.clientX - start.clientX) / w) * 100 * dirX;
    const dy = ((event.clientY - start.clientY) / h) * 100 * dirY;
    setDragPos({
      x: Math.round(clamp(start.startX + dx, 0, 100)),
      y: Math.round(clamp(start.startY + dy, 0, 100)),
    });
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    dragStart.current = null;
    if (dragPos) {
      if (dragPos.x !== posX) onChange('retrato_x', dragPos.x);
      if (dragPos.y !== posY) onChange('retrato_y', dragPos.y);
    }
    setDragPos(null);
  };

  // O navegador tomou o gesto: nada foi escolhido, volta ao que estava.
  const cancelDrag = () => {
    dragStart.current = null;
    setDragPos(null);
  };

  const resetFraming = () => {
    onChange('retrato_zoom', 1);
    onChange('retrato_x', 50);
    onChange('retrato_y', 20);
    onChange('retrato_flip_h', false);
    onChange('retrato_flip_v', false);
  };

  const scaleX = flipH ? -zoom : zoom;
  const scaleY = flipV ? -zoom : zoom;

  return (
    <div
      ref={frameRef}
      onDragOver={(event) => {
        if (!editable) return;
        event.preventDefault();
        setDraggingFile(true);
      }}
      onDragLeave={() => setDraggingFile(false)}
      onDrop={onDropFile}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={cancelDrag}
      className={cn(
        'm-portrait group relative flex-1 select-none',
        portraitStyle === 'livre' && 'm-portrait-livre',
        portrait && (dragPos ? 'cursor-grabbing' : 'cursor-grab'),
        draggingFile && 'ring-2 ring-(--m-acc)',
      )}
    >
      {editable && (
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          aria-label="Subir retrato do agente"
          className="sr-only"
          onChange={(event) => void uploadFile(event.target.files?.[0])}
        />
      )}

      {portrait ? (
        <img
          src={portrait.src}
          alt={`Retrato de ${sheetName}`}
          draggable={false}
          className={cn(
            'pointer-events-none size-full transition-transform duration-75',
            portraitStyle === 'livre' ? 'object-contain' : 'object-cover',
          )}
          style={{
            objectPosition: `${activeX}% ${activeY}%`,
            transformOrigin: `${activeX}% ${activeY}%`,
            transform: `scale(${scaleX}, ${scaleY})`,
          }}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
          <MysteriumEmblem />
          {editable && (
            <span className="text-muted-foreground text-xs">
              Arraste uma foto ou PNG recortado aqui
            </span>
          )}
        </div>
      )}

      {portraitStyle !== 'livre' && <div aria-hidden className="m-pfade" />}

      {portrait && !dragPos && (
        <span className="pointer-events-none absolute top-2 left-2 z-10 inline-flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[10px] text-white/80 opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
          <MoveIcon className="size-3" /> Arraste para enquadrar
        </span>
      )}

      <div className="absolute right-2 bottom-2 z-10 flex items-center gap-1 opacity-90 transition-opacity group-hover:opacity-100">
        {portrait && (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                aria-label="Enquadrar retrato"
                className="h-7 gap-1 px-2 text-xs shadow"
              >
                <SlidersHorizontalIcon className="size-3.5" />
                <span className="max-sm:hidden">Enquadrar</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              collisionPadding={12}
              className="bg-popover border-border max-h-[calc(100dvh-8rem)] w-64 space-y-3 overflow-y-auto border p-3.5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="font-heading text-xs font-semibold tracking-wider uppercase">
                  Enquadramento
                </span>
                <span className="text-muted-foreground font-mono text-[10px]">
                  {portrait.width}×{portrait.height} · {approxKb(portrait.src)}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <Label htmlFor="m-pzoom">Zoom</Label>
                  <span className="text-muted-foreground font-mono">{zoom.toFixed(2)}×</span>
                </div>
                <input
                  id="m-pzoom"
                  type="range"
                  min={1}
                  max={3.5}
                  step={0.05}
                  value={zoom}
                  onChange={(event) => onChange('retrato_zoom', Number(event.target.value))}
                  className="w-full accent-(--m-acc)"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <Label htmlFor="m-px">Horizontal</Label>
                    <span className="text-muted-foreground font-mono">{posX}%</span>
                  </div>
                  <input
                    id="m-px"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={posX}
                    onChange={(event) => onChange('retrato_x', Number(event.target.value))}
                    className="w-full accent-(--m-acc)"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <Label htmlFor="m-py">Vertical</Label>
                    <span className="text-muted-foreground font-mono">{posY}%</span>
                  </div>
                  <input
                    id="m-py"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={posY}
                    onChange={(event) => onChange('retrato_y', Number(event.target.value))}
                    className="w-full accent-(--m-acc)"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={flipH ? 'default' : 'outline'}
                  className="h-7 gap-1 text-[11px]"
                  onClick={() => onChange('retrato_flip_h', !flipH)}
                >
                  <FlipHorizontal2Icon className="size-3.5" /> Inverter H
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={flipV ? 'default' : 'outline'}
                  className="h-7 gap-1 text-[11px]"
                  onClick={() => onChange('retrato_flip_v', !flipV)}
                >
                  <FlipVertical2Icon className="size-3.5" /> Inverter V
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 border-t pt-2">
                <Button
                  type="button"
                  size="sm"
                  variant={portraitStyle === 'moldura' ? 'secondary' : 'outline'}
                  className="h-7 text-[11px]"
                  onClick={() => onChange('estilo_retrato', 'moldura')}
                >
                  Com moldura
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={portraitStyle === 'livre' ? 'secondary' : 'outline'}
                  className="h-7 text-[11px]"
                  onClick={() => onChange('estilo_retrato', 'livre')}
                >
                  PNG recortado
                </Button>
              </div>

              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 w-full gap-1 text-[11px]"
                onClick={resetFraming}
              >
                <RotateCcwIcon className="size-3" /> Resetar enquadramento
              </Button>
            </PopoverContent>
          </Popover>
        )}

        {editable && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            className="h-7 gap-1 px-2 text-xs shadow"
            onClick={() => input.current?.click()}
          >
            {busy ? (
              <LoaderCircleIcon className="size-3.5 animate-spin" />
            ) : (
              <ImageIcon className="size-3.5" />
            )}
            {portrait ? 'Trocar' : 'Retrato'}
          </Button>
        )}

        {editable && portrait && (
          <Button
            type="button"
            size="icon"
            variant="secondary"
            aria-label="Remover retrato"
            className="size-7 shadow"
            onClick={() => void sheets.removePortrait(sheetId)}
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Seletor otimizado de miniatura para Vínculos, Relações, Equipamentos, Ataques e Rituais.
 * Converte qualquer PNG/JPEG/WebP automaticamente para WebP 160px (< 7 KB), preservando
 * transparência de ícones PNG recortados.
 */
export function MysteriumImagePicker({
  value,
  label = 'Imagem (opcional)',
  usedByOthers,
  onChange,
}: {
  value: string;
  /** Caracteres das fotos dos outros itens da ficha (ver `SHEET_IMAGES_MAX_CHARS`). */
  usedByOthers: number;
  label?: string | undefined;
  onChange: (next: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const safeSrc = isSafeDataImage(value) ? value : undefined;

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const embedded = await embedImage(processImage, file, MINI_IMAGE_LIMITS);
      if (usedByOthers + embedded.src.length > SHEET_IMAGES_MAX_CHARS) {
        throw new Error('Esta ficha já tem fotos demais. Remova a de outro item antes.');
      }
      onChange(embedded.src);
    } catch (error) {
      toast.error('Não foi possível usar a imagem', {
        description: error instanceof Error ? error.message : 'Use PNG, JPEG ou WebP.',
      });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        aria-label={`Escolher ${label}`}
        className="sr-only"
        onChange={(event) => void choose(event.target.files?.[0])}
      />
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file && file.type.startsWith('image/')) void choose(file);
        }}
        className="border-border bg-card/50 flex items-center gap-3 rounded-md border p-2"
      >
        {safeSrc ? (
          <img
            src={safeSrc}
            alt="Prévia"
            className="border-border bg-background size-14 shrink-0 rounded border object-cover"
          />
        ) : (
          <div className="border-border text-muted-foreground grid size-14 shrink-0 place-items-center rounded border border-dashed">
            <ImageIcon className="size-5 opacity-55" />
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              className="h-7 gap-1 px-2 text-xs"
              onClick={() => input.current?.click()}
            >
              {busy ? (
                <LoaderCircleIcon className="size-3.5 animate-spin" />
              ) : (
                <ImageIcon className="size-3.5" />
              )}
              {safeSrc ? 'Trocar imagem' : 'Escolher imagem'}
            </Button>
            {safeSrc && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-destructive hover:text-destructive h-7 gap-1 px-2 text-xs"
                onClick={() => onChange('')}
              >
                <Trash2Icon className="size-3.5" /> Remover
              </Button>
            )}
          </div>
          <p className="text-muted-foreground text-[11px]">
            {safeSrc
              ? `Otimizada em WebP (${approxKb(safeSrc)}) · sincroniza na sessão.`
              : 'Reduzida automaticamente para WebP leve (até 7 KB).'}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Miniatura clicável com lupa discreta (para cartões de vínculo, equipamento, arma ou ritual). */
export function MysteriumThumb({
  src,
  alt,
  variant = 'item',
  onZoom,
}: {
  src: string | undefined;
  alt: string;
  variant?: 'relation' | 'item' | undefined;
  onZoom?: ((src: string, title: string) => void) | undefined;
}) {
  const safe = isSafeDataImage(src) ? src : undefined;
  if (!safe) {
    if (variant !== 'relation') return null;
    return (
      <div aria-hidden className="m-vfoto-ph">
        ✣
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={`Ampliar imagem de ${alt}`}
      onClick={() => onZoom?.(safe, alt)}
      className={cn(
        'group/thumb relative shrink-0 overflow-hidden',
        variant === 'relation' ? 'm-vfoto' : 'm-itemfoto',
      )}
    >
      <img
        src={safe}
        alt={alt}
        className={cn(
          'size-full',
          variant === 'relation' ? 'object-cover object-top' : 'object-contain p-0.5',
        )}
      />
      <span
        aria-hidden
        className="absolute inset-0 grid place-items-center bg-black/45 text-white opacity-0 transition-opacity group-hover/thumb:opacity-100"
      >
        <ZoomInIcon className="size-4" />
      </span>
    </button>
  );
}

/** Lightbox simples em Grafite para ver a imagem de um vínculo/equipamento/ritual maior. */
export function MysteriumLightbox({
  image,
  onClose,
}: {
  image: { src: string; title: string } | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={image !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        {image && (
          <>
            <DialogHeader>
              <DialogTitle className="font-heading tracking-wide uppercase">
                {image.title}
              </DialogTitle>
            </DialogHeader>
            <div className="bg-background/60 border-border flex items-center justify-center rounded border p-4">
              <img
                src={image.src}
                alt={image.title}
                className="max-h-72 max-w-full rounded object-contain"
              />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
