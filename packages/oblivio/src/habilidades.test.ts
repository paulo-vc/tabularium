import { describe, expect, it } from 'vitest';
import { comAriete, daAmeaca, daFicha, jogaNoPalco, MESA_VAZIA, mudaCena, nasFichas } from './cena';
import { AMEACAS } from './ameacas';
import { leArquivo, leMesa, emTexto } from './guarda';
import { habilidadesDe, jeitosDe, noPalcoDe, quemProtege } from './habilidades';
import { comPe, contas, divideLimite, fichaNova } from './regras';
import type { Ficha, Jogada, Mesa } from './tipos';

const persona = (papel: string, mais: Partial<Ficha> = {}): Ficha =>
  divideLimite({ ...fichaNova(), papel, ...mais });
const rato = { ...daAmeaca(AMEACAS[0], 'r'), prot: 6, protM: 6, lim: 20, pe: 0 };
const cena = (fichas: Record<string, Ficha>, mais: Partial<Mesa> = {}): Mesa => ({
  ...mudaCena({ ...MESA_VAZIA, ini: 'fila' }, () => [
    ...Object.entries(fichas).map(([id, f]) => daFicha(id, f, `p-${id}`)),
    rato,
  ]),
  ...mais,
});

describe('Habilidades no palco', () => {
  it('junta a do Papel, as Únicas marcadas, as adquiridas e a emprestada', () => {
    const s = persona('quem_cuida', {
      mente: 6,
      habsel: { 'Bálsamo (1PA)': true },
      habil: [
        { n: 'Pegar Emprestado: Estocada (2PA)', e: '' },
        { n: 'Sopro', e: '' },
      ],
      noPalco: { Sopro: { ef: 'dano', d: '2d6', pa: 3, al: '2', direto: true } },
    });
    expect(habilidadesDe(s).map(({ n }) => n)).toContain('Estocada');
    expect(jeitosDe(s).map(({ n }) => n)).toEqual(['Estocada']);
    expect(noPalcoDe(s)).toMatchObject([
      { n: 'Ajudar os Necessitados', pa: 2, al: '1', em: 'nosso', efeito: { t: 'cura', d: '3' } },
      { n: 'Bálsamo', emMim: true },
      { n: 'Sopro', em: 'outro', efeito: { t: 'dano', d: '2d6', direto: true } },
    ]);
    expect(leArquivo(emTexto(s))?.fichas[0].noPalco).toEqual(s.noPalco);
  });

  it('a cura e as Mazelas mudam a ficha de quem recebe, e não a de quem usa', () => {
    const ferida = comPe(persona('quem_age'), 'torso', 2);
    const fichas = [
      { id: 'a', f: comPe(persona('quem_cuida'), 'torso', 2) },
      { id: 'b', f: { ...ferida, maz: { nausea: true } } },
    ];
    const m = cena({ a: fichas[0].f, b: fichas[1].f });
    const curar: Jogada = { t: 'curar', para: ['p-a', 'p-b'], pe: 2, g: 'Última Esperança' };
    const curadas = nasFichas(m, curar, 'a', fichas, ['a', 'b']);
    expect(curadas.map(({ id, f }) => [id, contas(f).pe])).toEqual([['b', 0]]);
    expect(jogaNoPalco(m, 'a', curar).lance).toMatchObject({ t: 'cura', para: 'p-a' });
    const tira = { t: 'marcar', para: 'p-b', k: 'nausea', poe: false, g: 'Bálsamo' } as const;
    expect(nasFichas(m, tira, 'a', fichas)[0].f.maz.nausea).toBe(false);
    const poe = { t: 'marcar', para: 'r', k: 'nochao', poe: true, g: 'Ponto Fraco' } as const;
    expect(jogaNoPalco(m, 'a', poe).ps.at(-1)?.maz).toEqual(['No Chão']);
    // Causar PE em quem joga continua com Quem Narra.
    const bate = { t: 'ferir', para: 'p-b', prot: 0, pe: 3, direto: true } as const;
    expect(nasFichas(m, bate, 'a', fichas, ['a', 'b'])).toEqual([]);
    expect(jogaNoPalco(m, 'a', bate, ['a', 'b'])).toBe(m);
  });

  it('o dano para na Proteção, a não ser que passe por ela ou que o palco só represente', () => {
    const m = cena({ a: persona('quem_age') });
    const golpe = { t: 'ferir', para: 'r', prot: 0, pe: 4 } as const;
    expect(jogaNoPalco(m, 'a', golpe).ps.at(-1)?.pe).toBe(0);
    expect(jogaNoPalco(m, 'a', { ...golpe, direto: true }).ps.at(-1)).toMatchObject({
      pe: 4,
      prot: 6,
    });
    const mao = { ...m, mao: true };
    expect(jogaNoPalco(mao, 'a', golpe).ps.at(-1)?.pe).toBe(4);
    expect(jogaNoPalco(mao, 'a', { ...golpe, pe: 0 }).lance).toMatchObject({ x: '', t: 'nada' });
    expect(leMesa(JSON.parse(JSON.stringify(mao))).mao).toBe(true);
  });

  it('o Aríete zera a Proteção de quem usa, e a do alvo se cair à metade', () => {
    const m = cena({ a: persona('quem_protege') });
    expect(comAriete(m, 'p-a', 'r', 2).prot).toBe(2);
    const { mesa, prot } = comAriete(m, 'p-a', 'r', 3);
    expect([prot, mesa.ps[0].prot]).toEqual([6, 0]);
  });

  it('a Proteção a mais dura a Cena, e quem está na frente segura o golpe', () => {
    const [frente, atras] = [persona('quem_protege', { carne: 6 }), persona('quem_sabe')];
    const m = cena({ a: frente, b: atras });
    const mais = jogaNoPalco(m, 'b', { t: 'proteger', para: 'p-a', prot: 2, g: 'x' });
    expect(mais.ps[0]).toMatchObject({ mais: 2, prot: m.ps[0].prot + 2 });
    expect(leMesa(JSON.parse(JSON.stringify(mais))).ps[0].mais).toBe(2);
    const dona = ({ ficha }: { ficha?: string | undefined }) =>
      ficha === 'a' ? frente : ficha === 'b' ? atras : undefined;
    expect(quemProtege(m, m.ps[1], dona, 'Escudo Humano')?.um.id).toBe('p-a');
    expect(quemProtege(m, m.ps[0], dona, 'Escudo Humano')).toBeUndefined();
    const caido = { ...frente, maz: { nochao: true } };
    expect(
      quemProtege(m, m.ps[1], (um) => (um.ficha === 'a' ? caido : dona(um)), 'Escudo Humano'),
    ).toBeUndefined();
  });
});
