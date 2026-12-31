import { describe, expect, it } from 'vitest';
import {
  aprende,
  aprendeEm,
  comEvolucoes,
  DIFICULDADES,
  escolhasDe,
  escolheEm,
  evolui,
  obtem,
  qualDe,
  semHabilidade,
  semNenhuma,
} from './evolucao';
import { doTexto, emTexto } from './guarda';
import { GERAIS, PAPEIS } from './papeis';
import { comPe, contas, divideLimite, fichaNova, itemNovo, somaDoDano } from './regras';
import { comUsos, recomeca, usosDe } from './usos';
import type { Ficha } from './tipos';

const geral = (nome: string) => {
  const hab = GERAIS.find(([n]) => n.startsWith(nome));
  if (!hab) throw new Error(nome);
  return hab;
};
const rica = (parte: Partial<Ficha> = {}): Ficha =>
  divideLimite({ ...fichaNova(), carne: 6, forca: 4, evol: 9, ...parte });

describe('a evolução', () => {
  it('a Missão rende 1 mais a dificuldade', () => {
    expect(DIFICULDADES.map(([, quantas]) => quantas)).toEqual([2, 3, 4]);
    const s = comEvolucoes(fichaNova(), 3);
    expect(s.evol).toBe(3);
    expect(doTexto(emTexto(s), '')?.evol).toBe(3);
  });

  it('uma Única do Papel gasta uma, e só entra uma vez', () => {
    const [papel] = PAPEIS;
    const s = evolui(rica(), papel.un[0]);
    expect(s.evol).toBe(8);
    expect(s.habsel).toEqual({ [papel.un[0][0]]: true });
    expect(evolui(s, papel.un[0])).toBe(s);
    const sem = rica({ evol: 0 });
    expect(evolui(sem, papel.un[0])).toBe(sem);
  });

  it('Aprimoramento soma 4 ao limite, já dividido no corpo, até 5 vezes', () => {
    let s = rica();
    const antes = contas(s).limite;
    for (let i = 0; i < 7; i++) s = evolui(s, geral('Aprimoramento'));
    expect(contas(s)).toMatchObject({ limite: antes + 20, distribuido: antes + 20 });
    expect(s.evol).toBe(4);
  });

  it('Aumento de Atributo dá 3 pontos, e Peso Pesado soma no golpe de perto', () => {
    expect(contas(evolui(rica(), geral('Aumento'))).pontosTotais).toBe(13);
    const s = evolui(rica(), geral('Peso Pesado'));
    const longe = itemNovo({ ef: '1d6 PE · Alc 3' });
    expect(somaDoDano(s)).toBe(contas(s).dor + 3);
    expect(somaDoDano(s, longe)).toBe(contas(s).dor);
  });

  it('Sabe-tudo dá a especialidade, ou reforça a que já tem, até 3 vezes', () => {
    const sabe = geral('Sabe-tudo');
    expect(evolui(rica(), sabe).evol).toBe(9);
    let s = rica();
    const antes = contas(s).especialidades;
    for (let i = 0; i < 4; i++) s = evolui(s, sabe, 'Duelo');
    expect(s.habil.map(({ n }) => n)).toEqual([
      'Sabe-tudo: Duelo',
      'Sabe-tudo: Duelo +1',
      'Sabe-tudo: Duelo +1',
    ]);
    expect(s.conh).toEqual({ duelo: true });
    expect(contas(s).especialidades).toBe(antes + 1);
    expect(escolhasDe(s, sabe[0])).not.toContain('Duelo');
  });

  it('Cão Velho pede uma Mazela diferente a cada vez', () => {
    const cao = geral('Cão Velho');
    const s = evolui(evolui(rica(), cao, 'Náusea'), cao, 'Náusea');
    expect(s.habil).toHaveLength(1);
    expect(evolui(evolui(s, cao, 'Lentidão'), cao, 'Carne Fraca').habil).toHaveLength(2);
  });

  it('Aprender com a Prática traz a de outro Papel', () => {
    const s = aprende(rica(), PAPEIS[2].un[1]);
    expect(s).toMatchObject({ evol: 8, habil: [{ n: PAPEIS[2].un[1][0] }] });
  });

  it('posta à mão, a escolha é feita depois, trocada e desfeita', () => {
    const base = rica({ evol: 0, conh: { duelo: true } });
    const pura = obtem(obtem(base, geral('Peso Pesado')), geral('Sabe-tudo'));
    expect(pura.habil[1].n).toBe('Sabe-tudo (Passivo)');
    const social = escolheEm(pura, 1, 'Social');
    expect(social.habil[1].n).toBe('Sabe-tudo: Social');
    expect(social.conh).toEqual({ duelo: true, social: true });
    // Trocar desfaz a especialidade que ela tinha dado, não a que a Persona já tinha.
    const duelo = escolheEm(social, 1, 'Duelo');
    expect(duelo.habil.map(({ n }) => n)).toEqual(['Peso Pesado (Passivo)', 'Sabe-tudo: Duelo +1']);
    expect(duelo.conh).toEqual({ duelo: true, social: false });
    expect(semHabilidade(duelo, 1).conh.duelo).toBe(true);
    expect(semHabilidade(social, 1).conh.social).toBe(false);
    expect(escolheEm(social, 1, '').habil[1].n).toBe('Sabe-tudo (Passivo)');
  });

  it('Aprender com a Prática vira a Habilidade escolhida', () => {
    const s = obtem(rica(), geral('Aprender'));
    expect(aprendeEm(s, 0, PAPEIS[3].un[2]).habil.map(({ n }) => n)).toEqual([PAPEIS[3].un[2][0]]);
  });

  it('Economia pede o tipo: um na marcada, outro na segunda vez', () => {
    const s = rica({ papel: 'quem_produz' });
    const economia = PAPEIS.flatMap(({ un }) => un).find(([n]) => n.startsWith('Economia'));
    if (!economia) throw new Error('sem Economia');
    expect(evolui(s, economia)).toBe(s);
    const uma = evolui(s, economia, 'Armas');
    expect(qualDe(uma, economia[0])).toBe('Armas');
    expect(escolhasDe(uma, economia[0])).not.toContain('Armas');
    const duas = evolui(uma, economia, 'Proteções');
    expect(duas.habil.map(({ n }) => n)).toEqual(['Economia de Materiais: Proteções']);
    expect(evolui(duas, economia, 'Utilidades')).toBe(duas);
    expect(doTexto(emTexto(duas), '')).toEqual(duas);
  });

  it('tirar o Aprimoramento devolve o limite que ele deu', () => {
    const antes = rica();
    const com = obtem(obtem(antes, geral('Aprimoramento')), geral('Aprimoramento'));
    const sem = semNenhuma(com, geral('Aprimoramento')[0]);
    expect(sem.habil).toEqual([]);
    expect(contas(sem).distribuido).toBe(contas(antes).limite);
  });
});

