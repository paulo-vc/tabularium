import { describe, expect, it } from 'vitest';
import { CRIATURAS, leCriatura } from './criaturas';
import { faixasDoTeste, nivelDoTeste, rolaFormula, rolaLetalidade } from './dados';
import { EPOCAS } from './epocas';
import { doTexto, emTexto, leArquivo } from './guarda';
import {
  acostuma,
  descontaEmAlguem,
  entraEmColapso,
  novoColapso,
  novoTrauma,
  rompe,
  saiDoColapso,
} from './mente';
import { OCUPACOES } from './ocupacoes';
import {
  acompanhaMaximos,
  agenteSorteado,
  comPassado,
  danoExtra,
  deriva,
  encheRecursos,
  fichaNova,
} from './regras';

const VAZIO = { op: [], pro: [], per: [] };

describe('o teste de 1d100', () => {
  it('são cinco níveis: falha crítica, falha, sucesso, sucesso bom e extremo', () => {
    const niveis = [100, 96, 95, 61, 60, 31, 30, 6, 5, 1].map((saiu) => nivelDoTeste(saiu, 60));
    expect(niveis).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    expect(faixasDoTeste(60).map(([nivel]) => nivel)).toEqual([0, 1, 2, 3, 4]);
  });

  it('01 a 05 só é extremo para quem passou, e 01 passa sempre', () => {
    expect(nivelDoTeste(4, 3)).toBe(1);
    expect(nivelDoTeste(1, 0)).toBe(4);
    expect(nivelDoTeste(98, 99)).toBe(2);
  });

  it('pela regra do livro, dados iguais decidem o crítico', () => {
    const niveis = [100, 99, 77, 70, 40, 33, 1].map((saiu) => nivelDoTeste(saiu, 60, true));
    expect(niveis).toEqual([0, 0, 0, 1, 2, 4, 4]);
  });
});

describe('dano', () => {
  it('soma o dano extra no lugar do DX, e nunca fica negativo', () => {
    expect(rolaFormula('1d8+2+DX', '2', true).t).toBe(12);
    expect(rolaFormula('1d4+DX-1', '-2', true).t).toBe(1);
    expect(rolaFormula('1-3').t).toBe(0);
    expect([4, 8, 12, 16, 17].map(danoExtra)).toEqual(['-2', '-1', '0', '1', '2']);
  });

  it('a letalidade mata, ou soma os dois dados', () => {
    expect(rolaLetalidade(100).morre).toBe(true);
    for (let vez = 0; vez < 300; vez += 1) {
      const { r, morre, dano } = rolaLetalidade(0, 3);
      const soma = (Math.floor((r % 100) / 10) || 10) + (r % 10 || 10);
      expect(morre).toBe(false);
      expect(dano).toBe(Math.max(0, soma - 3));
    }
  });
});

describe('as contas da ficha', () => {
  const base = fichaNova('hoje');
  const ficha = encheRecursos({ ...base, a: { ...base.a, con: 15, pod: 11 } }, VAZIO);

  it('Vida, Vontade, Sanidade e ruptura saem dos atributos', () => {
    expect(ficha).toMatchObject({ pv: 14, von: 11, san: 55, rup: 44 });
    expect(deriva(ficha, VAZIO)).toMatchObject({ pvM: 14, vonM: 11, sanM: 99 });
  });

  it('o Antinatural baixa o máximo de Sanidade', () => {
    const sabe = { ...ficha, san: 95, sk: { Antinatural: { b: 0, x: 20 } } };
    expect(deriva(sabe, VAZIO).sanM).toBe(79);
    expect(acompanhaMaximos(ficha, sabe, VAZIO).san).toBe(79);
  });

  it('subir o máximo mantém cheio quem estava cheio', () => {
    const maior = { ...ficha, a: { ...ficha.a, con: 18 } };
    expect(acompanhaMaximos(ficha, maior, VAZIO).pv).toBe(15);
  });

  it('o bônus de 20 não passa de 80, e a profissão não soma com a base', () => {
    const agente = { ...ficha, prof: OCUPACOES[0].n };
    const [nome, valor] = OCUPACOES[0].sk[0];
    expect(deriva(agente, VAZIO).P[nome].t).toBe(valor);
    const forte = { ...agente, sk: { [nome]: { b: 4, x: 0 } } };
    expect(deriva(forte, VAZIO).P[nome].t).toBe(80);
  });

  it('trocar de passado desfaz o anterior', () => {
    const trauma = [novoTrauma('Paranoia', 'Passado')];
    const violento = comPassado(ficha, 'violencia', VAZIO, trauma);
    expect(violento).toMatchObject({ vio: 3, a: { car: 9 } });
    const preso = comPassado(violento, 'cativeiro', VAZIO, trauma);
    expect(preso).toMatchObject({ vio: 0, des: 3, a: { car: 12, pod: 8 } });
    expect(comPassado(preso, 'coisas', VAZIO, trauma).trm).toHaveLength(1);
    expect(comPassado(comPassado(preso, 'coisas', VAZIO, trauma), '', VAZIO, trauma)).toEqual(
      ficha,
    );
  });
});

