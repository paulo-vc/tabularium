import type { Portrait } from '@tabula/domain';
import { cn } from '@/lib/utils';

/** O retrato no hexágono da marca; sem retrato, a inicial na cor do sistema. */
export function HexPortrait({
  name,
  portrait,
  className,
}: {
  name: string;
  portrait: Portrait | undefined;
  /** Tamanho da caixa e da letra. */
  className?: string;
}) {
  const base = cn('selo-hex block shrink-0', className);
  if (portrait) {
    return <img src={portrait.src} alt="" className={cn(base, 'object-cover object-top')} />;
  }
  return (
    <span
      aria-hidden
      className={cn(
        base,
        'font-heading text-card grid place-items-center bg-(--sistema,var(--traco)) leading-none font-bold',
      )}
    >
      {(name.trim()[0] ?? '?').toLocaleUpperCase('pt-BR')}
    </span>
  );
}
