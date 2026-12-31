import { lazy, Suspense, type ComponentProps } from 'react';

/** A folha é grande: só quem joga Pathfinder a baixa. */
const Sheet = lazy(async () => ({ default: (await import('./PathfinderSheet')).PathfinderSheet }));

export const PathfinderSheet = (props: ComponentProps<typeof Sheet>) => (
  <Suspense
    fallback={
      <p role="status" className="text-muted-foreground p-6 text-center">
        Abrindo…
      </p>
    }
  >
    <Sheet {...props} />
  </Suspense>
);
