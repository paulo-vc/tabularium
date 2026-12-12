/**
 * A marca do Tabularium (v2): um hexágono com a face de um d20 dentro, em traço, na cor do
 * texto. Substitui o astrolábio dourado do cabeçalho.
 */
export function Marca({ className }: { className?: string }) {
  return (
    <svg viewBox="-14 -14 28 28" aria-hidden className={className}>
      <polygon
        points="0,-12 10.4,-6 10.4,6 0,12 -10.4,6 -10.4,-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="0,-5 4.6,3 -4.6,3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
