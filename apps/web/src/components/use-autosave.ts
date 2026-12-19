import { useEffect, useRef } from 'react';

/** Pausa na digitação até gravar. */
const SAVE_DELAY = 400;

/**
 * Grava sozinho o que se digita: numa pausa, ao sair do campo (`flush`), ao fechar e quando o app
 * sai da tela. `hold` guarda sem marcar hora; `later` grava na próxima pausa.
 */
export function useAutosave<T extends object>(save: (changes: Partial<T>) => Promise<void>) {
  const unsaved = useRef<Partial<T>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const write = useRef(async () => {});
  useEffect(() => {
    write.current = async () => {
      clearTimeout(timer.current);
      const changes = unsaved.current;
      unsaved.current = {};
      if (Object.keys(changes).length > 0) await save(changes);
    };
  });
  useEffect(() => {
    const now = () => void write.current();
    document.addEventListener('visibilitychange', now);
    return () => {
      document.removeEventListener('visibilitychange', now);
      now();
    };
  }, []);

  const hold = (changes: Partial<T>) => {
    unsaved.current = { ...unsaved.current, ...changes };
  };
  return {
    hold,
    later: (changes: Partial<T>) => {
      hold(changes);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void write.current(), SAVE_DELAY);
    },
    /** Grava já; a promessa termina quando gravou. */
    flush: () => write.current(),
  };
}
