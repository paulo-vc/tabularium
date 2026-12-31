import { lazyCover } from '../use-lazy-cover';
import { SEGUNDA_ORDEM_TEMPLATE_ID } from './template-id';

export const useSegundaOrdemCover = lazyCover(
  SEGUNDA_ORDEM_TEMPLATE_ID,
  async () => (await import('@tabula/segunda-ordem/capa')).capaDe,
);
