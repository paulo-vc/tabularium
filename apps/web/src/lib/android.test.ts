import { describe, expect, it } from 'vitest';
import { saveOnAndroid } from './android';

/** O lado do Android, de mentira: junta as partes e responde como o seletor de arquivos. */
function bridge(answer: boolean) {
  const parts: string[] = [];
  return {
    parts,
    saveStart: () => {},
    savePart: (base64: string) => {
      parts.push(base64);
    },
    saveEnd: () => window.tabulariumSaved?.(answer),
    print: () => {},
  };
}

const text = (parts: readonly string[]) =>
  new TextDecoder().decode(
    Uint8Array.from(parts.map((part) => atob(part)).join(''), (letter) => letter.charCodeAt(0)),
  );

describe('salvar um arquivo no Android', () => {
  it('manda o arquivo em partes que, juntas, dão o mesmo conteúdo', async () => {
    const content = 'Lídia ⚔ '.repeat(80_000);
    const android = bridge(true);
    expect(await saveOnAndroid(android, 'copia.json', new Blob([content]))).toBe(true);
    expect(android.parts.length).toBeGreaterThan(1);
    expect(text(android.parts)).toBe(content);
  });

  it('diz que não salvou quando a pessoa desiste', async () => {
    expect(await saveOnAndroid(bridge(false), 'copia.json', new Blob(['{}']))).toBe(false);
  });
});
