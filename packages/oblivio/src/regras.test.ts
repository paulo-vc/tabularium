import { describe, expect, it } from 'vitest';
import { nivelDoTeste, rolaFormula } from './dados';
import { doTexto, emTexto, juntaCriado, leArquivo, mesaEmTexto, NADA_CRIADO } from './guarda';
import { AMEACAS } from './ameacas';
import { daAmeaca, MESA_VAZIA } from './cena';
import { EQUIPAMENTOS } from './equipamento';
import { comKit, kitDe } from './kit';
import { PAPEIS } from './papeis';
import { CONHECIMENTOS } from './textos';
import {
  caido,
  comLimite,
  comPe,
  comAmparo,
  comProtese,
  embuteArma,
  soltaArma,
  contas,
  armasDe,
  danoDoItem,
  devolveMembro,
  partesDe,
  perdeMembro,
  semItem,
  divideLimite,
  doCatalogo,
  fichaNova,
  itemNovo,
  perdeu,
  quebrado,
} from './regras';
import type { Ficha } from './tipos';

const persona = (parte: Partial<Ficha> = {}): Ficha => ({
  ...fichaNova(),
  carne: 3,
  forca: 2,
  fuga: 2,
  determinacao: 1,
  mente: 2,
  ...parte,
});

describe('as contas', () => {
  it('saem dos atributos', () => {
    const s = persona();
    const c = contas(s);
    expect(c).toMatchObject({
      pontos: 10,
      folego: 2,
      dor: 2,
      protecao: 2,
      coragem: 1,
      velocidade: 1,
      especialidades: 4,
      espacos: 8,
      limite: c.papel.lim + 3,
    });
    expect(contas({ ...s, protbonus: 2, corOv: 0, velOv: 6, espbonus: 1 })).toMatchObject({
      protecao: 4,
      coragem: 0,
      coragemBase: 1,
      velocidade: 6,
      especialidades: 5,
    });
  });

  it('o que está Carregado não ocupa espaço', () => {
    const inv = [itemNovo({ t: 2 }), itemNovo({ t: 3, eq: true })];
    expect(contas(persona({ inv })).usados).toBe(2);
  });

  it('todo Papel aponta Conhecimentos que existem', () => {
    const nomes = CONHECIMENTOS.map(({ n }) => n);
    for (const { esp } of PAPEIS) for (const nome of esp) expect(nomes).toContain(nome);
  });
});

describe('o corpo', () => {
  it('divide o limite, e o que sobra fica no torso', () => {
    const s = divideLimite(persona());
    const { limite, distribuido } = contas(s);
    expect(distribuido).toBe(limite);
    const semBraco = divideLimite({
      ...s,
      estresse: { ...s.estresse, bdir: { c: 0, m: 0, stage: 1 } },
    });
    expect(semBraco.estresse.bdir.m).toBe(0);
    expect(contas(semBraco).distribuido).toBe(limite);
  });

  it('o PE não passa do limite da região', () => {
    const s = comPe(comLimite(persona(), 'torso', 4), 'torso', 9);
    expect(s.estresse.torso).toMatchObject({ c: 4, m: 4 });
    expect(caido(s)).toBe(true);
    expect(comPe(s, 'torso', -9).estresse.torso.c).toBe(0);
    expect(comLimite(s, 'torso', 2).estresse.torso).toMatchObject({ c: 2, m: 2 });
  });

  it('a prótese devolve a região, com no máximo 5', () => {
    const sem = persona();
    sem.estresse = { ...sem.estresse, bdir: { c: 0, m: 7, stage: 1 } };
    expect(perdeu(sem, 'bdir')).toBe(true);
    const com = comProtese(sem, 'bdir', itemNovo({ n: 'Gancho' }));
    expect(perdeu(com, 'bdir')).toBe(false);
    expect(comLimite(com, 'bdir', 9).estresse.bdir.m).toBe(5);
  });
});

