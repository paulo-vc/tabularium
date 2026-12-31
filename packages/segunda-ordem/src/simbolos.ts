/* Símbolos para vocação, ocupação, habilidade e para colar na folha. Todos desenhados aqui, em caixa de 24. */
import { ICP, PER } from './base';
import { VJH } from './dados-higan';
export interface Sb {
  k: string;
  n: string;
  d: string;
}
export interface Sim {
  id: string;
  k: string;
  c: string;
  x: number;
  y: number;
  z: number;
  r: number;
  /** lado das costas */ v: boolean;
  /** 0 só a linha, 1 com anel, 2 selo cheio */ f: 0 | 1 | 2;
}
const G = (g: string): Sb[] =>
  g
    .trim()
    .split('\n')
    .map((l) => {
      const [k, n, d] = l.trim().split('|');
      return { k, n, d };
    });
export const SIMB: [string, Sb[]][] = [
  [
    'Luta',
    G(`espada|Espada|M19 3l-1 4.500-9 9-2.500-2.500 9-9zM5 12.500l6.500 6.500M8 16l-4.500 4.500
    duas|Espadas cruzadas|M4 4l12.500 12.500M20 4L7.500 16.500M4 4v3M4 4h3M20 4v3M20 4h-3M14 19l5-5M10 19l-5-5M17 17l3 3M7 17l-3 3
    faca|Faca|M20 4C13 5 8 9.500 6.500 14.500l3 3C14.500 16 19 11 20 4zM7.500 16.500L3.500 20.500
    machado|Machado|M6 21L15 6M13 3c4 0 7 2.500 7.500 6.500l-6 1-3.500-2.500z
    arco|Arco|M6 3c9 1 14 6 15 15M6 3l15 15M4 20L15 9M4 20v-4M4 20h4
    pistola|Pistola|M3 7h17v4h-8l-1 3H8.500L7 19H3.500L5 11H3zM12 11l1 3
    escudo|Escudo|M12 3l8 3v6c0 5-4 7.500-8 9-4-1.500-8-4-8-9V6zM12 3v18M4 11h16
    elmo|Elmo|M5 20v-9a7 7 0 0114 0v9h-5v-6h-4v6zM5 12h14M12 4v8
    bomba|Bomba|M10 8a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM14.500 9.500L17 7M17 7c0-2 1.500-3 3-2.500M20 8v.1M21 6v.1
    impacto|Impacto|M12 2l2 6 5-3-2 5 5 2-5 2 2 5-5-3-2 6-2-6-5 3 2-5-5-2 5-2-2-5 5 3z`),
  ],
  [
    'Trabalho',
    G(`martelo|Martelo|M4 20l9-9M10 5l4-2 7 7-2 4zM10 5l9 9
    bigorna|Bigorna|M3 6h18c-1 4-4 5-7 5v4h3v4H7v-4h3v-4c-3 0-6-1-7-5z
    serra|Engrenagem|M12 8.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM10.500 3h3l.5 2.500 2 .9 2.200-1.400 2.100 2.100-1.400 2.200.9 2 2.200.2v3l-2.300.5-.8 2 1.400 2.200-2.100 2.100-2.200-1.400-2 .9-.5 2.200h-3l-.5-2.300-2-.8-2.200 1.400-2.100-2.100 1.400-2.200-.9-2L2 13.500v-3l2.300-.5.9-2-1.400-2.200 2.100-2.100L8.100 6.400l2-.9z
    maleta|Maleta|M3 8h18v12H3zM9 8V5h6v3M3 13h18M11 13v2h2v-2
    paleta|Paleta|M12 3a9 9 0 100 18c2 0 2-1.500 1.500-2.500-.7-1.500.3-3 2-3H18a3 3 0 003-3c0-5-4-9.500-9-9.500zM7.500 12v.1M9 7.800v.1M14 7v.1
    nota|Nota musical|M9 18a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM20 15.500a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM9 18V6l11-2.500v12M9 10l11-2.500
    pena|Pena|M20 3C11 4 6 9 5.500 17L3.500 21M5.500 17c7 0 12-4 14.500-14M9 13.500h6M11.500 10h6
    panela|Panela|M4 10h16v7a3 3 0 01-3 3H7a3 3 0 01-3-3zM2 12h2M20 12h2M9 7c-1-1.500 1-2.500 0-4M14 7c-1-1.500 1-2.500 0-4
    micro|Microscópio|M9 3h4v9H9zM11 12v2M5 20h14M13 6a7 7 0 013 13M7 16h7
    frasco|Frasco|M9 3h6M10 3v6L4.500 18.500A1.700 1.700 0 006 21h12a1.700 1.700 0 001.500-2.500L14 9V3M7.500 14.500h9
    atomo|Átomo|M3 12a9 3.500 0 1 0 18 0a9 3.500 0 1 0 -18 0zM16.500 19.800A9 3.500 60 1 0 7.500 4.200A9 3.500 60 1 0 16.500 19.800zM7.500 19.800A9 3.500 120 1 0 16.500 4.200A9 3.500 120 1 0 7.500 19.800zM12 12v.1
    camera|Câmera|M3 7h4l2-3h6l2 3h4v13H3zM12 9.500a4 4 0 100 8 4 4 0 000-8z
    radio|Rádio|M4 9h16v11H4zM7 9l9-6M8.500 12a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM15 13h2.500M15 16.500h2.500
    fone|Telefone|M5 3h4l2 5-2.500 1.500a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2C10 21 3 14 3 5a2 2 0 012-2z
    balanca|Balança|M12 3v17M7 20h10M5 6h14M5 6l-3 7h6zM19 6l-3 7h6z
    capelo|Capelo|M12 4L2 9l10 5 10-5zM6 11.500V17c3 3 9 3 12 0v-5.500M22 9v6
    documento|Documento|M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6
    distintivo|Distintivo|M12 2l3 3 4-.5V9l2 3-2 3v4.500l-4-.5-3 3-3-3-4 .5V15l-2-3 2-3V4.500L9 5zM12 8.500l1 2.300 2.500.2-1.900 1.600.6 2.400-2.200-1.300L9.800 15l.6-2.400L8.500 11l2.500-.2z`),
  ],
  [
    'Oculto',
    G(`caveira|Caveira|M12 3a8 8 0 00-8 8c0 3 1.500 4.500 3 5.500V20h10v-3.500c1.500-1 3-2.500 3-5.500a8 8 0 00-8-8zM9 10a1.700 1.700 0 100 3.400A1.700 1.700 0 009 10zM15 10a1.700 1.700 0 100 3.400 1.700 1.700 0 000-3.400zM10.500 20v-2M13.500 20v-2M12 14.500v1
    fantasma|Fantasma|M5 21V11a7 7 0 0114 0v10l-2.500-2-2.300 2-2.200-2-2.200 2-2.300-2zM9.500 11v1M14.500 11v1
    triolho|Olho no triângulo|M12 3L2 20h20zM7.500 15c3-4 6-4 9 0-3 3-6 3-9 0zM12 14.500v.1
    lua|Lua|M19 15A8.500 8.500 0 119 4a7 7 0 0010 11z
    sol|Sol|M12 7.500a4.500 4.500 0 100 9 4.500 4.500 0 000-9zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200L19 19M19 5l-1.800 1.800M6.800 17.200L5 19
    espiral|Espiral|M12 12a1.500 1.500 0 011.500 1.500A3.500 3.500 0 116.500 12a5.500 5.500 0 0111 0A7.500 7.500 0 0112 20.500
    vela|Vela|M9 11h6v10H9zM12 11V9M12 2.500c2.500 3 2 6-.1 6.300C9.500 8.500 9.800 5 12 2.500zM6 21h12
    runa|Runa|M8 3v18M8 4l8 5-8 5M16 9v3M12 11.500l5 7
    ampulheta|Ampulheta|M6 3h12M6 21h12M7 3c0 5 4 6 5 9-1 3-5 4-5 9M17 3c0 5-4 6-5 9 1 3 5 4 5 9M9.500 18.500h5
    chama|Chama|M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 1.500-4 2.500-6 1 1.500 1 2.500 2 3C12 8 11 5 12 2zM12 20.500c-2-1-2-3.500 0-5 2 1.500 2 4 0 5
    raio|Raio|M13 2L5 13.500h6L9.500 22 19 9.500h-6.500z
    sino|Sino|M12 3v2M6 17c1.500-2 1.500-4 1.500-6a4.500 4.500 0 019 0c0 2 0 4 1.500 6zM4.500 17h15M10.500 20a1.700 1.700 0 003 0
    cartas|Cartas|M4 7l9-3 5 14-9 3zM15 5h5v13h-2M10 9.500l3 1.500-1 3.500-3-1.500z`),
  ],
  [
    'Natureza',
    G(`folha|Folha|M20 4C10 3 4 8 5 18c9 2 15-4 15-14zM5 18L3 21M5 18L14 10
    flor|Flor|M12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM12 9.500c-3-3-2-7 0-7s3 4 0 7zM12 14.500c-3 3-2 7 0 7s3-4 0-7zM9.500 12c-3-3-7-2-7 0s4 3 7 0zM14.500 12c3-3 7-2 7 0s-4 3-7 0z
    cogumelo|Cogumelo|M3 12c0-5 4-9 9-9s9 4 9 9zM9.500 12c0 4-1.500 5-1.500 9h8c0-4-1.500-5-1.500-9M9 7.500v.1M14 6v.1M16 9.500v.1
    arvore|Árvore|M12 2l6 8h-3l4 6H5l4-6H6zM12 16v6
    onda|Onda|M2 16c4 0 4-9 11-9 4 0 6 3 5 5.500-1 2-4 1.500-3.500-.5M2 20c3-2 5-2 7 0s5 2 7 0 4-2 6-1
    corvo|Corvo|M3 9l4-1c1-4 7-5 9-1l1 4 5 7-7-1c-4 2-8 0-9-4zM10 7.500v.1M11 17v4M14 17v4M9 21h7
    gato|Gato|M5 4l4 4h6l4-4v10a7 7 0 01-14 0zM9 12v1M15 12v1M11 16l1 1 1-1
    lobo|Lobo|M4 3l5 5h6l5-5-1 9-4 4-3 5-3-5-4-4zM8.500 11.500l2 1M15.500 11.500l-2 1M11 17h2
    cobra|Cobra|M18 5a2.500 2.500 0 00-5 0c0 4 6 3 6 7 0 5-14 1-14 6 0 3 5 3 9 3M18 5l3 1.500M16 4.500v.1
    aranha|Aranha|M12 9a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM12 6a1.500 1.500 0 100 3 1.500 1.500 0 000-3zM9 10L5 8V4M15 10l4-2V4M8.500 12.500H2.500M15.500 12.500h6M9 15l-4 2v4M15 15l4 2v4
    peixe|Peixe|M3 12c4-6 11-6 15 0-4 6-11 6-15 0zM18 12l4-4v8zM7.500 11v.1M11 8.500c1.500 2 1.500 5 0 7
    osso|Osso|M7 14.500L14.500 7a2.500 2.500 0 114 -1.500A2.500 2.500 0 1117 9.500L9.500 17a2.500 2.500 0 11-4 1.500A2.500 2.500 0 117 14.500z
    montanha|Montanha|M2 20L9 6l4 7 2-3 7 10zM6.700 10.500l2.300 1.500 2-2`),
  ],
  [
    'Coisas',
    G(`coroa|Coroa|M4 18L3 7l5 4 4-7 4 7 5-4-1 11zM4 21h16
    moeda|Moeda|M12 3a9 9 0 100 18 9 9 0 000-18zM15 8.500c-1-1.500-6-1.500-6 1s6 2 6 4.500-5 2.500-6 1M12 6v12
    saco|Saco|M9 7L7 3h10l-2 4M9 7h6c4 3 6 7 5 11-1 3-15 3-16 0-1-4 1-8 5-11zM9 14h6
    chave|Chave|M7.500 11a4.500 4.500 0 100 9 4.500 4.500 0 000-9zM10.800 12.300L20 3M16 7l3 3M13.500 9.500l2 2
    corrente|Corrente|M10 14a4 4 0 010-6l3-3a4.200 4.200 0 016 6l-2 2M14 10a4 4 0 010 6l-3 3a4.200 4.200 0 01-6-6l2-2
    lampiao|Lampião|M8 8h8l1 10H7zM6 21h12M7 18l-1 3M17 18l1 3M9 8c0-6 6-6 6 0M12 11c2 2 1 4.500 0 4.500s-2-2.500 0-4.500z
    livro|Livro|M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13
    bussola|Bússola|M12 3a9 9 0 100 18 9 9 0 000-18zM15.500 8.500L13.500 13.500 8.500 15.500l2-5z
    mapa|Mapa|M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14
    ancora|Âncora|M12 3a2 2 0 100 4 2 2 0 000-4zM12 7v14M8 10h8M4 13c0 5 4 8 8 8s8-3 8-8M4 13l-1.500 2.500M4 13l2.500 2M20 13l1.500 2.500M20 13l-2.500 2
    dado|Dado|M12 2l9 6v8l-9 6-9-6V8zM12 6.500l5.500 9h-11zM12 2v4.500M21 8l-3.500 7.500M3 8l3.500 7.500M3 16l3.500-.5M21 16l-3.500-.5M12 22l-5.500-6.500M12 22l5.500-6.500
    trofeu|Troféu|M7 3h10v7a5 5 0 01-10 0zM7 5H3.500c0 4 1.500 5.500 4 6M17 5h3.500c0 4-1.500 5.500-4 6M12 15v4M8 21h8M9.500 19h5
    estrela|Estrela|M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z
    coracao|Coração|M12 20C4 14 3 10 4 7.500 5.500 4 10 4 12 8c2-4 6.500-4 8-.500 1 2.500 0 6.500-8 12.500z
    maos|Aperto de mão|M2 8l4-2 5 1.500 3-1 4 .5 4 1v7l-3 1-5 4c-1 .7-2 .5-3-.3L4 15l-2-.5zM11 7.500L8.500 11c1.500 1.500 3 1 4.500-.5l6 5
    mascara|Máscaras|M3 4c4 1.500 7 1.500 11 0 .7 6-1.500 10-5.500 10S2.300 10 3 4zM6 7.500h1.500M10 7.500h1.500M6.500 10.500c1.300 1 2.700 1 4 0M16 8c2 .5 3.500.3 5-.5.7 7-1.500 12-5.500 12.500-3 0-4.500-2-5-4M14.500 17c1.300-1 2.500-1 3.500-.3`),
  ],
  [
    'Lugares',
    G(`casa|Casa|M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6
    torii|Portal japonês|M2.500 4c6 2 13 2 19 0M4 9h16M7 5.500V21M17 5.500V21M12 5.500V9
    torre|Torre|M6 21V8M18 21V8M4 8V3h4v2h2.500V3h3v2H16V3h4v5zM10 21v-5a2 2 0 014 0v5M4 21h16
    tenda|Tenda|M12 4L3 20h18zM12 12l-4 8M12 12l4 8M12 4l-1.500-2M12 4l1.500-2
    porta|Porta|M6 21V3h12v18M4 21h16M14.500 12v.1
    lapide|Lápide|M6 21V10a6 6 0 0112 0v11M3 21h18M12 9v6M9.500 11.500h5
    barco|Barco|M3 15h18l-3 5H6zM11 15V3l8 9h-8M11 6l-6 6h6
    predio|Prédio|M5 21V3h9v18M14 9h5v12M3 21h18M8 7h3M8 11h3M8 15h3`),
  ],
  ['Perícias', PER.map((p) => ({ k: p[0], n: p[1], d: ICP[p[0]] }))],
];
const M = new Map(SIMB.flatMap((q) => q[1]).map((q) => [q.k, q]));
export const simb = (k: string) => M.get(k);
/** Cor de cada jeito de jogar. */
export const JEITO: Record<string, [string, string, string]> = {
  lut: ['Lutar', '#c8402a', 'duas'],
  inv: ['Investigar', '#3f7fd0', 'pesq'],
  fal: ['Falar', '#d08a2c', 'pers'],
  fur: ['Se esgueirar', '#7a5bd0', 'furt'],
  ocu: ['Paranormal', '#a5862e', 'ocul'],
  cui: ['Cuidar dos outros', '#4a9a6a', 'med'],
  ver: ['Serve para tudo', '#8b909c', 'estrela'],
};
/** Nome: jeito, símbolo e o efeito em poucas palavras. */
const T = (s: string) =>
  Object.fromEntries(
    s
      .trim()
      .split('\n')
      .map((l) => {
        const [n, j, k, x] = l.trim().split('|');
        return [n, [j, k, x]];
      }),
  ) as Record<string, [string, string, string]>;
