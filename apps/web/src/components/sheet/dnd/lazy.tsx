import { lazy, Suspense, type ComponentProps } from 'react';

/** A folha traz o livro inteiro (magias, itens, criaturas): só quem joga D&D a baixa. */
const Sheet = lazy(async () => ({ default: (await import('./DndSheet')).DndSheet }));
const Monsters = lazy(async () => ({ default: (await import('./Monsters')).DndMonsters }));

const Opening = () => (
  <p role="status" className="text-muted-foreground p-6 text-center">
    Abrindo…
  </p>
);
export const DndSheet = (props: ComponentProps<typeof Sheet>) => (
  <Suspense fallback={<Opening />}>
    <Sheet {...props} />
  </Suspense>
);
export const DndMonsters = (props: ComponentProps<typeof Monsters>) => (
  <Suspense fallback={<Opening />}>
    <Monsters {...props} />
  </Suspense>
);
