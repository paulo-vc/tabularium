import { lazyCover } from '../use-lazy-cover';
import { OBLIVIO_TEMPLATE_ID } from './template-id';

export const useOblivioCover = lazyCover(
  OBLIVIO_TEMPLATE_ID,
  async () => (await import('@tabula/oblivio/capa')).capaDe,
);
