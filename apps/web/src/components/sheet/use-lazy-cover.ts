import type { CharacterSheet } from '@tabula/domain';
import { useEffect, useMemo, useState } from 'react';
import { savedSheet } from './saved-sheet';

type Read<T> = (saved: string) => T;

/**
 * O visual que a pessoa escolheu na folha, para o cartão dela. O leitor só é baixado se houver uma
 * ficha do sistema dele.
 */
export function lazyCover<T>(templateId: string, load: () => Promise<Read<T>>) {
  let read: Read<T> | undefined;
  return function useCover(sheet: Pick<CharacterSheet, 'templateRef' | 'values'>): T | null {
    const mine = sheet.templateRef.id === templateId;
    const [ready, setReady] = useState<Read<T> | undefined>(() => read);
    useEffect(() => {
      if (!mine || ready) return;
      let current = true;
      load().then(
        (loaded) => {
          read = loaded;
          if (current) setReady(() => loaded);
        },
        // Sem ela, o cartão continua o comum.
        (error: unknown) => console.error('A capa da ficha não carregou', error),
      );
      return () => {
        current = false;
      };
    }, [mine, ready]);
    const { values } = sheet;
    return useMemo(() => (mine && ready ? ready(savedSheet(values)) : null), [mine, ready, values]);
  };
}
