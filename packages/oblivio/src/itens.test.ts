import { describe, expect, it } from 'vitest';
import {
  acabaTurnoSozinho,
  acumula,
  comecaOutra,
  comecaTurno,
  comMazelas,
  cura,
  curaDoDescanso,
  curaIgual,
  custoEmPa,
  destinosDe,
  dificuldade,
  escudoEmGuarda,
  falhaNaRegiao,
  feridasDe,
  foraDeAcao,
  paga,
  peDoTurno,
  quantoCura,
  semMazela,
  sofre,
  volta,
} from './automacao';
import { EQUIPAMENTOS } from './equipamento';
import { doTexto, emTexto } from './guarda';
import {
  acende,
  atira,
  cabemMods,
  carrega,
  comItem,
  comGambiarra,
  comEconomia,
  comMod,
  custoDeFabricar,
  fabrica,
  modsDaGambiarra,
  faltaPara,
  gastaUso,
  modsPara,
  mudaItem,
  ocupa,
  ondeFicou,
  quantosDe,
  recarrega,
  regioesMinimas,
  tipoDe,
  tirosDoItem,
  usosDoItem,
} from './itens';
import {
  bonusDe,
  comBonus,
  comDanoFeito,
  completaLimite,
  comProtese,
  contas,
  danoDoItem,
  divideLimite,
  doCatalogo,
  fichaNova,
  somaDoDano,
  travaDaArma,
} from './regras';
import type { Ficha, Item } from './tipos';

const do_ = (nome: string, mais: Partial<Item> = {}): Item => {
  const item = EQUIPAMENTOS.flatMap(([, itens]) => itens).find(({ n }) => n === nome);
  if (!item) throw new Error(nome);
  return { ...doCatalogo(item), ...mais };
};
const com = (...inv: Item[]): Ficha => ({
  ...divideLimite({ ...fichaNova(), carne: 4, forca: 4, fuga: 2, determinacao: 2, mente: 2 }),
  inv,
});