describe('sem um membro', () => {
  const inteira = divideLimite(persona());
  const { limite } = contas(inteira);
  const doBraco = inteira.estresse.bdir.m;

  it('o limite e o PE do membro vão para o resto do corpo', () => {
    const ferida = comPe(comPe(inteira, 'bdir', 2), 'torso', 1);
    const sem = perdeMembro(ferida, 'bdir');
    expect(sem.estresse.bdir).toEqual({ c: 0, m: 0, stage: 1 });
    expect(contas(sem)).toMatchObject({ distribuido: limite, pe: 3, total: limite });
    const escolhido = perdeMembro(ferida, 'bdir', { pesq: doBraco });
    expect(escolhido.estresse.pesq.m).toBe(inteira.estresse.pesq.m + doBraco);
    expect(escolhido.estresse.torso.m).toBe(inteira.estresse.torso.m);
    const volta = devolveMembro(sem, 'bdir');
    expect(perdeu(volta, 'bdir')).toBe(false);
    expect(volta.estresse.bdir.m).toBeGreaterThan(0);
    expect(contas(volta)).toMatchObject({ distribuido: limite, pe: 3 });
  });

  it('a prótese tem 5 a mais, e pode ser uma arma, que fica à mão', () => {
    const lamina = itemNovo({ n: 'Lâmina', t: 2, ef: '1d4 PE', dm: 3, dc: 3 });
    const com = comProtese({ ...inteira, inv: [lamina] }, 'besq', lamina);
    expect(contas(com)).toMatchObject({
      distribuido: limite,
      extra: 5,
      total: limite + 5,
      usados: 0,
    });
    expect(armasDe(com).map(({ n }) => n)).toEqual(['Lâmina']);
    expect(divideLimite(com).estresse.besq.m).toBe(5);
    expect(doTexto(emTexto(com), '')).toEqual(com);
    // O 5 é fixo, também numa ficha guardada com outro número.
    const torta = { ...com, estresse: { ...com.estresse, besq: { c: 0, m: 0, stage: 0 } } };
    expect(doTexto(emTexto(torta), '')?.estresse.besq.m).toBe(5);
    expect(comLimite(com, 'besq', 2).estresse.besq.m).toBe(5);
    // Perdida, o limite era dela: nada vai para o corpo, e a arma volta para a mochila.
    const sem = perdeMembro(com, 'besq');
    expect(contas(sem)).toMatchObject({ distribuido: limite, extra: 0, usados: 2 });
    expect(sem.inv).toEqual([lamina]);
    expect(perdeu(semItem(com, 0), 'besq')).toBe(true);
  });

  it('a prótese pode ter uma arma embutida, e o membro continua servindo', () => {
    const canhao = itemNovo({ n: 'Canhão', t: 5, ef: '2d10 PE · Alc 5', dm: 8, dc: 8 });
    const braco = itemNovo({ n: 'Prótese', cat: 'Prótese', t: 3, dm: 5, dc: 5, pros: true });
    const com = embuteArma({ ...inteira, inv: [canhao] }, 'besq', canhao, braco);
    expect(com.inv.map(({ n, em, na }) => [n, em, na])).toEqual([
      ['Canhão', undefined, 'besq'],
      ['Prótese', 'besq', undefined],
    ]);
    expect(contas(com)).toMatchObject({ usados: 0, extra: 5 });
    expect(com.pros.besq).toBe('Prótese');
    expect(armasDe(com).map(({ n }) => n)).toEqual(['Canhão']);
    expect(doTexto(emTexto(com), '')).toEqual(com);
    // Trocar a arma mantém a prótese, com o Estresse que tinha.
    const ferida = comPe(com, 'besq', 2);
    const lamina = itemNovo({ n: 'Lâmina', t: 1, ef: '1d4 PE', dm: 3, dc: 3 });
    const outra = embuteArma(ferida, 'besq', lamina, braco);
    expect(outra.estresse.besq.c).toBe(2);
    expect(armasDe(outra).map(({ n }) => n)).toEqual(['Lâmina']);
    expect(contas(outra).usados).toBe(5);
    // Quebrada na terceira falha, a arma dela para. Perdida, a arma volta para a mochila.
    const quebrou = { ...com, inv: com.inv.map((i) => (i.em ? { ...i, fe: 3 } : i)) };
    expect(armasDe(quebrou)).toEqual([]);
    expect(perdeMembro(com, 'besq').inv).toEqual([canhao, braco]);
    expect(contas(soltaArma(com, 'besq')).usados).toBe(5);
  });

  it('o Amparo é uma região, e quebra no limite dele', () => {
    const inv = [itemNovo({ n: 'Escudo', t: 2, dm: 4, dc: 4 })];
    const com = comAmparo({ ...inteira, inv }, 0);
    expect(contas(com)).toMatchObject({ usados: 0, extra: 4, total: limite + 4 });
    expect(partesDe(com).at(-1)).toMatchObject({ k: 'amparo', c: 0, m: 4 });
    const ferido = comPe(com, 'amparo', 9);
    expect(contas(ferido).pe).toBe(4);
    expect(quebrado(ferido.inv[0])).toBe(true);
    expect(doTexto(emTexto(ferido), '')).toEqual(ferido);
    expect(partesDe(comAmparo(com))).toHaveLength(5);
  });

  it('Cálculo Defensivo protege por região que falta', () => {
    const habil = [{ n: 'Cálculo Defensivo (Passivo)', e: '' }];
    const sem = perdeMembro({ ...inteira, habil }, 'pdir');
    expect(contas(sem).protecao).toBe(contas(inteira).protecao + 1);
  });

  it('o kit de cada Papel existe no catálogo e cabe na mochila', () => {
    for (const { k } of PAPEIS) {
      const com = comKit({ ...fichaNova(), papel: k });
      expect(com.inv.map(({ n }) => n)).toEqual(kitDe(k));
      expect(contas(com).usados).toBeLessThanOrEqual(5);
      expect(comKit(com).inv).toHaveLength(com.inv.length);
    }
  });
});

