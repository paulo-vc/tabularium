import { lazy, Suspense, type ComponentProps } from 'react';
import { Opening } from '../Opening';

/** A folha traz os desenhos, as criaturas e as regras: só quem joga Segunda Ordem a baixa. */
const Sheet = lazy(async () => ({
  default: (await import('./SegundaOrdemSheet')).SegundaOrdemSheet,
}));
const Table = lazy(async () => ({
  default: (await import('./SegundaOrdemTable')).SegundaOrdemTable,
}));

export const SegundaOrdemSheet = (props: ComponentProps<typeof Sheet>) => (
  <Suspense fallback={<Opening />}>
    <Sheet {...props} />
  </Suspense>
);
export const SegundaOrdemTable = (props: ComponentProps<typeof Table>) => (
  <Suspense fallback={<Opening />}>
    <Table {...props} />
  </Suspense>
);