describe('o equipamento', () => {
  it('reconhece o do catálogo com outro nome, e o que a pessoa escreveu', () => {
    expect(tipoDe(do_('Estimulante', { n: 'Cigarro', cat: undefined }))).toBe('consumivel');
    expect(tipoDe(do_('Escudo Leve'))).toBe('escudo');
    expect(tipoDe({ ...do_('Recurso'), n: 'Faca', cat: '', img: '', ef: '1d6 PE', dm: 3 })).toBe(
      'arma',
    );
  });

  it('a Proteção vem do que está carregado e inteiro, e o escudo em Prontidão dobra', () => {
    const s = com(do_('Escudo Leve', { eq: true }), do_('Vestimenta Leve'));
    const base = contas({ ...s, inv: [] }).protecao;
    expect(contas(s).protecao).toBe(base + 1);
    const guarda = mudaItem(s, 0, (item) => ({ ...item, gu: true }));
    expect(contas(guarda).protecao).toBe(base + 2);
    expect(escudoEmGuarda(guarda)).toBe(0);
    expect(escudoEmGuarda(comecaTurno(guarda))).toBe(-1);
    expect(contas(sofre(s, 'item:0', 9)).protecao).toBe(base);
  });

  it('só uma Vestimenta por vez, e o que está à mão não ocupa', () => {
    const s = carrega(com(do_('Vestimenta Leve', { eq: true }), do_('Vestimenta Média')), 1, true);
    expect(s.inv.map(({ eq }) => eq)).toEqual([false, true]);
    expect(s.inv.map(ocupa)).toEqual([1, 0]);
    expect(faltaPara(s, s.inv[1])).toBe('Pede Carne 6');
  });

  it('os usos acabam e o item sai; os iguais se empilham', () => {
    const kit = com(do_('Kit de Primeiros Socorros'));
    expect(usosDoItem(gastaUso(kit, 0, 3).inv[0])).toEqual({ total: 5, resta: 2 });
    expect(gastaUso(gastaUso(kit, 0, 3), 0, 2).inv).toEqual([]);
    const duas = comItem(com(do_('Ração')), do_('Ração'));
    expect(duas.inv).toHaveLength(1);
    expect(contas(duas).usados).toBe(4);
    expect(gastaUso(duas, 0).inv[0].q).toBe(1);
  });

  it('a arma de projétil pede recarga, que gasta a Munição', () => {
    let s = com(do_('Arma Média de Projétil', { eq: true }), do_('Munição'));
    s = atira(atira(s, 0), 0);
    expect(tirosDoItem(s.inv[0])).toEqual({ total: 2, resta: 0 });
    expect(travaDaArma(s.inv[0], 2)).toContain('recarregar');
    s = recarrega(s, 0);
    expect(tirosDoItem(s.inv[0])?.resta).toBe(2);
    expect(usosDoItem(s.inv[1])?.resta).toBe(4);
    expect(travaDaArma(s.inv[0], 1)).toContain('2 regiões');
    expect(recarrega(com(do_('Arma Pequena de Projétil', { u: 1 })), 0).inv[0].u).toBe(1);
  });

  it('a luz queima por 6 rodadas, e acender tira o No Escuro', () => {
    const escuro = comMazelas(com(do_('Combustível'), do_('Fonte de Luz')), ['noescuro']);
    let s = acende(escuro, 1);
    expect(s.maz.noescuro).toBe(false);
    expect(s.inv).toHaveLength(1);
    expect(ondeFicou(escuro.inv, s.inv, 1)).toBe(0);
    expect(ondeFicou(escuro.inv, s.inv, 0)).toBe(-1);
    for (let i = 0; i < 6; i++) s = comecaTurno(s);
    expect(s.inv[0].ac).toBeUndefined();
  });

  it('a modificação gasta Recursos, soma e pesa', () => {
    const s = com(do_('Recurso', { q: 4 }), do_('Lâmina Curta'), do_('Vestimenta Média'));
    expect(modsPara(s.inv[1]).map(({ n }) => n)).not.toContain('Espaçosa');
    expect(cabemMods(s.inv[2])).toBe(3);
    const mortal = comMod(s, 1, 'Mortal', 3);
    expect(danoDoItem(mortal.inv[1])).toBe('1d4+1d6');
    expect(quantosDe(mortal, 'Recurso')).toBe(1);
    expect(ocupa(mortal.inv[1])).toBe(3);
    expect(comMod(mortal, 2, 'Espaçosa', 3)).toBe(mortal);
    const larga = carrega(comMod(mortal, 2, 'Espaçosa', 0), 2, true);
    expect(contas(larga).espacos).toBe(contas(mortal).espacos + 2);
    expect(regioesMinimas(do_('Arma Grande de Haste', { mods: ['Contrapeso'] }))).toBe(2);
  });
});

