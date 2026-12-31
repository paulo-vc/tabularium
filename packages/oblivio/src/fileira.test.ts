import { describe, expect, it } from 'vitest';
import { AMEACAS, desenhoDaAmeaca } from './ameacas';
import { poeDePe } from './automacao';
import { corpoDe, divideFileira, parteNossa, tamanhoDe } from './fileira';
import { contas, fichaNova, torsoCheio } from './regras';

describe('a fileira', () => {
  it('dá a cada figura o espaço do corpo dela, sem um cobrir o outro', () => {
    const larguras = ['quem_resolve', 'quem_sabe', 'quem_age', 'quem_protege'].map(
      (arte) => corpoDe(arte)[0],
    );
    const { vagas, cabe } = divideFileira(larguras);
    vagas.forEach(({ x, w }, i) => {
      expect(w).toBeGreaterThanOrEqual(larguras[i]! * cabe - 0.001);
      expect(x).toBeCloseTo(i ? vagas[i - 1]!.x + vagas[i - 1]!.w : 0);
    });
    expect(vagas[3]!.x + vagas[3]!.w).toBeCloseTo(100);
  });
  it('encolhe o lugar vazio e deixa a figura maior', () => {
    const cheia = divideFileira([0.5, 0.5, 0.5, 0.5]);
    const so = divideFileira([0.5, 0, 0, 0]);
    expect(so.cabe).toBeGreaterThan(cheia.cabe);
    expect(so.vagas[1]!.w).toBeLessThan(so.vagas[0]!.w);
  });
  it('põe cada Ameaça no tamanho dela perto de uma pessoa', () => {
    expect(tamanhoDe('mao_perdida')).toBeLessThan(tamanhoDe('saqueador'));
    expect(tamanhoDe('juiz_sem_rosto')).toBeGreaterThan(1);
    expect(tamanhoDe('quem_age')).toBe(1);
  });
  it('dá mais palco para o lado que precisa, sem sumir com o outro', () => {
    expect(parteNossa([0.8, 0.8, 0.8, 0.8], [0.5, 0, 0, 0])).toBe(0.62);
    expect(parteNossa([0.5, 0, 0, 0], [1, 1, 1, 1])).toBe(0.42);
  });
});

describe('a arte da Ameaça', () => {
  const rato = AMEACAS[0]!;
  const carrasco = AMEACAS.find(({ n }) => n === 'Carrasco')!;
  it('é a da pronta, e fica na cópia que não mudou de nome nem de silhueta', () => {
    expect(desenhoDaAmeaca(carrasco)).toBe('carrasco');
    expect(desenhoDaAmeaca({ ...carrasco })).toBe('carrasco');
    expect(desenhoDaAmeaca({ ...carrasco, ic: 'lobo' })).toBe('lobo');
  });
  it('sai se a pessoa pôs uma foto, e não existe para todas', () => {
    expect(desenhoDaAmeaca({ ...carrasco, img: 'data:x' })).toBe(carrasco.ic);
    expect(desenhoDaAmeaca({ ...rato, n: 'Rato do porto' })).toBe(rato.ic);
  });
});

describe('levantar quem caiu', () => {
  const s = fichaNova();
  s.estresse.torso = { ...s.estresse.torso, c: 8, m: 8 };
  it('deixa o torso com metade, e a Persona de pé', () => {
    expect(torsoCheio(s)).toBe(true);
    const de = poeDePe(s);
    expect(de.estresse.torso.c).toBe(4);
    expect(torsoCheio(de)).toBe(false);
    expect(contas(de).pe).toBeLessThan(contas(de).total);
  });
  it('não machuca quem está bem', () => {
    const bem = fichaNova();
    bem.estresse.torso = { ...bem.estresse.torso, c: 1, m: 8 };
    expect(poeDePe(bem).estresse.torso.c).toBe(1);
  });
});
