import { createContext, useContext, useLayoutEffect } from 'react';

/** Onde a navegação do app abre espaço para o menu da página aberta (ex.: a campanha). */
export interface SectionSlot {
  /** O lugar do menu: no trilho lateral ou na barra inferior. */
  element: HTMLElement | null;
  layout: 'trilho' | 'barra';
  /** Troca os destinos do app pelo menu da página. @returns como desfazer. */
  claim: () => () => void;
}

export const SectionSlotContext = createContext<SectionSlot | null>(null);

/** Ocupa a navegação do app com o menu desta página enquanto ela estiver aberta. */
export function useSectionSlot(): SectionSlot {
  const slot = useContext(SectionSlotContext);
  if (!slot) throw new Error('useSectionSlot precisa estar dentro de AppShell');
  const { claim } = slot;
  useLayoutEffect(() => claim(), [claim]);
  return slot;
}
