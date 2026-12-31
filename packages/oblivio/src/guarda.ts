/* O texto da ficha: o mesmo formato do arquivo JSON da página dela. */
import { MODIFICACOES } from './equipamento';
import { catalogoDe, protecaoDosItens } from './itens';
import { ACHA_AMEACA, ARQUETIPOS } from './ameacas';
import { acomoda, LUGARES } from './cena';
import { ZONAS } from './dados';
import { PAPEIS } from './papeis';
import { fichaNova, itemNovo, MEMBROS, novoId, REGIOES, PE_DA_PROTESE } from './regras';
import { CONHECIMENTOS, MAZELAS } from './textos';
import { PE_DA_COMPANHIA } from './usos';
import { LETRAS, temaDe } from './temas';
import type {
  GolpeNoAr,
  HabilidadePreparada,
  Ajuste,
  Ameaca,
  Atributo,
  Criado,
  Estresse,
  Ficha,
  Guardada,
  Mesa,
  NaCena,
  Regiao,
  Zona,
} from './tipos';

const APP = 'oblivio';
export const NADA_CRIADO: Criado = { am: [], fi: [] };

type Solto = Record<string, unknown>;
const solto = (valor: unknown): Solto =>
  valor && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Solto) : {};
const soltos = (valor: unknown): Solto[] =>
  (Array.isArray(valor) ? (valor as unknown[]) : [])
    .filter((item) => !!item && typeof item === 'object')
    .map(solto);
const texto = (valor: unknown, limite = 600) =>
  typeof valor === 'string'
    ? valor.slice(0, limite)
    : typeof valor === 'number'
      ? String(valor)
      : '';
/** A página guarda números como texto. */
const numero = (valor: unknown, maior: number, senao = 0, menor = 0) => {
  const lido = typeof valor === 'string' ? parseInt(valor, 10) : valor;
  return typeof lido === 'number' && Number.isFinite(lido)
    ? Math.max(menor, Math.min(maior, Math.trunc(lido)))
    : senao;
};
const talvez = (valor: unknown) =>
  valor === null || valor === undefined || valor === '' ? null : numero(valor, 999);
const marcas = (valor: unknown): Record<string, boolean> =>
  Object.fromEntries(
    Object.entries(solto(valor))
      .filter(([, marcada]) => marcada === true)
      .map(([chave]) => [chave.slice(0, 80), true]),
  );
/** Uma imagem dentro do próprio arquivo; de outro lugar, não. */
const imagem = (valor: unknown) =>
  typeof valor === 'string' && /^data:image\/(jpeg|png|webp);/.test(valor) ? valor : '';
const zona = (valor: unknown): Zona => ZONAS.find(([chave]) => chave === valor)?.[0] ?? 'normal';

const leAjuste = (valor: unknown): Ajuste => {
  const lido = solto(valor);
  const letra = (nome: unknown) => LETRAS.find((cada) => cada === nome);
  const ajuste: Ajuste = {};
  const ft = letra(lido.ft);
  const fb = letra(lido.fb);
  if (ft) ajuste.ft = ft;
  if (fb) ajuste.fb = fb;
  if (lido.tam !== undefined) ajuste.tam = numero(lido.tam, 130, 100, 80);
  if (lido.par === true) ajuste.par = true;
  if (lido.fx === true) ajuste.fx = true;
  if (imagem(lido.fun)) ajuste.fun = imagem(lido.fun);
  return ajuste;
};

function leBonus(valor: unknown): Pick<Ficha, 'conhMais'> {
  const lido = solto(valor);
  const mais = CONHECIMENTOS.map(({ k }) => [k, numero(lido[k], 198, 0, -198)] as const).filter(
    ([, quanto]) => quanto,
  );
  return mais.length ? { conhMais: Object.fromEntries(mais) } : {};
}

