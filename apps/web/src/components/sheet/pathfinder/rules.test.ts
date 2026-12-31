import type { DerivedValues, ListItem, SheetValues } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import weapons from './livro/armas.json';
import feats from './livro/talentos.json';
import spells from './livro/magias.json';
import {
  ANCESTRIES,
  BACKGROUNDS,
  boost,
  castSpell,
  chooseClass,
  CLASSES,
  classSlots,
  criticalDamage,
  findClass,
  firstAttributes,
  heal,
  heightened,
  isBlank,
  levelGains,
  levelChanges,
  missingFeats,
  multipleAttack,
  recovery,
  rest,
  setValued,
  SKILLS,
  strike,
  takeDamage,
  wearArmor,
  withStrikes,
  type ClassData,
} from './rules';

const derived = (pv = 20, moribundo = 4): DerivedValues =>
  ({
    computed: {},
    resourceMax: { pv: { ok: true, value: pv }, moribundo: { ok: true, value: moribundo } },
  }) as unknown as DerivedValues;
const item = (values: Record<string, unknown>): ListItem => ({ id: 'a', values }) as ListItem;
const get = (name: string) => findClass(name) as ClassData;

describe('dados do livro', () => {
  it('classes, ancestralidades e formações usam perícias e graus que existem', () => {
    const skills = new Set(SKILLS.map(({ id }) => id));
    expect(CLASSES.length).toBeGreaterThanOrEqual(23);
    for (const entry of CLASSES) {
      expect(entry.treinadas.every((id) => skills.has(id))).toBe(true);
      expect(entry.pv).toBeGreaterThanOrEqual(6);
      expect(entry.chave.length).toBeGreaterThan(0);
    }
    for (const entry of BACKGROUNDS) expect(skills.has(entry.pericia)).toBe(true);
    for (const entry of ANCESTRIES) expect(entry.herancas.length + entry.pv).toBeGreaterThan(5);
  });
  it('cada linha do livro tem nome e nível', () => {
    for (const line of [...feats, ...spells]) {
      const [name, , level] = line.split('|');
      expect(name).toBeTruthy();
      expect(level).toMatch(/^\d+$/);
    }
    for (const line of weapons) expect(line.split('|')[3]).toMatch(/^\d*(d\d+)?$/);
  });
});

