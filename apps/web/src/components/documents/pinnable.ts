import type { StoredDocument } from '@tabula/domain';

/** O documento como cartão do mural: só o que se lê, sem a quem ele foi mandado. */
export const pinnable = ({ id, template, title, body, meta }: StoredDocument) => ({
  kind: 'documento' as const,
  title,
  source: id,
  document: { template, title, body, ...(meta ? { meta } : {}) },
});
