import { lazy, Suspense, type ComponentProps } from 'react';
import { Opening } from '../Opening';

/** A folha traz as épocas, as criaturas e as regras: só quem joga isto a baixa. */
const Sheet = lazy(async () => ({
  default: (await import('./ChamadoDeCthulhuSheet')).ChamadoDeCthulhuSheet,
}));
const Table = lazy(async () => ({
  default: (await import('./ChamadoDeCthulhuTable')).ChamadoDeCthulhuTable,
}));

export const ChamadoDeCthulhuSheet = (props: ComponentProps<typeof Sheet>) => (
  <Suspense fallback={<Opening />}>
    <Sheet {...props} />
  </Suspense>
);
export const ChamadoDeCthulhuTable = (props: ComponentProps<typeof Table>) => (
  <Suspense fallback={<Opening />}>
    <Table {...props} />
  </Suspense>
);
