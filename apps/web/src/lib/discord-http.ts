import { err, ok, type DiscordMessage, type Issue, type Result } from '@tabula/domain';

/** Manda uma mensagem a um webhook (injetável: nos testes, um que só anota). */
export type WebhookSender = (url: string, message: DiscordMessage) => Promise<Result<void, Issue>>;

const TIMEOUT_MS = 10_000;

const failure = (message: string): Result<never, Issue> =>
  err({ code: 'discord', path: [], message });

export const sendToDiscord: WebhookSender = async (url, message) => {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return failure('O Discord não respondeu. Confira a internet e tente de novo.');
  }
  if (response.ok) return ok(undefined);
  if ([401, 403, 404].includes(response.status)) {
    return failure('Este webhook não existe mais. Copie o endereço de novo no Discord.');
  }
  if (response.status === 429) {
    return failure('O Discord pediu para esperar. Tente de novo em um minuto.');
  }
  return failure(`O Discord recusou a mensagem (erro ${response.status}).`);
};
