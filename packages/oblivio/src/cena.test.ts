import { describe, expect, it } from 'vitest';
import { AMEACAS } from './ameacas';
import {
  acomoda,
  alcanceDe,
  comVelocidades,
  daAmeaca,
  daFicha,
  dePe,
  distancia,
  nasFichas,
  golpeia,
  jogaNoPalco,
  MESA_VAZIA,
  moveNaFila,
  mudaCena,
  noPalco,
  ordemDaMesa,
  passaVez,
  poeNoAr,
  tiraDaCena,
  poeAmeaca,
  poePersona,
  juntaFilas,
  empurra,
  vaiPara,
} from './cena';
import { leMesa } from './guarda';
import { escolheAtaque } from './instinto';
import { contas, divideLimite, fichaNova } from './regras';
import type { Mesa, NaCena } from './tipos';

const um = (id: string, pront: number, pe = 0): NaCena => ({
  id,
  n: id,
  pe,
  lim: 10,
  prot: 0,
  protM: 0,
  pa: 2,
  paM: 5,
  pront,
  maz: [],
  ob: '',
});
const mesa = (...ps: NaCena[]): Mesa => ({ ...MESA_VAZIA, ini: 'fila', ps });
const nomes = (m: Mesa) => ordemDaMesa(m).map(({ id }) => id);

describe('a cena', () => {
  const gente = mesa(um('a', 1), um('b', 5), um('c', 3));

  it('segue a fila arrumada à mão, ou a maior Prontidão', () => {
    expect(nomes(gente)).toEqual(['a', 'b', 'c']);
    expect(nomes(moveNaFila(gente, 'c', -1))).toEqual(['a', 'c', 'b']);
    expect(nomes(moveNaFila(gente, 'a', -1))).toEqual(['a', 'b', 'c']);
    expect(nomes({ ...gente, ini: 'pront' })).toEqual(['b', 'c', 'a']);
  });

  it('passa a vez, devolve os PA de quem começa e pula quem caiu', () => {
    let m = passaVez(mesa(um('a', 1), um('b', 5, 10), um('c', 3)), dePe);
    expect([m.rod, m.vez, m.ps[0].pa, m.ps[2].pa]).toEqual([1, 0, 5, 2]);
    m = passaVez(m, dePe);
    expect([m.rod, m.vez, m.ps[2].pa]).toEqual([1, 2, 5]);
    m = passaVez(m, dePe);
    expect([m.rod, m.vez]).toEqual([2, 0]);
    const caida = mesa(um('a', 1, 10));
    expect(passaVez(caida, dePe)).toBe(caida);
  });

  it('o golpe espera quem joga dizer onde recebe, e só essa pessoa o tira do ar', () => {
    const [ana, leo] = [
      { ...um('p', 1), ficha: 'ana' },
      { ...um('q', 1), ficha: 'leo' },
    ];
    const golpe = { de: 'Rato', g: 'Mordida', para: 'p', pe: 4, maz: ['ferida'] };
    const m = poeNoAr({ ...mesa(ana, leo), vis: true }, golpe);
    const id = m.noAr?.[0].id ?? '';
    expect(noPalco(m, [], []).noAr).toEqual([{ ...golpe, id }]);
    expect(leMesa(JSON.parse(JSON.stringify(m))).noAr).toEqual(m.noAr);
    expect(jogaNoPalco(m, 'leo', { t: 'receber', golpe: id })).toBe(m);
    expect(jogaNoPalco(m, 'ana', { t: 'receber', golpe: id }).noAr).toEqual([]);
    // Quem sai da cena leva junto o que esperava.
    expect(tiraDaCena(m, 'p').noAr).toEqual([]);
    expect(tiraDaCena(m, 'q').noAr).toHaveLength(1);
  });

  it('tira da cena: a vez de quem sai passa para o próximo, com a rodada certa', () => {
    const m = { ...gente, rod: 1, vez: 2 };
    const sem = tiraDaCena(m, 'c');
    expect([nomes(sem), sem.rod, sem.vez, sem.ps[0].pa]).toEqual([['a', 'b'], 2, 0, 5]);
    // Quem não estava na vez sai sem mexer nela.
    const outra = tiraDaCena(m, 'a');
    expect([nomes(outra), outra.rod, nomes(outra)[outra.vez]]).toEqual([['b', 'c'], 1, 'c']);
    const pulou = tiraDaCena({ ...mesa(um('a', 1), um('b', 1, 10), um('c', 1)), rod: 1 }, 'a');
    expect(nomes(pulou)[pulou.vez]).toBe('c');
    expect(tiraDaCena({ ...mesa(um('a', 1)), rod: 1 }, 'a')).toMatchObject({ ps: [], vez: 0 });
  });

  it('sem fila à mão, vai pela Velocidade; no empate, Prontidão e depois a Persona', () => {
    const [bicho] = AMEACAS;
    const m = { ...MESA_VAZIA };
    const ps = [
      { ...daAmeaca(bicho, 'bicho'), vel: 3, pront: 2 },
      { ...um('a', 2), vel: 3 },
      { ...um('b', 4), vel: 3 },
      { ...um('c', 0), vel: 7 },
    ];
    expect(nomes({ ...m, ps })).toEqual(['c', 'b', 'a', 'bicho']);
  });

  it('a Proteção volta ao máximo só no turno de quem é', () => {
    const gasto = (id: string) => ({ ...um(id, 0), prot: 0, protM: 4 });
    const m = passaVez(mesa(gasto('a'), gasto('b')), dePe);
    expect(m.ps.map(({ prot }) => prot)).toEqual([4, 0]);
    expect(passaVez(m, dePe, () => 6).ps[1].prot).toBe(6);
  });

  it('põe no lugar escolhido, numera as iguais e não repete a Persona', () => {
    let m = poeAmeaca(MESA_VAZIA, AMEACAS[0], { lado: 1, lugar: 3 });
    m = poeAmeaca(m, AMEACAS[0]);
    expect(m.ps.map(({ n, lado, lugar }) => [n, lado, lugar])).toEqual([
      [AMEACAS[0].n, 1, 3],
      [`${AMEACAS[0].n} 2`, 1, 1],
    ]);
    const com = poePersona(m, 'x', fichaNova(), { lado: 0, lugar: 2 });
    expect(com.ps[2]).toMatchObject({ ficha: 'x', lado: 0, lugar: 2 });
    expect(poePersona(com, 'x', fichaNova())).toBe(com);
  });

  it('mexer na cena não troca de quem é a vez', () => {
    const naVezDoC = { ...gente, rod: 1, vez: 2 };
    expect(mudaCena(naVezDoC, (ps) => ps.slice(1)).vez).toBe(1);
    expect(moveNaFila(naVezDoC, 'c', -1).vez).toBe(1);
    expect(mudaCena(naVezDoC, (ps) => ps, 'pront').vez).toBe(1);
  });
});