describe('a cabeça do agente', () => {
  const ficha = {
    ...encheRecursos(fichaNova(), VAZIO),
    lac: [{ id: 'l', n: 'Irmã', x: '', v: 12 }],
  };

  it('entrar e sair do colapso não muda o resto da ficha', () => {
    const caida = entraEmColapso(ficha, novoColapso(0));
    expect(caida.col).not.toBeNull();
    expect(saiDoColapso(caida)).toEqual(ficha);
  });

  it('três sustos sem crise adaptam; uma crise zera; o antinatural nunca adapta', () => {
    const dois = { ...ficha, vio: 2 };
    const adaptada = acostuma(dois, 'v', false).s;
    expect(adaptada.vio).toBe(3);
    expect(adaptada.a.car).toBeLessThan(12);
    expect(adaptada.lac[0].v).toBe(adaptada.a.car);
    expect(acostuma(dois, 'v', true).s.vio).toBe(0);
    expect(acostuma(dois, 'a', false).s).toBe(dois);
  });

  it('descontar em alguém tira o mesmo da Vontade e do laço', () => {
    const { gasto, volta, aplica } = descontaEmAlguem(ficha, 'l', 2);
    const depois = aplica({ ...ficha, san: 50 });
    expect(volta).toBe(Math.min(2, gasto));
    expect(depois).toMatchObject({ von: 12 - gasto, san: 50 + volta, lac: [{ v: 12 - gasto }] });
  });

  it('romper traz o transtorno e desce o ponto de ruptura', () => {
    expect(rompe({ ...ficha, san: 45 }, 'Insônia', 'd')).toMatchObject({
      rup: 33,
      trm: [{ n: 'Insônia', st: 'a' }],
    });
  });
});

describe('o que vem pronto', () => {
  it('épocas e profissões sem repetição, com perícias que existem', () => {
    expect(new Set(EPOCAS.map(({ k }) => k)).size).toBe(EPOCAS.length);
    expect(new Set(OCUPACOES.map(({ n }) => n)).size).toBe(OCUPACOES.length);
    for (const { sk, op, q } of OCUPACOES) {
      expect([...sk, ...op].every(([nome, valor]) => nome && valor > 0)).toBe(true);
      expect(op.length).toBeGreaterThanOrEqual(q);
    }
  });

  it('o agente sorteado sai completo em toda época', () => {
    for (const epoca of EPOCAS) {
      const agente = agenteSorteado(fichaNova(epoca.k), VAZIO, epoca);
      const { bon, falta, nl } = deriva(agente, VAZIO);
      expect({ bon, falta, lacos: agente.lac.length }).toEqual({ bon: 8, falta: 0, lacos: nl });
    }
  });

  it('a ficha volta igual do arquivo, e o arquivo de outra ficha não entra', () => {
    const agente = agenteSorteado(fichaNova('fria'), VAZIO, EPOCAS[0]);
    expect(doTexto(emTexto(agente, VAZIO), '')?.ficha).toEqual(agente);
    expect(leArquivo('{"app":"coc","v":1,"fichas":[]}')).toBeNull();
  });

  it('toda criatura pronta volta igual de um arquivo', () => {
    for (const criatura of CRIATURAS) {
      expect(leCriatura(JSON.parse(JSON.stringify(criatura)))).toMatchObject({
        n: criatura.n,
        g: criatura.g,
        a: criatura.a,
        san: criatura.san,
        at: criatura.at.map(({ n, d, le }) => ({ n, d, le })),
      });
    }
    expect(leCriatura({ g: 'm' })).toBeNull();
  });
});