describe('os testes', () => {
  it('seguem a Zona de Acerto', () => {
    expect([1, 9, 10, 20].map((r) => nivelDoTeste(r, 0, 'reduzida'))).toEqual([0, 1, 2, 3]);
    expect([12, 13].map((r) => nivelDoTeste(r, 0, 'normal'))).toEqual([1, 2]);
    expect([15, 16].map((r) => nivelDoTeste(r, 0, 'aumentada'))).toEqual([1, 2]);
    expect(nivelDoTeste(18, 2, 'normal')).toBe(3);
    expect(nivelDoTeste(1, 6, 'reduzida')).toBe(0);
  });

  it('a fórmula de dano soma os dados e os números', () => {
    const { t, ds } = rolaFormula('2d6+3');
    expect(ds).toHaveLength(2);
    expect(t).toBe(ds[0].valor + ds[1].valor + 3);
  });
});

describe('o equipamento', () => {
  const todos = EQUIPAMENTOS.flatMap(([, itens]) => itens);
  it('entra na mochila com a durabilidade, e as armas com o dano', () => {
    const armas = todos.map(doCatalogo).filter(danoDoItem);
    expect(armas.length).toBeGreaterThan(5);
    for (const item of todos.map(doCatalogo)) expect(item.dc).toBe(item.dm);
    expect(quebrado(itemNovo({ dm: 3, dc: 0 }))).toBe(true);
    expect(quebrado(itemNovo())).toBe(false);
  });
});

describe('o arquivo', () => {
  /** Como a página salva: números em texto e desenhos com `.png`. */
  const daPagina = {
    nome: 'Ísis',
    papel: 'quem_cuida',
    carne: '3',
    fuga: '2',
    protbonus: '',
    estresse: { torso: { c: 2, m: 6 }, bdir: { c: 0, m: 4, stage: 2 } },
    conh: { mistico: true, saber: false },
    habsel: { 'Mãos Firmes': true },
    maz: { pavor: true },
    fardos: {},
    habil: [{ n: 'Visão', e: 'vê' }],
    inv: [
      { n: 'Lança', t: 2, eq: true, ef: 'x', img: 'eq_lanca.png', dm: 4, dc: null },
      { n: 'Mapa', t: 1, img: 'https://exemplo.com/a.png' },
    ],
    hist: [],
    pa: { c: 3, m: 5 },
    portrait: 'data:image/jpeg;base64,AAAA',
  };

  it('abre o que a página salvou', () => {
    const s = doTexto(JSON.stringify(daPagina), '');
    expect(s).toMatchObject({
      nome: 'Ísis',
      papel: 'quem_cuida',
      carne: 3,
      fuga: 2,
      forca: 0,
      conh: { mistico: true },
      maz: { pavor: true },
      pa: { c: 3, m: 5 },
      zona: 'normal',
      corOv: null,
      portrait: daPagina.portrait,
    });
    expect(s?.estresse.torso).toEqual({ c: 2, m: 6, stage: 0 });
    expect(s && perdeu(s, 'bdir')).toBe(true);
    expect(s?.inv[0]).toMatchObject({ img: 'eq_lanca', dc: 4, eq: true });
    expect(s?.inv[1].img).toBe('');
  });

  it('volta igual, e recusa o que não é dela', () => {
    const s = persona({
      nome: 'Teste',
      tema: 'diario',
      acc: '#aabbcc',
      aj: { tam: 110, fx: true },
    });
    expect(doTexto(emTexto(s), '')).toEqual(s);
    expect(leArquivo('{"nome":"x"}')).toBeNull();
    expect(leArquivo('nada')).toBeNull();
    expect(leArquivo(JSON.stringify([daPagina, daPagina]))?.fichas).toHaveLength(2);
  });

  it('a mesa leva a cena e o que foi criado', () => {
    const criado = {
      am: [{ ...AMEACAS[0], id: 'meu', meu: true }],
      fi: [{ id: 'npc', f: persona({ nome: 'NPC' }) }],
    };
    const mesa = { ...MESA_VAZIA, ps: [daAmeaca(AMEACAS[3], 'z')], rod: 2, tema: 'sakura' };
    const lido = leArquivo(mesaEmTexto(mesa, criado));
    expect(lido?.criado).toEqual(criado);
    expect(lido?.mesa).toMatchObject({ rod: 2, tema: 'sakura', ps: [{ n: AMEACAS[3].n }] });
    expect(juntaCriado(criado, criado).am).toHaveLength(1);
    expect(juntaCriado(NADA_CRIADO, criado)).toEqual(criado);
  });
});
