import { describe, expect, it } from 'vitest';
import { normalizeRelayUrl } from './ws-relay-transport';

describe('normalizeRelayUrl', () => {
  it('aceita wss://, https:// e domínio sem esquema', () => {
    expect(normalizeRelayUrl('wss://tabularium.deno.dev/')).toBe('wss://tabularium.deno.dev');
    expect(normalizeRelayUrl('https://tabularium.deno.dev///')).toBe('wss://tabularium.deno.dev');
    expect(normalizeRelayUrl('tabularium.deno.dev')).toBe('wss://tabularium.deno.dev');
    expect(normalizeRelayUrl('http://localhost:8000/')).toBe('ws://localhost:8000');
  });

  it('rejeita vazio ou protocolo inválido', () => {
    expect(normalizeRelayUrl('')).toBeNull();
    expect(normalizeRelayUrl('   ')).toBeNull();
    expect(normalizeRelayUrl('ftp://exemplo.com')).toBeNull();
  });
});
