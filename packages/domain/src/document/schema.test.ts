import { describe, expect, it } from 'vitest';
import {
  addDocumentRecipient,
  changedSinceSent,
  documentsForPlayer,
  formatConversation,
  parseConversation,
  toSharedDocument,
  type StoredDocument,
} from './schema';

const doc = (changes: Partial<StoredDocument> = {}): StoredDocument => ({
  id: 'd1',
  template: 'carta',
  title: 'A carta',
  body: 'Venha logo.',
  origin: 'mestre',
  audience: 'ninguem',
  createdAt: 1,
  updatedAt: 1,
  ...changes,
});

describe('quem vê o documento', () => {
  it('soma os destinos, e "todos" vale para sempre', () => {
    expect(addDocumentRecipient('ninguem', 'ana')).toEqual(['ana']);
    expect(addDocumentRecipient(['ana'], 'bruno')).toEqual(['ana', 'bruno']);
    expect(addDocumentRecipient(['ana'], 'ana')).toEqual(['ana']);
    expect(addDocumentRecipient(['ana'], 'todos')).toBe('todos');
    expect(addDocumentRecipient('todos', 'ana')).toBe('todos');
  });

  it('os jogadores veem a versão mandada, não o que o Mestre escreve depois', () => {
    const sent = { template: 'carta', title: 'A carta', body: 'Venha logo.' } as const;
    const edited = doc({
      audience: ['ana'],
      body: 'Venha logo. O barão é o culpado.',
      updatedAt: 9,
      sentAt: 5,
      sent,
    });
    expect(changedSinceSent(edited)).toBe(true);
    expect(toSharedDocument(edited)).toEqual({ ...sent, id: 'd1', createdAt: 1, updatedAt: 5 });
    expect(documentsForPlayer([edited], 'ana')).toHaveLength(1);
    expect(documentsForPlayer([edited], 'bruno')).toEqual([]);

    expect(changedSinceSent(doc({ audience: 'todos', sent }))).toBe(false);
    expect(changedSinceSent(doc({ sent: { ...sent, body: 'Outra' } }))).toBe(false);
  });
});

describe('conversa de celular', () => {
  it('uma mensagem por linha, com ">" nas de quem tem o aparelho', () => {
    const body = 'Você ouviu o rádio?\n\n> Quem é você?\n>Responde\nNão volte lá.';
    const messages = [
      { text: 'Você ouviu o rádio?', mine: false },
      { text: 'Quem é você?', mine: true },
      { text: 'Responde', mine: true },
      { text: 'Não volte lá.', mine: false },
    ];
    expect(parseConversation(body)).toEqual(messages);
    expect(parseConversation(formatConversation(messages))).toEqual(messages);
  });

  it('um texto comum fica todo do lado do contato', () => {
    expect(parseConversation('Um. Dois. Três.')).toEqual([
      { text: 'Um. Dois. Três.', mine: false },
    ]);
    expect(
      formatConversation([
        { text: ' > oi\n tudo? ', mine: false },
        { text: ' ', mine: true },
      ]),
    ).toBe('oi tudo?');
  });
});