describe('o que a ficha faz sozinha', () => {
  it('fora de combate nada gasta PA; em combate falta, e Sem Fôlego encarece', () => {
    const s = com();
    expect(paga(s, 4)).toBe(s);
    const luta = comMazelas({ ...s, tensao: true, pa: { c: 2, m: 5 } }, ['semfolego']);
    expect(custoEmPa(luta, 2)).toBe(3);
    expect(paga(luta, 2)).toBeNull();
    expect(paga({ ...luta, maz: {} }, 2)?.pa.c).toBe(0);
  });

  it('Carne Fraca dobra um dano só, e o equipamento carregado pode sofrer', () => {
    const s = comMazelas(com(do_('Lâmina Curta', { eq: true })), ['carnefraca']);
    expect(destinosDe(s).itens.map(({ k }) => k)).toEqual(['item:0']);
    const ferida = sofre(s, 'torso', 1);
    expect(ferida.estresse.torso.c).toBe(2);
    expect(sofre(ferida, 'item:0', 1).inv[0].dc).toBe(2);
  });

  it('as Feridas somam 3 cada no fim do turno, e saem uma a uma', () => {
    const s = comMazelas(comMazelas(com(), ['ferida']), ['pegandofogo']);
    expect(feridasDe(s)).toBe(2);
    expect(peDoTurno(s)).toBe(8);
    expect(contas(acabaTurnoSozinho(s)).pe).toBe(8);
    expect(feridasDe(semMazela(semMazela(s, 'ferida'), 'ferida'))).toBe(0);
  });

  it('a Fome corta a cura, e a cura sai de onde há mais', () => {
    let s = sofre(sofre(com(), 'torso', 3), 'bdir', 1);
    expect(curaIgual(s, 3)).toEqual({ torso: 3 });
    s = cura(s, curaIgual(s, 9));
    expect(contas(s).pe).toBe(0);
    expect(quantoCura({ ...s, maz: { fome: true } }, 5)).toBe(2);
    expect(quantoCura({ ...s, maz: { fome: true } }, 5, true)).toBe(5);
  });

  it('as Mazelas mudam a Zona, a Proteção e a Velocidade', () => {
    const s = com();
    expect(dificuldade(comMazelas(s, ['nausea']), 'fisico')).toEqual({
      zona: 'aumentada',
      por: 'Náusea',
    });
    expect(dificuldade(comMazelas(s, ['nochao']), 'outro').zona).toBe('normal');
    expect(contas(comMazelas(s, ['semreacao'])).protecao).toBe(0);
    expect(contas(comMazelas(s, ['lentidao'])).velocidade).toBe(
      Math.max(1, Math.floor(contas(s).velocidade / 2)),
    );
    const velho = { ...s, habil: [{ n: 'Cão Velho: Náusea', e: '' }] };
    expect(comMazelas(velho, ['nausea']).maz.nausea).toBeUndefined();
  });

  it('a Voracidade dobra a Dor só no primeiro dano do combate', () => {
    const s = { ...com(), tensao: true };
    const { dor } = contas(s);
    expect(somaDoDano(s)).toBe(dor * 2);
    expect(somaDoDano(comDanoFeito(s))).toBe(dor);
    expect(somaDoDano(comecaOutra(comDanoFeito(s), 'Cena'))).toBe(dor * 2);
  });

  it('a terceira Falha Extrema acaba com a prótese', () => {
    let s = comProtese(com(), 'bdir', do_('Prótese'));
    s = falhaNaRegiao(falhaNaRegiao(s, 'bdir'), 'bdir');
    expect(s.estresse.bdir.c).toBe(0);
    expect(falhaNaRegiao(s, 'bdir').estresse.bdir).toMatchObject({ c: 5, m: 5 });
    expect(falhaNaRegiao(s, 'torso')).toBe(s);
  });

  it('cai e volta com metade do limite', () => {
    const s = foraDeAcao(com());
    expect(s).toMatchObject({ foa: 1, maz: { nochao: true, semreacao: true } });
    expect(volta(s, {}).maz).toMatchObject({ nochao: true, semreacao: false });
  });

  it('o bônus do Conhecimento é livre, e o original continua ali', () => {
    const s = { ...com(), conh: { duelo: true } };
    expect(bonusDe(s, 'duelo')).toMatchObject({ original: 2, valor: 2 });
    const mudado = comBonus(comBonus(s, 'duelo', 17), 'saber', -3);
    expect(bonusDe(mudado, 'duelo')).toMatchObject({ original: 2, valor: 17 });
    expect(bonusDe(mudado, 'saber')).toMatchObject({ original: 0, valor: -3 });
    expect(doTexto(emTexto(mudado), '')).toEqual(mudado);
    const volta = comBonus(mudado, 'duelo', 2);
    expect(bonusDe(volta, 'duelo').valor).toBe(2);
    expect(volta.conhMais).not.toHaveProperty('duelo');
  });

  it('o PE que não cabe vai para outra parte, e não some', () => {
    const s = com();
    const { m } = s.estresse.bdir;
    const depois = acumula(s, 'bdir', m + 2, 'torso');
    expect(depois.estresse.bdir.c).toBe(m);
    expect(depois.estresse.torso.c).toBe(2);
    expect(contas(acumula(s, 'bdir', m + 3)).pe).toBe(m + 3);
  });

  it('o Descanso cura mais quando é melhor, e a Fome corta', () => {
    const s = com();
    expect(curaDoDescanso(s, 10) - curaDoDescanso(s, 0)).toBe(10);
    const faminta = { ...s, maz: { fome: true } };
    expect(curaDoDescanso(faminta, 10)).toBe(Math.floor(curaDoDescanso(s, 10) / 2));
  });

  it('a gambiarra dura uma Cena, e o equipamento sofre 2 PE', () => {
    const s = com(do_('Lâmina Longa', { eq: true }));
    const [mod] = modsDaGambiarra(s.inv[0]);
    const com_ = comGambiarra(s, 0, mod.n);
    expect(com_.inv[0]).toMatchObject({ mods: [mod.n], ga: mod.n });
    expect(modsDaGambiarra(com_.inv[0])).toEqual([]);
    expect(doTexto(emTexto(com_), '')).toEqual(com_);
    const depois = comecaOutra(com_, 'Cena').inv[0];
    expect(depois.mods ?? []).toEqual([]);
    expect(depois.dc).toBe(s.inv[0].dc - 2);
  });

  it('fabricar gasta os Recursos', () => {
    const preco = (nome: string) => {
      for (const [grupo, itens] of EQUIPAMENTOS) {
        const item = itens.find(({ n }) => n === nome);
        if (item) return custoDeFabricar({ item, grupo });
      }
      return undefined;
    };
    expect([preco('Lâmina Longa'), preco('Recurso')]).toEqual([6, null]);
    const s = fabrica(com(do_('Recurso', { q: 8 })), do_('Lâmina Longa'), 6);
    expect(quantosDe(s, 'Recurso')).toBe(2);
    expect(quantosDe(s, 'Lâmina Longa')).toBe(1);
    const economica = { ...s, habil: [{ n: 'Economia de Materiais: Armas', e: '' }] };
    expect([comEconomia(economica, 'Armas', 6), comEconomia(economica, 'Armas', 1)]).toEqual([
      5, 1,
    ]);
  });

  it('completa o limite sem desfazer a divisão', () => {
    const s = com();
    const menos = { ...s, estresse: { ...s.estresse, torso: { c: 0, m: 1, stage: 0 } } };
    expect(contas(completaLimite(menos)).distribuido).toBe(contas(s).limite);
    expect(completaLimite(s).estresse).toEqual(s.estresse);
  });
});

describe('fichas de antes', () => {
  it('a prótese solta vai para o membro, e o bônus posto à mão não conta duas vezes', () => {
    const nova = com(do_('Prótese', { t: 0 }), do_('Escudo Leve', { eq: true }));
    const { equipa: _, ...velha } = {
      ...nova,
      pros: { besq: 'Prótese' },
      protbonus: 1,
      estresse: { ...nova.estresse, besq: { c: 1, m: 5, stage: 0 } },
    };
    const lida = doTexto(emTexto(velha as Ficha), '');
    expect(lida?.inv[0].em).toBe('besq');
    expect(lida?.protbonus).toBe(0);
    expect(doTexto(emTexto({ ...nova, protbonus: 1 }), '')?.protbonus).toBe(1);
  });

  it('guarda os usos, as modificações e o combate', () => {
    const s: Ficha = {
      ...com(do_('Lâmina Curta', { mods: ['Mortal'], ac: 2, fe: 1, u: 1 }), do_('Ração', { q: 3 })),
      tensao: true,
      feridas: 2,
      curado: 4,
    };
    expect(doTexto(emTexto(s), '')).toEqual(s);
  });
});
