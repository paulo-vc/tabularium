import { leCriado, leMesa, type Criado, type Mesa } from '@tabula/chamado-de-cthulhu';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useServices } from '@/app/services-context';
import { KEPT_PREFIX, MADE_KEY } from './kept-key';

const WRITE_DELAY_MS = 250;

/** Algo guardado neste aparelho para a folha. `undefined` enquanto carrega. */
function useKept<T>(key: string, read: (saved: unknown) => T) {
  const { device } = useServices();
  const [held, setHeld] = useState<{ key: string; value: T }>();
  const waiting = useRef<{ key: string; value: T } | null>(null);
  const flush = useCallback(() => {
    const next = waiting.current;
    waiting.current = null;
    if (!next) return;
    device
      .setKept(next.key, JSON.stringify(next.value))
      .catch((error: unknown) => console.error('Falha ao guardar o que foi criado', error));
  }, [device]);
  useEffect(() => {
    let current = true;
    const open = (saved: string | undefined) => {
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(saved ?? 'null');
      } catch {
        // Estragado: começa vazio.
      }
      if (current) setHeld({ key, value: read(parsed) });
    };
    device.listKept(key).then(
      (all) => open(all.find(([name]) => name === key)?.[1]),
      (error: unknown) => {
        console.error('Falha ao abrir o que foi criado', error);
        open(undefined);
      },
    );
    return () => {
      current = false;
      flush();
    };
  }, [device, key, read, flush]);
  const save = useCallback(
    (value: T) => {
      setHeld({ key, value });
      if (!waiting.current) setTimeout(flush, WRITE_DELAY_MS);
      waiting.current = { key, value };
    },
    [key, flush],
  );
  return [held?.key === key ? held.value : undefined, save] as const;
}

/** O que a pessoa criou: épocas, ocupações, perícias, criaturas e temas. */
export const useMade = () => useKept<Criado>(MADE_KEY, leCriado);
/** A mesa do Guardião de uma campanha. */
export const useKeeperTable = (campaignId: string) =>
  useKept<Mesa>(`${KEPT_PREFIX}mesa/${campaignId}`, leMesa);
