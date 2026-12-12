import { cn } from '@/lib/utils';

/**
 * O astrolábio, a assinatura do Tabularium: anéis de latão com escala em volta de um d20. É o
 * logo e o fundo da bandeja de dados. Com `spinning`, os anéis giram em sentidos opostos e
 * param (some com "reduzir movimento"; ver `.astrolabio-gira` em `index.css`). Desenha na cor
 * do texto (`currentColor`).
 */
export function Astrolabe({ className, spinning }: { className?: string; spinning?: boolean }) {
  return (
    <svg
      viewBox="-60 -60 120 120"
      aria-hidden
      className={cn(spinning && 'astrolabio-gira', className)}
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
    >
      <circle r="56" strokeWidth="3" />
      <g className="astrolabio-anel-externo">
        <circle r="48" strokeWidth="9" strokeDasharray="1.2 5.1" />
        <line x1="0" y1="-58" x2="0" y2="-40" strokeWidth="3" />
      </g>
      <g className="astrolabio-anel-interno">
        <circle r="38" strokeWidth="1.5" strokeDasharray="3 4" opacity="0.6" />
      </g>
      <polygon points="0,-27 23.4,-13.5 23.4,13.5 0,27 -23.4,13.5 -23.4,-13.5" strokeWidth="4.5" />
      <polygon points="0,-13 11.5,7 -11.5,7" strokeWidth="3" />
      <path
        d="M0,-27 L0,-13 M23.4,-13.5 L0,-13 M-23.4,-13.5 L0,-13 M23.4,13.5 L11.5,7 M-23.4,13.5 L-11.5,7 M0,27 L11.5,7 M0,27 L-11.5,7"
        strokeWidth="2"
      />
    </svg>
  );
}