describe('os usos', () => {
  it('seguem o Fôlego e voltam na hora certa', () => {
    const s = rica({ papel: 'quem_cuida', determinacao: 4 });
    const c = contas(s);
    expect(usosDe(s, c, 'Ajudar os Necessitados (2PA)')).toMatchObject({ total: 6, gastos: 0 });
    expect(usosDe(s, c, 'Bálsamo (1PA)')).toBeNull();
    const gasta = comUsos(comUsos(s, 'Ajudar os Necessitados', 2), 'Abrir Feridas', 1);
    expect(doTexto(emTexto(gasta), '')?.usos).toEqual(gasta.usos);
    expect(recomeca(gasta, 'Cena').usos).toEqual({ 'Ajudar os Necessitados': 2 });
    expect(recomeca(gasta, 'Descanso').usos).toEqual({});
  });

  it('a Companhia é uma região de 5, soma pelo tipo e volta na outra Cena', () => {
    const sem = rica({ papel: 'quem_comanda' });
    const com = { ...sem, companhia: { n: 'Rex', t: 'Guardiã', con: 'Rastro', c: 0 } };
    expect(contas(com).protecao).toBe(contas(sem).protecao + 1);
    expect(contas(com).total).toBe(contas(sem).total + 5);
    const caida = comPe(com, 'companhia', 9);
    expect(contas(caida).pe).toBe(5);
    expect(doTexto(emTexto(caida), '')).toEqual(caida);
    expect(recomeca(caida, 'Cena').companhia?.c).toBe(4);
    expect(contas({ ...com, papel: 'quem_age' }).total).toBe(
      contas({ ...sem, papel: 'quem_age' }).total,
    );
  });
});