describe('as Ameaças prontas', () => {
  it('têm id próprio, ação e números para a cena', () => {
    expect(new Set(AMEACAS.map(({ id }) => id)).size).toBe(AMEACAS.length);
    for (const b of AMEACAS) {
      expect(b.ac.length).toBeGreaterThan(0);
      expect(daAmeaca(b, 'x')).toMatchObject({ n: b.n, lim: b.lim, prot: b.prot, pe: 0 });
    }
  });
});

describe('o palco', () => {
  const lugares = (m: Mesa) => m.ps.map(({ id, lado, lugar }) => `${id}${lado}${lugar}`);
  const rato = (id: string) => daAmeaca(AMEACAS[0], id);

  it('dá um lugar a cada um, do lado dele, e o quinto espera na reserva', () => {
    const m = mudaCena(mesa(), () => [
      um('a', 1),
      rato('r'),
      ...['b', 'c', 'd', 'e'].map((id) => um(id, 1)),
    ]);
    expect(lugares(m)).toEqual(['a01', 'r11', 'b02', 'c03', 'd04', 'e00']);
    expect(acomoda(m.ps)).toBe(m.ps);
    // Saiu alguém: ninguém anda sozinho.
    expect(lugares(mudaCena(m, (ps) => ps.filter(({ id }) => id !== 'a')))).toEqual([
      'r11',
      'b02',
      'c03',
      'd04',
      'e00',
    ]);
  });

  it('no combate a fila anda junto, sem buracos', () => {
    const tres = mudaCena(mesa(), () => [um('a', 1), um('b', 1), um('c', 1), rato('r')]);
    expect(lugares(vaiPara(tres, 'a', 3))).toEqual(['a03', 'b01', 'c02', 'r11']);
    expect(lugares(vaiPara(tres, 'c', 1))).toEqual(['a02', 'b03', 'c01', 'r11']);
    const luta = { ...tres, rod: 1 };
    expect(lugares(vaiPara(luta, 'a', 4))).toEqual(['a03', 'b01', 'c02', 'r11']);
    expect(lugares(vaiPara(luta, 'a', 0))).toEqual(['a00', 'b01', 'c02', 'r11']);
    expect(lugares(mudaCena(luta, (ps) => ps.slice(1)))).toEqual(['b01', 'c02', 'r11']);
    expect(lugares(empurra(luta, 'a', 1))).toEqual(['a02', 'b01', 'c03', 'r11']);
    expect(lugares(empurra(luta, 'c', -9))).toEqual(['a02', 'b03', 'c01', 'r11']);
    expect(empurra(luta, 'r', 2)).toBe(luta);
  });

  it('quem chega empurra os outros, e o quinto vai para a reserva', () => {
    const cheia = mudaCena(mesa(), () => ['a', 'b', 'c', 'd'].map((id) => um(id, 1)));
    const m = { ...cheia, ps: [...cheia.ps, { ...rato('r'), lado: 1 as const, lugar: 1 }] };
    expect(lugares(vaiPara(m, 'r', 2, 0))).toEqual(['a01', 'b03', 'c04', 'd00', 'r02']);
  });

  it('quem caiu fica no lugar até o próximo turno, e a fila passa por cima', () => {
    const cena = mudaCena(mesa(), () => [
      um('a', 1),
      { ...rato('r'), pe: 99 },
      { ...rato('s'), n: 's' },
    ]);
    const depois = passaVez(cena, dePe);
    expect(lugares(depois)).toEqual(['a01', 'r12', 's11']);
    expect(juntaFilas(depois.ps, dePe)).toBe(depois.ps);
  });

  it('a ordem segue a Velocidade que está na ficha agora', () => {
    const lenta = { ...fichaNova(), velOv: 1 };
    const m = poePersona(poeAmeaca(MESA_VAZIA, { ...AMEACAS[0], vel: 4 }), 'x', lenta);
    expect(ordemDaMesa(m)[0].ficha).toBeUndefined();
    const agora = comVelocidades(m, ({ ficha }) => (ficha ? { ...lenta, velOv: 9 } : undefined));
    expect(ordemDaMesa(agora)[0].ficha).toBe('x');
  });

  it('a Ameaça sozinha só ataca quem alcança e está de pé', () => {
    const b = {
      ...AMEACAS[0],
      ac: [
        { n: 'Morder', t: 'Ação' as const, d: '1d8', al: '2', te: '', x: '' },
        { n: 'Medo', t: 'Passiva' as const, d: '', al: '', te: '', x: '' },
      ],
    };
    const cena = mudaCena(mesa(), () => [
      { ...um('a', 1), pe: 99 },
      um('b', 1),
      um('c', 1),
      daAmeaca(b, 'r'),
    ]);
    const { quem } = noPalco(cena, [], []);
    const eu = quem.find(({ id }) => id === 'r')!;
    expect(escolheAtaque(b, eu, quem, () => 1)).toMatchObject({
      acao: { n: 'Morder' },
      alvo: { id: 'b' },
    });
    expect(escolheAtaque({ ...b, ac: b.ac.slice(1) }, eu, quem)).toBeNull();
    expect(escolheAtaque(b, { ...eu, lugar: 0 }, quem)).toBeNull();
  });

  it('antes do combate, anda trocando com quem está no lugar', () => {
    const m = mudaCena(mesa(), () => [um('a', 1), um('b', 1), rato('r')]);
    expect(lugares(vaiPara(m, 'b', 1))).toEqual(['a02', 'b01', 'r11']);
    expect(lugares(vaiPara(m, 'a', 4))).toEqual(['a04', 'b02', 'r11']);
    expect(lugares(vaiPara(m, 'a', 0))).toEqual(['a00', 'b02', 'r11']);
    // Do outro lado, quem estava no lugar dá um passo para trás.
    expect(lugares(vaiPara(m, 'a', 1, 1))).toEqual(['a11', 'b02', 'r12']);
    expect(vaiPara(m, 'a', 9)).toBe(m);
  });

  it('conta as Casas entre as fileiras e lê o alcance das armas', () => {
    expect(distancia({ lado: 0, lugar: 1 }, { lado: 1, lugar: 1 })).toBe(1);
    expect(distancia({ lado: 0, lugar: 3 }, { lado: 1, lugar: 2 })).toBe(2);
    expect(distancia({ lado: 0, lugar: 4 }, { lado: 0, lugar: 2 })).toBe(2);
    expect(['1', '1/3', 'todos', ''].map(alcanceDe)).toEqual([1, 3, Infinity, Infinity]);
  });

  it('o golpe tira Proteção, e só causa PE quando ela acaba', () => {
    let m = mudaCena(mesa(), () => [um('a', 1), { ...rato('r'), prot: 3, lim: 4 }]);
    m = golpeia(m, 'r', { prot: 2, pe: 5, de: 'a' });
    expect(m.ps[1]).toMatchObject({ prot: 1, pe: 0 });
    expect(m.lance).toMatchObject({ n: 1, t: 'protecao', x: '−2 Prot.' });
    m = golpeia(m, 'r', { prot: 1, pe: 5, de: 'a' });
    expect(m.ps[1]).toMatchObject({ prot: 0, pe: 4 });
    expect(m.lance).toMatchObject({ n: 2, t: 'dano' });
    expect(dePe(m.ps[1])).toBe(false);
  });

  it('quem joga entra sozinho na cena, uma vez só, e só se ela está à mostra', () => {
    const vazia = { ...leMesa({}), vis: true };
    const f = fichaNova();
    const com = jogaNoPalco(vazia, 'ficha', { t: 'entrar' }, [], f);
    expect(com.ps).toMatchObject([{ ficha: 'ficha', lugar: 1 }]);
    expect(jogaNoPalco(com, 'ficha', { t: 'entrar' }, [], f).ps).toHaveLength(1);
    expect(jogaNoPalco({ ...vazia, vis: false }, 'ficha', { t: 'entrar' }, [], f).ps).toEqual([]);
  });

  it('quem joga anda e fere com a Persona dele, e só enquanto o palco está à vista', () => {
    const f = { ...fichaNova(), nome: 'Ana' };
    const m = {
      ...mudaCena(mesa(), () => [daFicha('ficha', f, 'a'), rato('r'), daFicha('outra', f, 'b')]),
      vis: true,
    };
    expect(jogaNoPalco(m, 'ficha', { t: 'mover', lugar: 3 }).ps[0].lugar).toBe(3);
    expect(jogaNoPalco(m, 'ficha', { t: 'ferir', para: 'r', prot: 99, pe: 2 }).ps[1]).toMatchObject(
      {
        prot: 0,
        pe: 2,
      },
    );
    const noOutro = { t: 'ferir', para: 'b', prot: 1, pe: 2 } as const;
    expect(jogaNoPalco(m, 'ficha', noOutro, ['ficha', 'outra'])).toBe(m);
    // Um NPC com ficha pode ser alvo: o PE vai para ela.
    const depois = jogaNoPalco(m, 'ficha', noOutro, ['ficha']);
    const [npc] = nasFichas(depois, noOutro, 'ficha', [{ id: 'outra', f: divideLimite(f) }]);
    expect(npc && contas(npc.f).pe).toBe(2);
    expect(nasFichas(depois, noOutro, 'ficha', [])).toEqual([]);
    expect(jogaNoPalco(m, 'de fora', { t: 'mover', lugar: 3 })).toBe(m);
    const escondido = { ...m, vis: false };
    expect(jogaNoPalco(escondido, 'ficha', { t: 'mover', lugar: 3 })).toBe(escondido);
  });

  it('mostra os números da ficha, e a mesa guardada volta igual', () => {
    const f = {
      ...fichaNova(),
      nome: 'Ana',
      pa: { c: 2, m: 5 },
      corpo: 'data:image/webp;base64,AA',
    };
    const m = mudaCena({ ...mesa(), rod: 1, ini: 'vel', fundo: 'tunel' }, () => [
      daFicha('ficha', f, 'a'),
      rato('r'),
    ]);
    const { quem, vez } = noPalco(m, [{ id: 'ficha', f }], []);
    // O rato é mais veloz.
    expect(quem.map(({ id }) => id)).toEqual(['r', 'a']);
    expect(vez).toBe('r');
    expect(quem[1]).toMatchObject({ n: 'Ana', pa: { v: 2, m: 5 }, corpo: f.corpo, ic: 'quem_age' });
    const lida = leMesa(JSON.parse(JSON.stringify(m)));
    expect(lugares(lida)).toEqual(lugares(m));
    expect(lida).toMatchObject({ ini: 'vel', fundo: 'tunel' });
  });
});