function leEscolhas(lido: Record<string, unknown>): Pick<Ficha, 'quais' | 'usos' | 'companhia'> {
  const pares = (valor: unknown) => Object.entries(solto(valor)).slice(0, 40);
  const quais = pares(lido.quais).map(([k, v]) => [k.slice(0, 80), texto(v, 120)]);
  const usos = pares(lido.usos).map(([k, v]) => [k.slice(0, 80), numero(v, 99)]);
  const companhia = solto(lido.companhia);
  return {
    ...(quais.length ? { quais: Object.fromEntries(quais) } : {}),
    ...(usos.length ? { usos: Object.fromEntries(usos) } : {}),
    ...(texto(companhia.t)
      ? {
          companhia: {
            n: texto(companhia.n, 80),
            t: texto(companhia.t, 40),
            con: texto(companhia.con, 40),
            c: numero(companhia.c, PE_DA_COMPANHIA),
            ...(texto(companhia.leva) ? { leva: texto(companhia.leva, 80) } : {}),
            ...(numero(companhia.prot, 99) ? { prot: numero(companhia.prot, 99) } : {}),
          },
        }
      : {}),
  };
}

/**
 * Fichas de antes: a prótese da mochila se liga ao membro, e o bônus de Proteção que a pessoa punha à
 * mão pelo equipamento sai, porque agora ele entra na conta.
 */
function acerta(s: Ficha, nova: boolean): Ficha {
  const inv = [...s.inv];
  for (const k of MEMBROS) {
    if (!s.pros[k] || inv.some(({ em }) => em === k)) continue;
    const i = inv.findIndex(({ pros, em, n }) => pros && !em && (n || 'Prótese') === s.pros[k]);
    if (i >= 0) inv[i] = { ...inv[i], eq: false, em: k };
  }
  const doEquipamento = protecaoDosItens({ ...s, inv });
  const repetido = !nova && s.protbonus > 0 && s.protbonus === doEquipamento;
  return { ...s, inv, equipa: true, ...(repetido ? { protbonus: 0 } : {}) };
}

/** Lê uma ficha. `null` se não for uma. */
export function leFicha(valor: unknown): Ficha | null {
  const lida = leCampos(valor);
  return lida && acerta(lida, 'equipa' in solto(valor));
}

