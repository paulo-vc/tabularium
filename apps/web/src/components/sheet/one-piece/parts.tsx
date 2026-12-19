import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { SeaChart } from './OnePieceArt';
import './one-piece.css';

export function Section({
  title,
  aside,
  className,
  action,
  onAction,
  children,
}: {
  title: string;
  aside?: ReactNode;
  className?: string;
  /** O que o botão do título faz (ex.: "Editar perícias"); a primeira palavra fica à vista. */
  action?: string | undefined;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <section className={className} aria-label={title}>
      <div className="op-cabeca">
        <h2 className="op-titulo">{title}</h2>
        {aside && <span className="op-mudo">{aside}</span>}
        {action && (
          <button type="button" className="op-link" aria-label={action} onClick={onAction}>
            {action.split(' ')[0]}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

/** O X de proficiência, ou um ponto sem ela. */
export function Mark({ on }: { on: boolean }) {
  return <i aria-hidden className={cn('op-x', on && 'op-x-sim')} />;
}

/** A folha, sempre escura: dentro dela valem as cores do tema escuro. */
export function Folio({
  theme,
  role,
  children,
}: {
  theme: string;
  role?: string;
  children: ReactNode;
}) {
  return (
    <div className="op-palco">
      <div className="dark op-cores op-folha" data-tema={theme} role={role}>
        <SeaChart />
        <div className="op-conteudo">{children}</div>
      </div>
    </div>
  );
}
