import { lazy, Suspense, type ComponentProps } from 'react';
import { Opening } from '../Opening';

/** A folha traz as Ameaças, os desenhos e as regras: só quem joga isto a baixa. */
const Sheet = lazy(async () => ({
  default: (await import('./OblivioSheet')).OblivioSheet,
}));
const Table = lazy(async () => ({
  default: (await import('./OblivioTable')).OblivioTable,
}));

export const OblivioSheet = (props: ComponentProps<typeof Sheet>) => (
  <Suspense fallback={<Opening />}>
    <Sheet {...props} />
  </Suspense>
);
export const OblivioTable = (props: ComponentProps<typeof Table>) => (
  <Suspense fallback={<Opening />}>
    <Table {...props} />
  </Suspense>
);