function leCampos(valor: unknown): Ficha | null {
  const lido = solto(valor);
  // A página não põe o nome dela no arquivo: estas chaves são só dela.
  if (!('habsel' in lido) || !('estresse' in lido)) return null;
  const nova = fichaNova();
  const estresse = solto(lido.estresse);
  const pros = solto(lido.pros);
  const pa = solto(lido.pa);
  const atributo = (chave: Atributo) => numero(lido[chave], 99);
  return {
    ...nova,
    nome: texto(lido.nome, 120),
    jogador: texto(lido.jogador, 120),
    papel: PAPEIS.some(({ k }) => k === lido.papel) ? texto(lido.papel) : nova.papel,
    motivacao: texto(lido.motivacao),
    evolucoes: texto(lido.evolucoes),
    ...(numero(lido.evol, 99) ? { evol: numero(lido.evol, 99) } : {}),
    carne: atributo('carne'),
    forca: atributo('forca'),
    fuga: atributo('fuga'),
    determinacao: atributo('determinacao'),
    mente: atributo('mente'),
    protbonus: numero(lido.protbonus, 99, 0, -99),
    menosreg: texto(lido.menosreg, 4000),
    mazoutras: texto(lido.mazoutras, 4000),
    descricao: texto(lido.descricao, 20000),
    notas: texto(lido.notas, 20000),
    estresse: Object.fromEntries(
      REGIOES.map(([k]) => {
        const regiao = solto(estresse[k]);
        // A página mostrava dois estágios antes; hoje, qualquer um é o membro perdido.
        const stage = k !== 'torso' && numero(regiao.stage, 9) > 0 ? 1 : 0;
        const protese = k !== 'torso' && !stage && texto(pros[k]);
        const m = protese ? PE_DA_PROTESE : numero(regiao.m, 99);
        return [k, { m, c: numero(regiao.c, m), stage }];
      }),
    ) as Record<Regiao, Estresse>,
    conh: marcas(lido.conh),
    ...leBonus(lido.conhMais),
    maz: marcas(lido.maz),
    fardos: marcas(lido.fardos),
    habsel: marcas(lido.habsel),
    pros: Object.fromEntries(
      MEMBROS.filter((k) => texto(pros[k])).map((k) => [k, texto(pros[k], 120)]),
    ),
    habil: soltos(lido.habil).map((item) => ({ n: texto(item.n, 120), e: texto(item.e, 2000) })),
    ...leEscolhas(lido),
    ...(numero(lido.curado, 999) ? { curado: numero(lido.curado, 999) } : {}),
    ...lePreparadas(lido.noPalco),
    ...(numero(lido.esperanca, 9) ? { esperanca: numero(lido.esperanca, 9) } : {}),
    ...(lido.tensao === true ? { tensao: true } : {}),
    ...(numero(lido.feridas, 99) > 1 ? { feridas: numero(lido.feridas, 99) } : {}),
    inv: soltos(lido.inv).map((item) => {
      const dm = numero(item.dm, 99);
      const em = MEMBROS.find((k) => k === item.em);
      const na = MEMBROS.find((k) => k === item.na);
      const mods = (Array.isArray(item.mods) ? item.mods : [])
        .map((mod) => texto(mod, 40))
        .filter((mod) => MODIFICACOES.some(({ n }) => n === mod));
      const conta = (chave: 'u' | 'q' | 'ac' | 'fe', quanto: unknown) =>
        numero(quanto, 99) ? { [chave]: numero(quanto, 99) } : {};
      const cat = catalogoDe({
        cat: texto(item.cat, 60),
        n: texto(item.n, 120),
        ef: texto(item.ef, 2000),
        img: texto(item.img).replace(/\.png$/, ''),
      })?.item.n;
      return itemNovo({
        n: texto(item.n, 120),
        t: numero(item.t, 99),
        eq: item.eq === true,
        ef: texto(item.ef, 2000),
        img: imagem(item.img) || /^(eq_\w+)(?:\.png)?$/.exec(texto(item.img))?.[1] || '',
        dm,
        dc: item.dc === null || item.dc === undefined ? dm : numero(item.dc, dm),
        pros: item.pros === true,
        ...(em && texto(pros[em]) ? { em } : {}),
        ...(na && !em && texto(pros[na]) ? { na } : {}),
        ...(item.amparo === true && dm > 0 ? { amparo: true } : {}),
        ...conta('u', item.u),
        ...conta('q', item.q),
        ...conta('ac', item.ac),
        ...conta('fe', item.fe),
        ...(item.gu === true ? { gu: true } : {}),
        ...(mods.length ? { mods } : {}),
        ...(mods.includes(texto(item.ga)) ? { ga: texto(item.ga) } : {}),
        ...(cat ? { cat } : {}),
      });
    }),
    foa: numero(lido.foa, 3),
    zona: zona(lido.zona),
    pa: { c: numero(pa.c, 99, 5), m: numero(pa.m, 99, 5) },
    corOv: talvez(lido.corOv),
    velOv: talvez(lido.velOv),
    espbonus: numero(lido.espbonus, 99),
    portrait: imagem(lido.portrait),
    ...(imagem(lido.corpo) ? { corpo: imagem(lido.corpo) } : {}),
    tema: temaDe(texto(lido.tema)).k,
    acc: /^#[0-9a-f]{6}$/i.test(texto(lido.acc)) ? texto(lido.acc) : '',
    aj: leAjuste(lido.aj),
  };
}

const EFEITOS = ['dano', 'protecao', 'cura', 'poe', 'tira'] as const;
/** As Habilidades que a pessoa preparou para o palco. */
function lePreparadas(valor: unknown): Pick<Ficha, 'noPalco'> {
  const lidas = Object.entries(solto(valor)).flatMap(([nome, cada]) => {
    const item = solto(cada);
    const ef = EFEITOS.find((qual) => qual === item.ef);
    if (!ef || !nome.trim()) return [];
    const maz = MAZELAS.find(({ k }) => k === item.maz)?.k;
    const dela: HabilidadePreparada = {
      ef,
      d: texto(item.d, 40),
      pa: numero(item.pa, 9),
      al: texto(item.al, 20),
      ...(item.direto === true ? { direto: true } : {}),
      ...(maz ? { maz } : {}),
    };
    return [[nome.slice(0, 60), dela] as const];
  });
  return lidas.length ? { noPalco: Object.fromEntries(lidas.slice(0, 40)) } : {};
}

