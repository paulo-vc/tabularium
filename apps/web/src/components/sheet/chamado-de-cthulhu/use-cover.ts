import { lazyCover } from '../use-lazy-cover';
import { CTHULHU_TEMPLATE_ID } from './template-id';

export const useCthulhuCover = lazyCover(
  CTHULHU_TEMPLATE_ID,
  async () => (await import('@tabula/chamado-de-cthulhu/capa')).capaDe,
);
