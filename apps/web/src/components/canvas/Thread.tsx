import { ScissorsIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { threadPath, type Point } from '@/lib/canvas-view';
import { cn } from '@/lib/utils';

export interface BoardCard {
  id: string;
  title: string;
  spot: Point;
}

/** O que liga dois cartões: um `fio`, ou o que o `texto` de um já diz do outro. */
export interface BoardLink {
  from: string;
  to: string;
  label?: string | undefined;
  kind: 'fio' | 'texto';
}

/** Um fio entre dois cartões ou, pontilhada, uma ligação que já está no texto. */
export function Thread({
  link,
  from,
  to,
  selected,
  onSelect,
}: {
  link: BoardLink;
  from: BoardCard | undefined;
  to: BoardCard | undefined;
  selected: boolean;
  onSelect: () => void;
}) {
  if (!from || !to) return null;
  const { path } = threadPath(from.spot, to.spot);
  if (link.kind === 'texto') return <path d={path} className="canvas-citacao" />;
  return (
    <g
      data-fixo
      role="button"
      tabIndex={0}
      aria-label={`Fio entre ${from.title} e ${to.title}`}
      className="canvas-fio-alvo"
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onSelect();
      }}
    >
      {/* Faixa larga e invisível: o fio é fino demais para acertar com o dedo. */}
      <path d={path} fill="none" stroke="transparent" strokeWidth={16} pointerEvents="stroke" />
      <path d={path} className={cn('canvas-fio', selected && 'canvas-fio-aberto')} />
    </g>
  );
}

/** O que está escrito no fio, e o botão de cortá-lo. */
export function ThreadEditor({
  link,
  from,
  to,
  zoom,
  onSave,
  onCut,
  onClose,
}: {
  link: BoardLink;
  from: BoardCard | undefined;
  to: BoardCard | undefined;
  zoom: number;
  onSave: (label: string) => void;
  onCut: () => void;
  onClose: () => void;
}) {
  const [label, setLabel] = useState(link.label ?? '');
  if (!from || !to) return null;
  const { middle } = threadPath(from.spot, to.spot);
  const save = () => {
    if (label.trim() !== (link.label ?? '')) onSave(label);
  };
  return (
    <div
      data-fixo
      className="bg-popover text-popover-foreground absolute z-20 flex w-64 cursor-default items-center gap-1 rounded-md border p-1.5 shadow-lg"
      // O tamanho na tela não muda com a ampliação.
      style={{
        left: middle.x,
        top: middle.y,
        transform: `scale(${1 / zoom}) translate(-50%, -50%)`,
        transformOrigin: '0 0',
      }}
    >
      <Input
        autoFocus
        aria-label="O que liga os dois"
        placeholder="O que liga os dois?"
        value={label}
        maxLength={60}
        className="h-8"
        onChange={(event) => setLabel(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          save();
          onClose();
        }}
      />
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Cortar o fio"
        title="Cortar o fio"
        onClick={onCut}
      >
        <ScissorsIcon />
      </Button>
    </div>
  );
}
