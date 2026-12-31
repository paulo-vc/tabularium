import { useCallback } from 'react';
import { useServices } from '@/app/services-context';

/** Uma rolagem que a folha já fez e mostrou. */
export interface DoneRoll {
  titulo: string;
  /** Os dados que contaram, e o que caiu em cada um. */
  dados: readonly { faces: number; valor: number }[];
  soma: number;
}

/** Leva as rolagens da folha para o registro da mesa. As do Mestre vão em segredo. */
export function useTableRoll({
  prefix = '',
  campaignId,
  secret = false,
}: {
  prefix?: string;
  campaignId?: string | undefined;
  secret?: boolean;
}) {
  const { session } = useServices();
  return useCallback(
    ({ titulo, dados, soma }: DoneRoll) => {
      const dice = dados.map(({ faces }) => `1d${faces}`).join('+');
      const rest = soma ? `${soma > 0 ? '+' : '-'}${Math.abs(soma)}` : '';
      void session.roll({
        label: prefix + titulo,
        expression: dice + rest || '0',
        rolled: dados.map(({ valor }) => valor),
        ...(campaignId !== undefined && { campaignId }),
        secret,
      });
    },
    [session, prefix, campaignId, secret],
  );
}
