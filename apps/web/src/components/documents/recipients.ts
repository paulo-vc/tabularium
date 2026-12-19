import type { StoredDocument } from '@tabula/domain';

export interface Recipient {
  userId: string;
  name: string;
  /** Está na mesa agora: o documento abre na tela. */
  online: boolean;
}

const names = new Intl.ListFormat('pt-BR');

/** Quem vê o documento: "Todos", "Ana e Bruno", "4 jogadores". */
export function audienceText(
  { audience }: Pick<StoredDocument, 'audience'>,
  recipients: readonly Recipient[],
): string {
  if (audience === 'todos') return 'Todos';
  if (!Array.isArray(audience) || audience.length === 0) return 'Rascunho';
  const known = audience.flatMap(
    (id) => recipients.find((recipient) => recipient.userId === id)?.name ?? [],
  );
  if (known.length === audience.length && known.length <= 3) return names.format(known);
  return audience.length === 1 ? '1 jogador' : `${audience.length} jogadores`;
}

/** O que acontece ao mandar: abre na tela de quem está na mesa; os outros recebem ao entrar. */
export function sentText(target: 'todos' | string, recipients: readonly Recipient[]): string {
  const to = recipients.filter(({ userId }) => target === 'todos' || userId === target);
  const online = to.filter((recipient) => recipient.online);
  if (online.length === 0) {
    return to.length === 1
      ? `${to[0]?.name} recebe quando entrar na sessão.`
      : 'Os jogadores recebem quando entrarem na sessão.';
  }
  const opened = `Aberto na tela de ${names.format(online.map(({ name }) => name))}.`;
  return online.length === to.length
    ? opened
    : `${opened} Os outros recebem quando entrarem na sessão.`;
}