describe('personagem', () => {
  it('atributos do 1º nível somam as origens e tiram a falha', () => {
    const elf = ANCESTRIES.find(({ id }) => id === 'elfo');
    expect(
      firstAttributes(elf, {
        ancestralidade: ['sab'],
        formacao: ['int', 'des'],
        classe: 'int',
        livres: ['int', 'des', 'con', 'sab'],
      }),
    ).toEqual({ for: 0, des: 3, con: 0, int: 4, sab: 2, car: 0 });
  });
  it('acima de +4, o aumento vale meio', () => {
    const first = boost({ for: 4, des: 1 }, ['for', 'des']);
    expect(first).toEqual({ des: 2, meios_aumentos: ['for'] });
    expect(boost({ for: 4, ...first } as SheetValues, ['for'])).toEqual({
      for: 5,
      meios_aumentos: [],
    });
  });
  it('a classe dá PV, proficiências, perícias e espaços', () => {
    const changes = chooseClass({ nivel: 1 }, get('Mago'));
    expect(changes).toMatchObject({
      pv_classe: 6,
      atributo_chave: 'int',
      prof_vontade: 'especialista',
      prof_magia: 'treinado',
      prof_arcanismo: 'treinado',
      espacos_max_1: 3,
      espacos_1: { current: 3 },
      tradicao: 'arcana',
    });
    expect(chooseClass({ nivel: 1 }, get('Guerreiro'))).toMatchObject({
      prof_marcial: 'especialista',
      prof_armadura: 'treinado',
    });
  });
  it('espaços por nível: cheio, repertório maior e só os dois graus mais altos', () => {
    expect(classSlots(get('Clérigo'), 5).slice(0, 4)).toEqual([3, 3, 2, 0]);
    expect(classSlots(get('Feiticeiro'), 20)).toEqual([4, 4, 4, 4, 4, 4, 4, 4, 4, 1]);
    const summoner = get('Invocador');
    expect(classSlots(summoner, 1).slice(0, 3)).toEqual([1, 0, 0]);
    expect(classSlots(summoner, 4).slice(0, 3)).toEqual([2, 2, 0]);
    expect(classSlots(summoner, 5).slice(0, 4)).toEqual([0, 2, 2, 0]);
    expect(classSlots(get('Guerreiro'), 20).every((max) => max === 0)).toBe(true);
  });
  it('mudar de nível acompanha a classe, desconta o XP e não tira grau de talento', () => {
    const values: SheetValues = {
      classe: 'Alquimista',
      nivel: 6,
      px: 1040,
      prof_fortitude: 'mestre',
      prof_simples: 'treinado',
      prof_vontade: 'treinado',
    };
    const up = levelChanges(values, 7);
    expect(up).toMatchObject({
      nivel: 7,
      px: 40,
      prof_simples: 'especialista',
      prof_vontade: 'especialista',
    });
    expect(up.prof_fortitude ?? 'mestre').toBe('mestre');
    const down = levelChanges({ ...values, ...up } as SheetValues, 6);
    expect(down).toMatchObject({ nivel: 6, prof_simples: 'treinado' });
    expect(down.px).toBeUndefined();
  });
  it('mostra os talentos que faltam em cada nível', () => {
    expect(levelGains(get('Guerreiro'), 5)).toMatchObject({ boosts: true, skill: true });
    const values: SheetValues = {
      classe: 'Guerreiro',
      nivel: 1,
      talentos: [item({ nome: 'X', tipo: 'classe', nivel: 1 })],
    };
    expect(missingFeats(values, 1)).toEqual(['ancestralidade']);
    // Classe escrita à mão: o ritmo comum.
    expect(levelGains(undefined, 2).feats).toEqual(['classe', 'pericia']);
  });
  it('ficha em branco', () => {
    expect(isBlank({})).toBe(true);
    expect(isBlank({ classe: 'Bardo' })).toBe(false);
    expect(isBlank({ for: 2 })).toBe(false);
  });
});

describe('golpes', () => {
  const sword = item({
    auto: true,
    categoria: 'marcial',
    atributo: 'for',
    soma_for: 'inteira',
    dado: '1d8',
    potencia: 1,
    golpeadora: 1,
    tracos: 'versátil P',
  });
  it('conta o bônus, as runas e a especialização', () => {
    const values: SheetValues = {
      classe: 'Guerreiro',
      nivel: 7,
      for: 4,
      prof_marcial: 'mestre',
      ataques: [sword],
    };
    expect(strike(values, sword)).toEqual({ bonus: 4 + 6 + 7 + 1, damage: '2d8+7' });
    expect(withStrikes(values, { for: 5 }).ataques).toMatchObject([
      { values: { bonus: 19, dano: '2d8+8' } },
    ]);
  });
  it('o golpe escrito à mão fica como está', () => {
    const club = item({ bonus: 3, dano: '1d6' });
    expect(strike({ nivel: 9, for: 5 }, club)).toEqual({ bonus: 3, damage: '1d6' });
    expect(withStrikes({ ataques: [club] }, { nivel: 2 })).toEqual({ nivel: 2 });
  });
  it('saberes acompanham o nível, menos os escritos à mão', () => {
    const lore = item({ nome: 'Guerra', grau: 'treinado', bonus: 5 });
    expect(withStrikes({ nivel: 1, int: 2, saberes: [lore] }, { nivel: 2 }).saberes).toMatchObject([
      { values: { bonus: 6 } },
    ]);
    const own = item({ nome: 'Guerra', grau: 'treinado', bonus: 9 });
    expect(withStrikes({ nivel: 1, int: 2, saberes: [own] }, { nivel: 2 })).toEqual({ nivel: 2 });
  });
  it('penalidade por ataque múltiplo, crítico, mortal e fatal', () => {
    expect(multipleAttack(sword, 2)).toBe(-10);
    expect(multipleAttack(item({ tracos: 'acuidade, ágil' }), 1)).toBe(-4);
    expect(criticalDamage('2d8+7', 'versátil P')).toBe('4d8+14');
    expect(criticalDamage('1d8-1', 'mortal d10', 2)).toBe('2d8-2+2d10');
    expect(criticalDamage('1d6+2', 'fatal d10')).toBe('2d10+4+1d10');
  });
});