export const VJ: ReturnType<typeof T> = {
  ...VJH,
  ...T(`Cativante|fal|maos|Mais pontos de relação
  Curandeiro|cui|coracao|Suas curas rendem mais
  Focado|ver|estrela|Soma dado em um atributo
  Marcial|lut|espada|Soma dado no ataque
  Mentor|cui|capelo|Sua ajuda vale mais
  Observador|inv|perc|Investiga com duas perícias
  Perito|ver|trofeu|Uma perícia passa do limite
  Resoluto|ocu|vela|Mais PD
  Robusto|lut|elmo|Mais PV
  Talentoso|ver|dado|Um poder geral à escolha
  Acadêmico|inv|livro|Uma perícia chega a d10 cedo
  Agente de Saúde|cui|med|Trata ferimento no meio da cena
  Artista|fal|paleta|Soma d6 com a sua arte
  Atleta|lut|atle|Sobe um passo no Físico
  Chef|cui|panela|Refeição que devolve PV e PD
  Cientista|inv|micro|Soma dado em uma perícia de Mente
  Criminoso|fur|chave|Lucra e abre fechadura
  Cultista Arrependido|ocu|runa|Resiste a um elemento
  Desgarrado|lut|tenda|Mais PV, menos lesão
  Engenheiro|inv|serra|Melhora arma e equipamento
  Executivo|fal|maleta|Soma d6 em trabalho longo
  Investigador|inv|pesq|Alcança pista difícil
  Lutador|lut|luta|Bate forte de mão vazia
  Magnata|fal|moeda|Mais dinheiro
  Mercenário|lut|pont|Começa a luta em vantagem
  Militar|lut|pistola|Mais dano com o seu tipo de arma
  Operário|lut|martelo|Ferramenta vira arma
  Policial|inv|distintivo|Não é pego de surpresa
  Religioso|cui|sino|Devolve PD de quem está com medo
  Inabalável|ocu|escudo|Mais PD, e puxa um amigo
  Servidor Público|fal|documento|Ajuda e registro valem mais
  Teórico da Conspiração|ocu|triolho|Descobre fraqueza de criatura
  T.I.|inv|tec|Pesquisa tudo com Tecnologia
  Trabalhador Rural|fur|arvore|Rastreia e guia no mato
  Ferreiro|lut|bigorna|Armadura melhor
  Caçador|lut|arco|Um animal luta com você
  Monge|cui|vela|Cura com Medicina
  Mercador|fal|saco|Compra e negocia melhor
  Herborista|cui|folha|Três preparados por missão
  Aristocrata|fal|coroa|Mais dinheiro e nome
  Talentosa|lut|escudo|Leva o golpe no lugar do outro
  Professor|cui|livro|Cura, e ensina no meio do teste
  Adestrador|fur|lobo|Um lobo luta com você
  Explorador|fur|tenda|Entra em cena com ímpeto
  Viking|lut|machado|Uma rodada antes de todos
  Ferreira|lut|bigorna|Armadura melhor
  Inquebrável|lut|elmo|Tira dano, e não quebra
  Resoluto da Vigília|ocu|corvo|Mais PD, e ouve um chamado
  Dedicado|lut|arco|Flecha de fogo
  Dedicada|lut|flor|Joga abelhas
  Apotecária|cui|coracao|Fabrica remédio e cura mais
  Cientista de Campo|inv|frasco|Soma dado em Mente
  Trabalhador Braçal|lut|machado|Força por 1 PD
  Perita|inv|camera|Tira mais de cada pista
  Gatuna|fur|gato|Rola de novo quando é jeito
  Agente Tático|lut|escudo|Dá cobertura para o grupo
  Sensitivo|ocu|espiral|Testa para sentir, e sabe um ritual
  Curandeiro de Batalha|cui|coracao|Cura no meio da luta
  Guerreira da Forja|lut|duas|Golpe pesado e boa armadura
  Bruxa do Bosque|cui|cogumelo|Remédio, tônico e veneno
  Rastreadora|fur|lobo|Um animal ajuda toda rodada
  Ladina|fur|faca|Ataca de quem não viu
  Sobrevivente|ocu|lampiao|Segura o medo dela e dos outros
  Trambiqueiro|fal|mascara|Finge saber qualquer coisa
  Fotógrafo|inv|camera|Guarda a cena para depois
  Detetive|inv|distintivo|Sabe a dificuldade antes de rolar
  Psicólogo|cui|fone|Devolve mais PD
  Emboscador|fur|arco|Soma dado atacando escondido`),
};
export const OJ = T(`Artista|fal|nota|
  Atleta|lut|atle|
  Cientista|inv|frasco|
  Criminoso|fur|mascara|
  Desgarrado|fur|tenda|
  Espiritualista|ocu|cartas|
  Estudante|inv|capelo|
  Lutador|lut|luta|
  Médico|cui|med|
  Militar|lut|distintivo|
  Operário|lut|martelo|
  Profissional de escritório|fal|maleta|`);
