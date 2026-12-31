import { lazy, Suspense, type ComponentProps } from 'react';
import { Opening } from '../Opening';

/** A folha traz as épocas, as criaturas e as regras: só quem joga isto a baixa. */
const Sheet = lazy(async () => ({
  default: (await import('./DeltaVerdeSheet')).DeltaVerdeSheet,
}));
const Table = lazy(async () => ({
  default: (await import('./DeltaVerdeTable')).DeltaVerdeTable,
}));

export const DeltaVerdeSheet = (props: ComponentProps<typeof Sheet>) => (
  <Suspense fallback={<Opening />}>
    <Sheet {...props} />
  </Suspense>
);
export const DeltaVerdeTable = (props: ComponentProps<typeof Table>) => (
  <Suspense fallback={<Opening />}>
    <Table {...props} />
  </Suspense>
);
