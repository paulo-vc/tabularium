import { lazy, Suspense, type ComponentProps } from 'react';

/** Só o Mestre que abre a parte Monstros baixa a área e os geradores. */
const Area = lazy(async () => ({ default: (await import('./MonsterArea')).MonsterArea }));

export const MonsterArea = (props: ComponentProps<typeof Area>) => (
  <Suspense
    fallback={
      <p role="status" className="text-muted-foreground p-6 text-center">
        Abrindo…
      </p>
    }
  >
    <Area {...props} />
  </Suspense>
);