describe('vida e condições', () => {
  it('o dano gasta os temporários; em 0 fica Moribundo, e a cura deixa Ferido', () => {
    const values: SheetValues = { pv: { current: 10 }, pv_temp: 4 };
    expect(takeDamage(values, derived(), 3)).toEqual({ pv_temp: 1 });
    expect(takeDamage(values, derived(), 30, true)).toEqual({
      pv_temp: 0,
      pv: { current: 0 },
      moribundo: { current: 2 },
    });
    expect(
      heal({ pv: { current: 0 }, moribundo: { current: 2 }, ferido: 1 }, derived(), 50),
    ).toEqual({ pv: { current: 20 }, moribundo: { current: 0 }, ferido: 2 });
  });
  it('teste de recuperação', () => {
    const values: SheetValues = { moribundo: { current: 2 } };
    expect(recovery(values, derived(), 12)).toEqual({ moribundo: { current: 1 } });
    expect(recovery(values, derived(), 11)).toEqual({ moribundo: { current: 3 } });
    expect(recovery(values, derived(), 20)).toEqual({ moribundo: { current: 0 }, ferido: 1 });
    expect(recovery(values, derived(), 1)).toEqual({ moribundo: { current: 4 } });
  });
  it('dormir devolve PV, magias e foco, e baixa Drenado e Condenado', () => {
    expect(
      rest(
        {
          nivel: 3,
          con: 2,
          pv: { current: 5 },
          drenado: 1,
          condenado: 1,
          condicoes: ['fatigado', 'caido'],
          espacos_max_1: 3,
          espacos_1: { current: 0 },
          magias: [item({ nivel: 1, usada: true })],
        },
        derived(),
      ),
    ).toMatchObject({
      pv: { current: 11 },
      drenado: 0,
      condenado: 0,
      condicoes: ['caido'],
      espacos_1: { current: 3 },
      magias: [{ values: { usada: false } }],
    });
  });
  it('a condição marcada na lista antiga passa a ter número', () => {
    expect(setValued({ condicoes: ['amedrontado', 'caido'] }, 'amedrontado', 2)).toEqual({
      amedrontado: 2,
      condicoes: ['caido'],
    });
  });
});

describe('magias e armadura', () => {
  it('conjurar gasta o espaço, o foco ou nada', () => {
    const spell = item({ nivel: 1, preparada: true });
    const values: SheetValues = { espacos_1: { current: 1 }, magias: [spell] };
    expect(castSpell(values, spell, 1)).toMatchObject({
      espacos_1: { current: 0 },
      magias: [{ values: { usada: true } }],
    });
    expect(castSpell({ ...values, espontanea: true }, spell, 1)).toEqual({
      espacos_1: { current: 0 },
    });
    expect(castSpell({}, spell, 1)).toBeNull();
    expect(castSpell({}, item({ nivel: 0 }), 0)).toEqual({});
    expect(castSpell({ foco: { current: 1 } }, item({ nivel: 1, foco: true }), 1)).toEqual({
      foco: { current: 0 },
    });
  });
  it('a magia elevada ganha dados', () => {
    const text = '6d6 de dano de fogo.\nElevada (+1): Mais 2d6 de dano.';
    expect(heightened('6d6', text, 2)).toBe('10d6');
    expect(heightened('6d6', text, 0)).toBe('6d6');
    expect(heightened('2d8', 'Elevada (+2): Mais 1d8.', 3)).toBe('3d8');
    expect(heightened('2d8', 'Sem elevar.', 3)).toBe('2d8');
  });
  it('Força bastante tira a penalidade da armadura', () => {
    const plate = {
      name: 'Placas',
      type: 'pesada' as const,
      bonus: 6,
      cap: 0,
      strength: 4,
      check: 3,
      speed: 3,
      hardness: 0,
      hp: 0,
    };
    expect(wearArmor({ for: 1, prof_pesada: 'treinado' }, plate)).toMatchObject({
      pen_armadura: 3,
      pen_deslocamento: 3,
      limite_des: 0,
      prof_armadura: 'treinado',
    });
    expect(wearArmor({ for: 4 }, plate)).toMatchObject({ pen_armadura: 0, pen_deslocamento: 1.5 });
  });
});