const TIPOS = ['Ação', 'Reação', 'Passiva'] as const;

const leArquetipos = (valor: unknown): Pick<Ameaca, 'arq'> => {
  const arq = ARQUETIPOS.map(([nome]) => nome as string)
    .filter((nome) => Array.isArray(valor) && valor.includes(nome))
    .slice(0, 2);
  return arq.length ? { arq } : {};
};

export function leAmeaca(valor: unknown): Ameaca | null {
  const lido = solto(valor);
  if (!texto(lido.n)) return null;
  const a = solto(lido.a);
  const img = imagem(lido.img);
  return {
    id: texto(lido.id, 40) || novoId(),
    n: texto(lido.n, 120),
    g: numero(lido.g, 6, 1, 1),
    tp: texto(lido.tp, 60),
    x: texto(lido.x, 4000),
    ic: texto(lido.ic, 20) || 'bicho',
    ...(img ? { img } : {}),
    ...(imagem(lido.corpo) ? { corpo: imagem(lido.corpo) } : {}),
    a: {
      carne: numero(a.carne, 99),
      forca: numero(a.forca, 99),
      fuga: numero(a.fuga, 99),
      determinacao: numero(a.determinacao, 99),
      mente: numero(a.mente, 99),
    },
    lim: numero(lido.lim, 999, 10, 1),
    prot: numero(lido.prot, 99),
    vel: numero(lido.vel, 99),
    pa: numero(lido.pa, 99, 5),
    dif: zona(lido.dif),
    ...(numero(lido.reg, 99) ? { reg: numero(lido.reg, 99) } : {}),
    ...(numero(lido.intr, 99) ? { intr: numero(lido.intr, 99) } : {}),
    ...leArquetipos(lido.arq),
    esp: (Array.isArray(lido.esp) ? (lido.esp as unknown[]) : [])
      .map((item) => texto(item, 40))
      .filter(Boolean),
    ac: soltos(lido.ac)
      .slice(0, 24)
      .map((item) => ({
        n: texto(item.n, 120),
        t: TIPOS.find((tipo) => tipo === item.t) ?? 'Ação',
        d: texto(item.d, 40),
        al: texto(item.al, 40),
        te: texto(item.te, 40),
        x: texto(item.x, 2000),
      })),
    ...(lido.meu === true ? { meu: true } : {}),
  };
}

export function leCriado(valor: unknown): Criado {
  const lido = solto(valor);
  return {
    am: soltos(lido.am)
      .map(leAmeaca)
      .filter((item) => item !== null)
      .map((item) => ({ ...item, meu: true })),
    fi: soltos(lido.fi).flatMap((item): Guardada[] => {
      const f = leFicha(item.f);
      return f ? [{ id: texto(item.id, 60) || novoId(), f }] : [];
    }),
  };
}
const semRepetir = <T extends { id: string }>(meus: readonly T[], outros: readonly T[]) => {
  const vistos = new Set(meus.map(({ id }) => id));
  return [...meus, ...outros.filter(({ id }) => !vistos.has(id))];
};
export const juntaCriado = (meu: Criado, outro: Criado): Criado => ({
  am: semRepetir(meu.am, outro.am),
  fi: semRepetir(meu.fi, outro.fi),
});

