import { lazy, Suspense, type ComponentProps } from 'react';

/** A folha traz os desenhos e a loja inteira: só quem joga Sacramento a baixa. */
const Sheet = lazy(async () => ({ default: (await import('./SacramentoSheet')).SacramentoSheet }));
const Monsters = lazy(async () => ({ default: (await import('./Monsters')).SacramentoMonsters }));

const Duel = lazy(async () => ({ default: (await import('./DuelTable')).DuelTable }));

const Band = lazy(async () => ({ default: (await import('./BandTable')).BandTable }));

const Opening = () => (
  <p role="status" className="text-muted-foreground p-6 text-center">
    Abrindo…
  </p>
);
export const SacramentoSheet = (props: ComponentProps<typeof Sheet>) => (
  <Suspense fallback={<Opening />}>
    <Sheet {...props} />
  </Suspense>
);
export const SacramentoMonsters = (props: ComponentProps<typeof Monsters>) => (
  <Suspense fallback={<Opening />}>
    <Monsters {...props} />
  </Suspense>
);
export const SacramentoDuel = (props: ComponentProps<typeof Duel>) => (
  <Suspense fallback={<Opening />}>
    <Duel {...props} />
  </Suspense>
);
export const SacramentoBand = (props: ComponentProps<typeof Band>) => (
  <Suspense fallback={<Opening />}>
    <Band {...props} />
  </Suspense>
);
