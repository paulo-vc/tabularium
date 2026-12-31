import { useEffect, useState } from 'react';
import { useServices } from '@/app/services-context';
import { useTableRoll } from '../use-table-roll';
import { flushKit, openKit, type Kit } from './kit';

/** Abre a ficha para este dono. `null` enquanto carrega. */
export function useKit(owner: string): Kit | null {
  const { device } = useServices();
  const [opened, setOpened] = useState<{ owner: string; kit: Kit } | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  useEffect(() => {
    let current = true;
    openKit(device, owner).then(
      (kit) => current && setOpened({ owner, kit }),
      (error: unknown) => current && setFailure(error),
    );
    return () => {
      current = false;
      // A ficha guarda a última mudança ao sair; isto roda depois dela.
      queueMicrotask(() => void flushKit(device));
    };
  }, [device, owner]);
  // Quem mostra o erro é a página, como em qualquer parte do app que não carregou.
  if (failure) throw failure;
  return opened?.owner === owner ? opened.kit : null;
}

/** Liga as rolagens da folha ao registro da mesa. */
export function useTableRolls(kit: Kit | null, options: Parameters<typeof useTableRoll>[0]) {
  const roll = useTableRoll(options);
  useEffect(() => {
    if (!kit) return;
    kit.ligaMesa(roll);
    return () => kit.ligaMesa(null);
  }, [kit, roll]);
}