export function leMesa(valor: unknown): Mesa {
  const lido = solto(valor);
  const ps = soltos(lido.ps)
    .filter((item) => texto(item.n))
    .map((item): NaCena => ({
      // O id vai para a mesa do app, que só aceita destes.
      id: /^[\w-]{1,60}$/.test(texto(item.id)) ? texto(item.id) : novoId(),
      n: texto(item.n, 120),
      b: typeof item.b === 'string' ? ACHA_AMEACA(item.b) : (leAmeaca(item.b) ?? undefined),
      ficha: texto(item.ficha) || undefined,
      pe: numero(item.pe, 999),
      lim: numero(item.lim, 999, 10, 1),
      prot: numero(item.prot, 99),
      protM: numero(item.protM, 99),
      pa: numero(item.pa, 99, 5),
      paM: numero(item.paM, 99, 5),
      pront: numero(item.pront, 99),
      vel: numero(item.vel, 99),
      maz: (Array.isArray(item.maz) ? (item.maz as unknown[]) : []).map((cada) => texto(cada, 30)),
      ob: texto(item.ob),
      lado: item.lado === 0 || item.lado === 1 ? item.lado : undefined,
      lugar: item.lugar === undefined ? undefined : numero(item.lugar, LUGARES),
      vira: item.vira === true,
      ...(item.mais ? { mais: numero(item.mais, 99) } : {}),
      ...(item.esc ? { esc: Math.max(50, numero(item.esc, 200)) } : {}),
      ...(item.alt ? { alt: numero(item.alt, 50) } : {}),
      ...(imagem(item.corpo) ? { corpo: imagem(item.corpo) } : {}),
    }));
  const noAr = soltos(lido.noAr)
    .map((item): GolpeNoAr => ({
      id: texto(item.id, 60),
      de: texto(item.de, 120),
      g: texto(item.g, 60),
      para: texto(item.para, 60),
      pe: numero(item.pe, 999),
      maz: (Array.isArray(item.maz) ? (item.maz as unknown[]) : [])
        .map((cada) => texto(cada, 30))
        .filter((cada) => MAZELAS.some(({ k }) => k === cada)),
    }))
    .filter(({ id, para }) => id && ps.some((um) => um.id === para));
  return {
    ps: acomoda(ps),
    ...(noAr.length ? { noAr } : {}),
    rod: numero(lido.rod, 9999),
    vez: numero(lido.vez, Math.max(0, ps.length - 1)),
    ini: (['pront', 'fila'] as const).find((ini) => ini === lido.ini) ?? 'vel',
    auto: lido.auto === true,
    ...(lido.mao === true ? { mao: true } : {}),
    fundo: lido.fundo === undefined ? 'masmorra' : imagem(lido.fundo) || texto(lido.fundo, 40),
    vis: lido.vis !== false,
    tema: temaDe(texto(lido.tema)).k,
  };
}

/** Uma ficha só: o arquivo que a página também abre. */
export const emTexto = (ficha: Ficha): string => JSON.stringify({ app: APP, ...ficha });
export const mesaEmTexto = (mesa: Mesa, criado: Criado) =>
  JSON.stringify({ app: APP, narrador: mesa, criado }, null, 1);

export interface Arquivo {
  fichas: Ficha[];
  criado: Criado;
  /** A mesa de Quem Narra, se o arquivo for dela. */
  mesa: Mesa | null;
}

/** Lê o arquivo de uma ficha, de várias, ou da mesa. `null` se for outra coisa. */
export function leArquivo(escrito: string): Arquivo | null {
  let lido: unknown;
  try {
    lido = JSON.parse(escrito);
  } catch {
    return null;
  }
  const dentro = solto(lido);
  if (dentro.app === APP && dentro.narrador) {
    return { fichas: [], criado: leCriado(dentro.criado), mesa: leMesa(dentro.narrador) };
  }
  // Uma ficha, uma lista delas, ou as guardadas no navegador, pelo nome.
  const cruas: unknown[] = Array.isArray(lido)
    ? (lido as unknown[])
    : 'habsel' in dentro
      ? [dentro]
      : Array.isArray(dentro.fichas)
        ? (dentro.fichas as unknown[])
        : Object.values(dentro);
  const fichas = cruas.map(leFicha).filter((ficha) => ficha !== null);
  return fichas.length ? { fichas, criado: NADA_CRIADO, mesa: null } : null;
}

/** A ficha guardada, com o retrato do app. */
export function doTexto(escrito: string, retrato: string): Ficha | null {
  const lida = leArquivo(escrito)?.fichas[0];
  return lida ? { ...lida, portrait: retrato || lida.portrait } : null;
}
