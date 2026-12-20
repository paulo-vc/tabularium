import { describe, expect, it } from 'vitest';
import { createRelayCrypto, RelayFrameAssembler, splitRelayFrames } from './relay-crypto';

describe('createRelayCrypto', () => {
  it('cifra e decifra payloads com o mesmo segredo e rejeita segredo diferente', async () => {
    const a = await createRelayCrypto('camp-1', 'segredo-mesa');
    const b = await createRelayCrypto('camp-1', 'segredo-mesa');
    const other = await createRelayCrypto('camp-1', 'outro-segredo');

    expect(a.topic).toBe(b.topic);
    expect(a.topic).not.toBe(other.topic);

    const plain = new Uint8Array([1, 2, 3, 42, 255]);
    const cipher = await a.encrypt(plain);
    expect(await b.decrypt(cipher)).toEqual(plain);
    expect(await other.decrypt(cipher)).toBeNull();
  });

  it('rejeita ciphertext adulterado', async () => {
    const crypto = await createRelayCrypto('camp-2', 'chave');
    const cipher = await crypto.encrypt(new Uint8Array([9, 8, 7]));
    const tampered = cipher.slice(0, -2) + (cipher.endsWith('AA') ? 'BB' : 'AA');
    expect(await crypto.decrypt(tampered)).toBeNull();
  });
});

describe('splitRelayFrames e RelayFrameAssembler', () => {
  it('remonta payload grande fora de ordem e ignora duplicatas', () => {
    const data = new Uint8Array(70_000);
    for (let i = 0; i < data.length; i++) data[i] = i % 251;

    const frames = splitRelayFrames('msg-1', data);
    expect(frames.length).toBeGreaterThan(2);

    const assembler = new RelayFrameAssembler();
    // Chegam fora de ordem + duplicado
    expect(assembler.add(frames[2] as (typeof frames)[number])).toBeNull();
    expect(assembler.add(frames[0] as (typeof frames)[number])).toBeNull();
    expect(assembler.add(frames[0] as (typeof frames)[number])).toBeNull();
    const done = assembler.add(frames[1] as (typeof frames)[number]);
    expect(done).toEqual(data);

    // Mensagem já entregue é ignorada (deduplicação entre relays)
    expect(assembler.add(frames[0] as (typeof frames)[number])).toBeNull();
  });
});
