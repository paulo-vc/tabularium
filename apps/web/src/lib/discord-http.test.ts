import { startedMessage } from '@tabula/domain';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendToDiscord } from './discord-http';

const URL = 'https://discord.com/api/webhooks/123/abc';
const answer = (response: Promise<Response>) =>
  vi.spyOn(globalThis, 'fetch').mockReturnValue(response);

afterEach(() => vi.restoreAllMocks());

describe('envio ao Discord', () => {
  it('manda só a mensagem, sem cookies nem a página de origem', async () => {
    const fetch = answer(Promise.resolve(new Response(null, { status: 204 })));
    const message = startedMessage('Brumal');
    expect((await sendToDiscord(URL, message)).ok).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(message),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      }),
    );
  });

  it.each([
    [404, 'não existe mais'],
    [429, 'pediu para esperar'],
    [500, 'erro 500'],
  ])('explica a recusa %i', async (status, text) => {
    answer(Promise.resolve(new Response('{}', { status })));
    const result = await sendToDiscord(URL, startedMessage('Brumal'));
    expect(result).toMatchObject({ ok: false, error: { message: expect.stringContaining(text) } });
  });

  it('sem internet, diz o que conferir', async () => {
    answer(Promise.reject(new TypeError('Failed to fetch')));
    const result = await sendToDiscord(URL, startedMessage('Brumal'));
    expect(result).toMatchObject({
      ok: false,
      error: { message: expect.stringContaining('Confira a internet') },
    });
  });
});
