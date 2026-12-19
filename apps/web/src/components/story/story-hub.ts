import type { CodexPage } from '@tabula/domain';
import { createContext, useContext } from 'react';

/** Uma página que as notas podem citar: outra nota, ou algo do sistema e do bestiário. */
export interface LibraryPage extends CodexPage {
  from: 'nota' | 'codice' | 'bestiario';
}

/** O que as partes da história dividem entre si. */
export interface StoryHub {
  /** As notas primeiro: um título repetido leva à nota. */
  pages: readonly LibraryPage[];
  tags: readonly string[];
  /** Abre uma página do códice ou uma criatura por cima da nota. */
  consult: (page: LibraryPage) => void;
  /** Mostra as notas com esta tag, em Escrever. */
  searchTag: (tag: string) => void;
}

export const StoryHubContext = createContext<StoryHub | null>(null);

export function useStoryHub(): StoryHub {
  const hub = useContext(StoryHubContext);
  if (!hub) throw new Error('useStoryHub precisa estar dentro de CampaignStory');
  return hub;
}
