import { createContext, useContext, useLayoutEffect } from 'react';

/** Onde a navegação do app abre espaço para o menu da página aberta (ex.: a campanha). */
export interface SectionSlot {
  /** O lugar do menu: uma coluna ao lado do trilho ou a barra inferior. */
  element: HTMLElement | null;
  layout: 'coluna' | 'barra';
  /** Mostra o lugar do menu. @returns como desfazer. */
  claim: () => () => void;
}

export const SectionSlotContext = createContext<SectionSlot | null>(null);

/** Abre o menu desta página na navegação do app enquanto ela estiver aberta. */
export function useSectionSlot(): SectionSlot {
  const slot = useContext(SectionSlotContext);
  if (!slot) throw new Error('useSectionSlot precisa estar dentro de AppShell');
  const { claim } = slot;
  useLayoutEffect(() => claim(), [claim]);
  return slot;
}
