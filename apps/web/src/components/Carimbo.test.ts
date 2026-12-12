import { describe, expect, it } from 'vitest';
import { isGrave } from './Carimbo';

describe('carimbo de estado grave', () => {
  it('reconhece os estados que tiram o personagem de jogo', () => {
    expect(isGrave('Morrendo')).toBe(true);
    expect(isGrave('Inconsciente')).toBe(true);
    expect(isGrave(' enlouquecendo ')).toBe(true);
  });

  it('deixa as outras condições como etiqueta', () => {
    expect(isGrave('Caído')).toBe(false);
    expect(isGrave('Envenenado')).toBe(false);
    expect(isGrave('Concentração')).toBe(false);
  });
});
