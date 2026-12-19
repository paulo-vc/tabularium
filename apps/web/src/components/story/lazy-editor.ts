import { lazy } from 'react';

const load = () => import('./editor/StoryEditor');

/** O editor das notas é pesado, e só quem abre uma precisa dele. */
export const LazyStoryEditor = lazy(load);

/** Traz o editor antes de alguém abrir uma nota, para não esperar por ele com o texto na cabeça. */
export const preloadStoryEditor = () => void load();
