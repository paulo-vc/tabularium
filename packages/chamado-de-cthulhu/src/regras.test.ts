import { describe, expect, it } from 'vitest';
import { CRIATURAS, leCriatura } from './criaturas';
import { faixasDoTeste, nivelDeSucesso, rolaD100, rolaFormula } from './dados';
import { EPOCAS } from './epocas';
import { entraEmColapso, novoColapso, saiDoColapso } from './mente';
import { OCUPACOES } from './ocupacoes';
import { acompanhaMaximos, danoExtra, deriva, encheRecursos, fichaNova } from './regras';

const VAZIO = { amb: [], oc: [] };

describe('o teste de 1d100', () => {
  it('metade é sucesso bom, um quinto é extremo, e 01 é crítico', () => {
    const niveis = [100, 61, 60, 30, 12, 1].map((saiu) => nivelDeSucesso(saiu, 60));
    expect(niveis).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('96 ou mais é desastre só para quem tem menos de 50', () => {
    expect(nivelDeSucesso(96, 49)).toBe(0);
    expect(nivelDeSucesso(96, 50)).toBe(1);
    expect(faixasDoTeste(49)[0]?.[1]).toContain('96');
  });

  it('sai sempre de 1 a 100, com bônus ou penalidade', () => {
    for (let vez = 0; vez < 500; vez += 1) {
      const { r } = rolaD100(50, (vez % 5) - 2);
      expect(r).toBeGreaterThanOrEqual(1);
      expect(r).toBeLessThanOrEqual(100);
    }
  });
});

describe('dano', () => {
  it('no máximo, soma tudo; metade do dano extra arredonda para baixo', () => {
    expect(rolaFormula('1d8+2+DX', '1d4', true).t).toBe(14);
    expect(rolaFormula('1d8+DX/2', '1d6', true).t).toBe(11);
    expect(rolaFormula('1d3+DX', '-2', true).t).toBe(1);
  });

  it('o dano extra e o Corpo seguem FOR mais TAM', () => {
    expect([64, 84, 124, 164, 204, 284, 285].map((soma) => danoExtra(soma))).toEqual([
      ['-2', -2],
      ['-1', -1],
      ['0', 0],
      ['1d4', 1],
      ['1d6', 2],
      ['2d6', 3],
      ['3d6', 4],
    ]);
  });
});

describe('as contas da ficha', () => {
  const ficha = encheRecursos(
    { ...fichaNova('a20'), a: { ...fichaNova().a, con: 60, tam: 70, pod: 55 } },
    VAZIO,
  );

  it('Vida, Magia e Sanidade saem das características', () => {
    expect(ficha).toMatchObject({ pv: 13, pm: 11, san: 55 });
    expect(deriva(ficha, VAZIO)).toMatchObject({ pvM: 13, pmM: 11, sanM: 99 });
  });

  it('subir o máximo mantém cheio quem estava cheio', () => {
    const maior = { ...ficha, a: { ...ficha.a, con: 80 } };
    expect(acompanhaMaximos(ficha, maior, VAZIO).pv).toBe(15);
  });

  it('entrar e sair do colapso não muda o resto da ficha', () => {
    const caida = entraEmColapso(ficha, novoColapso(0));
    expect(caida.col).not.toBeNull();
    expect(saiDoColapso(caida)).toEqual(ficha);
  });
});

describe('o que vem pronto', () => {
  it('épocas e ocupações sem repetição', () => {
    expect(new Set(EPOCAS.map(({ k }) => k)).size).toBe(EPOCAS.length);
    expect(new Set(OCUPACOES.map(({ n }) => n)).size).toBe(OCUPACOES.length);
  });

  it('toda criatura pronta volta igual de um arquivo', () => {
    for (const criatura of CRIATURAS) {
      expect(leCriatura(JSON.parse(JSON.stringify(criatura)))).toMatchObject({
        n: criatura.n,
        g: criatura.g,
        a: criatura.a,
        san: criatura.san,
      });
    }
    expect(leCriatura({ g: 'm' })).toBeNull();
  });
});
