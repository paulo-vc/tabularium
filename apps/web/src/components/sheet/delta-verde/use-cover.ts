import { lazyCover } from '../use-lazy-cover';
import { DELTA_VERDE_TEMPLATE_ID } from './template-id';

export const useDeltaVerdeCover = lazyCover(
  DELTA_VERDE_TEMPLATE_ID,
  async () => (await import('@tabula/delta-verde/capa')).capaDe,
);
