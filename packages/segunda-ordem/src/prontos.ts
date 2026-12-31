/* Gente, criaturas e missões criadas para esta ficha. */
import { arte } from './arte';
import type { Dd } from './base';
import { UMB } from './dados-umbral';
import {
  IMG0,
  VIS0,
  lerC,
  novaLi,
  novoLo,
  uid,
  type C,
  type Lo,
  type Modo,
  type Vis,
} from './tipos';
const AFOGADO = arte('afogado');
const AUGHISK = arte('aughisk');
const TRECHEND = arte('trechend');
const CRIAS = arte('crias');
const ABISSAL = arte('abissal');
const HEMOFORO = arte('hemoforo');
const ZUMBI = arte('zumbi');
const ABERRACAO = arte('aberracao');
const ESQUELETO = arte('esqueleto');
const ANARQUICO = arte('anarquico');
const EXISTIDO = arte('existido');
const SKATH = arte('skath');
const FIEL = arte('fiel');
const INTERFERENTE = arte('interferente');
const CROMAFAGO = arte('cromafago');
const VELADO = arte('velado');
const HIBRIDO = arte('hibrido');
const VAZIO = arte('vazio');
const KRAMPUS = arte('krampus');
const I = (n: string, e = 1, x = '') => ({ id: uid(), n, e, x }),
  R = (n: string, g: number, x: string) => ({ id: uid(), n, g, x, us: false });
export type Cx = {
  nome: string;
  cat: string;
  ele: string;
  el2?: string;
  gr?: number;
  nv?: number;
  ocu?: boolean;
  era?: number;
  ren?: Record<string, string>;
  desc: string;
  at: number[];
  per: Record<string, number>;
  pv: number;
  pd?: number;
  rd?: number;
  enn?: string;
  est: string[];
  ac: [string, string, string, string?][];
  hab: [string, string, string?, number?][];
  en: string;
  hist: string;
  resumo: string;
  sec: [string, string];
  rel?: [string, number, string][];
  it?: [string, string][];
  modo?: Modo;
  img?: [string, number, number];
  /** imagem das costas */ ver?: [string, number, number];
  vis?: Partial<Vis>;
  r?: string;
  z?: number;
};
export const K = (x: Cx): C =>
  lerC({
    ...x,
    t: 'c',
    ori: x.nome,
    at: { f: x.at[0], m: x.at[1], e: x.at[2] },
    pvM: x.pv,
    pdM: x.pd ?? 0,
    ac: x.ac.map(([n, t, q, f]) => ({ id: uid(), n, t, x: q, ...(f ? { f } : {}) })),
    hab: x.hab.map(([n, q, t, b]) => ({
      id: uid(),
      n,
      x: q,
      ...(t ? { t } : {}),
      ...(b ? { bar: { v: 0, m: b } } : {}),
    })),
    secT: x.sec[0],
    secX: x.sec[1],
    secL: [''],
    rel: (x.rel ?? []).map((q) => R(...q)),
    it: (x.it ?? []).map(([n, q]) => I(n, 1, q)),
    img: x.img
      ? {
          ...IMG0,
          r: 'monstro',
          u: x.img[0],
          w: x.img[1],
          h: x.img[2],
          z: x.z ?? 100,
          ...(x.ver ? { ver: { u: x.ver[0], w: x.ver[1], h: x.ver[2] } } : {}),
        }
      : { ...IMG0, r: x.r ?? 'monstro' },
    vis: { ...VIS0, l: 5, ...x.vis },
  });
const TT = (l: [string, string][]) => l.map(([n, x]) => ({ id: uid(), n, x }));
/** As criaturas dos playtests, com os números do livro e o texto reescrito. */
export const CRO: C[] = [
  K({
    nome: 'Afogado',
    img: [AFOGADO, 549, 1100],
    cat: 'Criatura',
    ele: 'Morte',
    modo: 'vigilia',
    desc: 'Rasteja coberto de lama e de plantas do fundo. A pele encharcou tanto que abriu em buracos, e deles escorre água suja.',
    at: [8, 4, 4],
    per: { atle: 8, luta: 6 },
    pv: 10,
    est: [
      'Perto da água, ele vai atrás de quem estiver mais próximo, fere com as *garras* e depois tenta *afogar*. Longe da água, só usa as garras até a pessoa parar de se mexer.',
    ],
    ac: [
      ['Afogar', 'luta', '(veja abaixo).'],
      ['Garras', 'luta', '(dano RA+1).'],
    ],
    hab: [
      [
        'Afogar',
        'Só funciona perto da água. Ele agarra a pessoa e empurra a cabeça dela para baixo. Agarrada, ela só pode tentar escapar, e perde [6] PV no fim de cada rodada. Enquanto segura alguém, o afogado não faz mais nada.\n- *Escapar.* Na fase de corpo a corpo, a pessoa testa Acrobacia ou Luta contra a Luta dele, com um passo a menos. Se vencer, se solta e não perde PV nesta rodada. Os outros podem gastar a ação para ajudar com o mesmo teste, sem perder o passo.',
      ],
    ],
    en: '',
    hist: '',
    resumo: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Aughisk',
    img: [AUGHISK, 760, 760],
    cat: 'Chefe',
    ele: 'Morte',
    modo: 'vigilia',
    desc: 'Chega como um cavalo branco lindo, que oferece a garupa. Quem monta vai parar no fundo do pântano. Se ninguém montar, a pele some, e do lombo cresce o tronco de um cavaleiro só osso e músculo.',
    at: [10, 6, 8],
    per: { atle: 10, luta: 10, perc: 10 },
    pv: 40,
    est: [
      'Ataca de perto quem parecer mais forte',
      'Usa a Investida Equina',
      'Começa a Enxurrada de Morte',
      'Termina a Enxurrada',
      'Volta aos ataques e recomeça',
    ],
    ac: [
      ['Espada', 'luta', '(dano RA+4).'],
      ['Coice', 'luta', '(dano RA+3).'],
    ],
    hab: [
      [
        'Investida Equina',
        'Na fase geral, avança contra alguém. A pessoa pode gastar a ação para esquivar e somar +[6]. Na fase de corpo a corpo, o Atletismo dele enfrenta a Acrobacia dela. Se ele vencer: RA+3 de dano, *atordoada* por 1 rodada e *caída*.',
      ],
      [
        'Enxurrada de Morte',
        'Gasta duas ações gerais. Na primeira, ergue os braços e a água borbulha. Na segunda, uma onda varre tudo. Todos testam Acrobacia (DT 13): quem passa perde [6] PV, quem falha perde [6][6] e fica *caído*. Quem buscou abrigo antes soma +[6] e, se passar, não perde nada.',
      ],
      [
        'Presença Aterradora',
        'No começo da cena, quem vê a criatura perde [6][6] PD. Disciplina (DT 10) reduz à metade. Com NEX 35% ou mais, não sofre nada.',
      ],
      [
        'Tributo Mortal',
        'Quando começa a rodada com 20 PV ou menos, os afogados por perto vão até ele e viram lodo. Ele recupera 10 PV por afogado.',
      ],
    ],
    en: 'Está preso ao crânio do cavalo que causou a tragédia. Se o *crânio* for destruído, ele fica atordoado por 1 rodada e perde a redução de dano.',
    hist: '',
    resumo: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Ellén Trechend',
    img: [TRECHEND, 796, 1100],
    cat: 'Chefe',
    ele: 'Energia',
    el2: 'Morte',
    modo: 'vigilia',
    desc: 'Enorme, com três pescoços compridos, asas e cauda de fogo azul-esverdeado. O corpo é torto, de couro e escama, com feridas que pingam um líquido que brilha. O urro dele parece trovão e dói no ouvido.',
    at: [20, 12, 20],
    per: {},
    pv: 999,
    est: [
      'Não dá para lutar com ele. O grupo *foge*, e a cena é a *perseguição* de 5 rodadas. No começo de cada uma, duas cabeças atacam duas pessoas sorteadas. No fim, ele devora quem ficou para trás.',
    ],
    ac: [
      [
        'Presas ou Veneno',
        '',
        'A primeira pessoa sorteada perde *[6] PV*. É a mordida da segunda cabeça ou o veneno da terceira.',
      ],
      [
        'Incontáveis Olhos',
        '',
        'A segunda pessoa sorteada perde *[6] PD*. É a primeira cabeça, que olha para todos ao mesmo tempo.',
      ],
    ],
    hab: [
      [
        'Morte Certa',
        'Quem ele alcança *morre, sem teste*. No fim da 3ª rodada, pega quem tiver menos de 15 pontos. Na 4ª, menos de 20. Nas duas, só quem estiver por último. Na 5ª, pega todos com menos de 30.',
      ],
      [
        'A Vala',
        'Quem tenta avançar já com 15 pontos ou mais testa *Percepção* ou *Sobrevivência* (DT 10), só na primeira vez. Se falhar, tropeça e avança com dois passos a menos. Quem já passou pode avisar: um passo a mais para os outros.',
      ],
      [
        'Mais Leve',
        'Para uma mesa mais tranquila, ele mata no máximo *três pessoas*, uma por cabeça, e os ataques causam [4].',
      ],
    ],
    en: 'Só a *chama do crânio*, entregue à druidisa na vila, faz ele recuar.',
    hist: '',
    resumo: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Cria da Floresta',
    img: [CRIAS, 642, 820],
    cat: 'Criatura',
    ele: 'Energia',
    modo: 'vigilia',
    desc: 'Baixa e magra, com a pele clara feito lua e úmida feito terra de brejo. Tem garras compridas e olhos enormes, que seguem a vítima com fome e raiva.',
    at: [6, 4, 4],
    per: { acro: 6, atle: 6, luta: 6, perc: 6 },
    pv: 10,
    est: [
      'Pula em cima da vítima e rasga com as *garras*. Quando várias atacam a mesma pessoa, a primeira tenta *derrubar*, para facilitar para as outras.',
    ],
    ac: [['Garras', 'luta', '(dano RA+1).']],
    hab: [
      [
        'Derrubar',
        'Escolhe alguém e faz um teste de Luta contra a Luta da pessoa. Se vencer, ela *cai*.',
      ],
    ],
    en: '',
    hist: '',
    resumo: '',
    sec: ['', ''],
  }),
  {
    ...K({
      nome: 'Krampus, o Carrasco',
      img: [KRAMPUS, 656, 1100],
      cat: 'Chefe',
      ele: 'Conhecimento',
      modo: 'krampus',
      vis: { l: 15 },
      desc: 'Um vulto enorme, dobrado sobre si mesmo, de chifres, farrapos e sinos. Ele sabe o que cada um fez de errado.',
      at: [8, 10, 8],
      per: { luta: 10, pont: 10, intu: 10, perc: 10 },
      pv: 60,
      rd: 20,
      est: [],
      ac: [
        [
          'Andar pelas Paredes',
          '',
          'Gasta uma ação e se move até *duas zonas*. Vale para cima também: sobe em árvore, prédio e telhado.',
          'g',
        ],
        [
          'Sentenciar',
          '',
          'Gasta uma ação e encara alguém em alcance longo. *Disciplina* da pessoa contra a *Intuição* dele. Tampar a vista, com óculos escuros por exemplo, dá *dois passos a mais*. Só fechar ou desviar os olhos dá *um*, mas a pessoa fica *cega* contra ele até olhar de novo. Quem está cego não pode ser sentenciado.\n- *Se a pessoa vence.* Ela engole a culpa e fica *imune* por 1 rodada.\n- *Se perde.* Revive o próprio *pecado*, escrito nas costas da ficha, e o jogador conta como foi. Perde [8][8] PD, ganha um dado de pavor e fica *sentenciada e indefesa* contra ele até o fim da cena.',
          'g',
        ],
        [
          'Chicotear com Correntes',
          'pont',
          'Só em quem foi *sentenciado*, em alcance longo. Procura quem tem menos PD e o pecado mais grave. Dano *RA+3*, de impacto. Se acerta, acorrenta sem gastar ação.\n- *Acorrentar.* A pessoa fica *caída e lenta*. Para sair, gasta uma ação e vence uma manobra contra ele.\n- *Arrastar.* Gasta uma ação e puxa quem está acorrentado até o lado dele, com [6] de dano. Se ele anda, arrasta todo mundo junto e causa o dano de novo.',
          'd',
        ],
        [
          'Espancar com Varas',
          'luta',
          'Só em quem *não* foi sentenciado, em alcance curto. Procura quem tem menos PV. Dano *RA+6*, de impacto.',
          'c',
        ],
        [
          'Apanhar os Culpados',
          'luta',
          'Só em *sentenciados*, em alcance curto. Procura quem tem menos PD e o pecado mais leve. Dano *RA+4*, de corte. Se acerta, agarra sem gastar ação.\n- *Torturar.* Quem começa o turno agarrado perde [8] PV e [8] PD. Escapar custa uma ação e uma manobra. Ele segura *um* de cada vez.',
          'c',
        ],
        [
          'Prender na Bolsa',
          '',
          'Gasta uma ação para enfiar na bolsa quem já está *agarrado e sentenciado*, numa manobra. Se a pessoa vence, fica só agarrada. Lá dentro, ela fica *atordoada e cega*, ninguém de fora a alcança, e as mãos dele ficam livres.\n- *Pesadelo.* Todo turno, perde [8][8] PD e ganha dado de pavor. Com 0 PD, passa a perder *PV*, até morrer.\n- *Rasgar.* Causar *20 de dano na bolsa* (DT 13, com a mesma redução dele) solta quem está dentro. Ela se refaz no turno seguinte.',
          'c',
        ],
      ],
      hab: [
        [
          'Ações Medonhas',
          'Age *duas vezes por rodada*, com ações diferentes. A cada fase fica mais forte e soma um dado em todos os testes: +[4] na primeira, +[6] na segunda, +[8] na terceira.',
        ],
        [
          'Ferir os Olhos',
          'Dá para mirar nos olhos (DT 16, com a mesma redução). Com *20 de dano* neles, somando os golpes, ele fica *cego por 1 rodada* e não consegue sentenciar. Só funciona uma vez: depois, ele passa a proteger o rosto.',
        ],
        [
          'Pela Chaminé',
          'Tem o tamanho de uma pessoa, mas se torce e se espreme por qualquer buraco, por menor que seja.',
        ],
        [
          'Presença Aterradora',
          'No começo da cena, quem o vê perde [8][8] PD e ganha um dado de pavor. *Disciplina* (DT 13) corta a perda pela metade e evita o pavor. Com NEX 45% ou mais, não sofre o pavor.',
          'Quadro',
        ],
      ],
      en: '',
      hist: '',
      resumo: '',
      sec: ['', ''],
    }),
    rdx: 'Vale para tudo, menos *Sangue* e armas antigas de *perfuração*, como lança e besta. Bala não conta.',
    fas: [
      { pv: 60, d: 4 },
      { pv: 50, d: 6 },
      { pv: 40, d: 8 },
    ],
    tat: TT([
      ['Alvo fácil', 'Vai em quem tem menos PD. Ele sabe quem é sem precisar testar.'],
      [
        'Primeiro o pecado',
        'Se ainda não conhece a culpa de alguém, começa por Sentenciar, longe de qualquer perigo.',
      ],
      ['Depois as correntes', 'Com a pessoa sentenciada, acorrenta, arrasta e agarra.'],
      [
        'Por fim a bolsa',
        'Quem está agarrado e sentenciado vai para dentro. É assim que ele mata.',
      ],
      [
        'Um de cada vez',
        'Contra muita gente, mantém um acorrentado e outro agarrado até a bolsa ficar livre.',
      ],
      [
        'Sempre no alto',
        'Prefere o topo da árvore da praça, ou os telhados com chaminé, atrás de alguma coisa. Assim a dificuldade para acertar sobe 3, e o grupo gasta ação para chegar.',
      ],
      [
        'O pecado de cada um',
        'Na luta final, usa o que cada jogador escreveu na ficha. Quanto mais grave, mais correntes. Quanto mais leve, mais garras.',
      ],
    ]),
    eqp: TT([
      [
        'Armas',
        'Quase nada fere. As exceções são pontas antigas, como lança e besta, e o elemento *Sangue*.',
      ],
      [
        'Proteção e remédio',
        'O que ele causa é dano emocional, corte e impacto. Betabloqueador, luva anticorte e colete ajudam.',
      ],
      ['Tampar a vista', 'Óculos escuros dão passos a mais contra Sentenciar.'],
      ['Fio espiralado', 'Funciona.'],
      [
        'Máscara espelhada',
        'Funciona muito bem, porque ele precisa encarar a vítima. Usada para interromper uma ação, ainda o deixa *paralisado por 1 rodada*.',
      ],
      ['Coisa eletrônica', 'Não faz efeito.'],
      [
        'O caderno de registros',
        'Destruir antes de ele aparecer não muda nada. Na frente dele, deixa a criatura *indefesa por 1 rodada*.',
      ],
    ]),
  },
];
export const CRI: C[] = [
  K({
    nome: 'Fiel Marcado',
    img: [FIEL, 596, 1000],
    cat: 'Humano',
    ele: 'Sangue',
    nv: 3,
    resumo: 'Cada olho do manto é alguém que ele convenceu.',
    desc: 'Um homem grande, de cabeça raspada, que sorri o tempo todo. O manto vermelho é coberto de olhos, e alguns piscam. Na testa, a marca solta fumaça.',
    at: [8, 6, 8],
    per: { luta: 8, vig: 8, inti: 8, disc: 8, ocul: 6 },
    pv: 28,
    pd: 14,
    est: [
      'Estende a mão e *oferece um favor*. Fala sério',
      'Prende alguém ferido no *Laço de Sangue*',
      'Parte para a maça e bate em *quem não está preso*',
    ],
    ac: [
      [
        'Maça Acesa',
        'luta',
        'Dano *RA+3*, impacto. Ele pode perder *3 PV* para somar *+3* nesse dano.',
        'c',
      ],
      [
        'Laço de Sangue',
        'ocul',
        'Contra o *Vigor* de alguém perto que já perdeu PV. Se vencer, até o fim da próxima rodada *metade do dano* que ele levar vai para essa pessoa.',
        'g',
      ],
      [
        'Aceite',
        'inti',
        'Alguém perto testa *Disciplina* (DT 7). Se falhar, escolhe: perde [6] *PD*, ou aceita um favor. O favor é real, e a pessoa ganha *uma marca na mão*.',
        'g',
      ],
    ],
    hab: [
      [
        'Olhos do Manto',
        'Um olho abre sempre que *alguém perde PV* na cena, dele ou do grupo. Ele gasta:\n- *Um.* Rola um dado de novo.\n- *Dois.* Recupera 5 PV.\n- *Quatro.* Todos os olhos olham junto: quem estiver perto perde a próxima reação.',
        '',
        4,
      ],
      [
        'Sangue Chama Sangue',
        'Quem tem a marca na mão *não consegue atacar* ele, e ele sempre sabe onde a pessoa está.',
        'Passiva',
      ],
      [
        'Sem Volta',
        'Quando cai, a marca pula para *quem o derrubou*. Até o fim da missão, essa pessoa soma +[4] em Luta, mas perde 2 PD sempre que poupar alguém.',
        'Passiva',
      ],
    ],
    en: 'A força dele vem do favor. Se alguém *desfizer o favor que ele recebeu*, os olhos fecham todos de uma vez.',
    hist: 'Era padeiro. A filha estava doente, e alguém ofereceu *um favor impossível*. Ela sarou no dia seguinte, e ele ganhou a marca. Desde então convence os outros: a professora, o motorista, o vizinho. *O manto ganha um olho novo a cada um*.',
    sec: [
      'Como enfrentar',
      'Evite ferir os outros à toa, porque todo ferimento abre um olho. Dá para conversar: ele fala da filha com qualquer um que perguntar.',
    ],
    rel: [['A filha', 3, 'Acha que o pai trabalha à noite.']],
    it: [
      ['Maça de ferro', 'arma corpo a corpo, dano RA+3, impacto'],
      ['Foto de família', 'A menina está com a mão fechada'],
    ],
  }),
];
/** Do documento de fãs Vulcan, com o texto reescrito e os números ajustados. */
export const CRV: C[] = [
  K({
    nome: 'Zumbi de Sangue',
    img: [ZUMBI, 749, 699],
    cat: 'Criatura',
    ele: 'Sangue',
    nv: 2,
    resumo: 'Só enxerga quem já está ferido.',
    desc: 'Um corpo que o Sangue tomou depois da morte. A carne virou uma massa vermelha, as garras saltam para fora, e onde havia olhos só tem buraco.',
    at: [10, 4, 4],
    per: { atle: 6, luta: 8, vig: 6, inti: 6 },
    pv: 20,
    est: [
      'Avança no barulho mais perto, aos tropeços',
      'Se alguém sangrou, larga o resto e *vai só nessa pessoa*',
      'Não foge nem recua, mesmo quase no fim',
    ],
    ac: [['Garras', 'luta', 'Dano *RA+2*, corte.', 'c']],
    hab: [
      [
        'Atraído pelo Sangue',
        'É *cego* para quem está com o PV cheio. Quem ele já feriu não consegue se esconder nem surpreender ele, até *recuperar o PV perdido*.',
        'Passiva',
      ],
      ['Imparável', 'Resiste a agarrão, empurrão e distração com *um passo a mais*.', 'Passiva'],
      [
        'Variação',
        'Escolha uma, ou role [6]:\n- *1, Comum.* Na primeira rodada, age duas vezes. Uma tem que ser as garras.\n- *2, Dentado.* Mordida com dano RA+3. Dois dados iguais, de 5 para cima, são crítico.\n- *3, Espinhento.* Quem acerta ele de perto perde 2 PV.\n- *4, Seco.* Também é de Morte. Recupera 2 PV no começo de cada rodada.\n- *5, Pela metade.* Ainda dá para reconhecer quem era. Quem vê perde [4][4] PD, ou metade com Disciplina 7.\n- *6, Mistura.* Role duas vezes e use as duas.',
      ],
    ],
    en: 'Ele *não percebe quem está inteiro*. Curar todo mundo antes de passar deixa o grupo invisível para ele.',
    hist: 'Nasce de um corpo morto onde o paranormal é forte. Pode levar dias, ou poucas horas. Quem ele foi ainda aparece em alguma coisa: uma roupa, uma tatuagem, *um jeito de andar*.',
    sec: [
      'Pistas',
      '*Percepção ou Intuição 8.* O andar torto mostra que ele não enxerga onde pisa.\n*Medicina 8.* Não dá para achar tendão nem ponto fraco. Mirar em lugar certo não ajuda.\n\nDo documento de fãs Vulcan, com ajuda de Eplays13.',
    ],
  }),
  K({
    nome: 'Aberração de Carne',
    img: [ABERRACAO, 983, 999],
    cat: 'Criatura',
    ele: 'Sangue',
    nv: 4,
    resumo: 'Duas pessoas em uma costura só, e a boca fica no meio.',
    desc: 'Dois corpos enormes costurados um no outro, como experiência que deu errado. No lugar da barriga, uma boca redonda, cheia de dentes.',
    at: [10, 4, 4],
    per: { luta: 8, vig: 8, perc: 6, inti: 6 },
    pv: 40,
    est: [
      'Chega perto e dá *pancada* em quem estiver na frente',
      'Se acertou, *agarra* e não solta',
      'Puxa quem está preso até a *boca*',
    ],
    ac: [
      ['Pancada', 'luta', 'Dano *RA+2*, impacto. Se acertar, pode tentar *agarrar* na hora.', 'c'],
      [
        'Esmagar',
        'luta',
        'Só em quem está agarrado. Dano *RB+2* por rodada, até a pessoa escapar.',
        'c',
      ],
      [
        'Abocanhar',
        'luta',
        'Só em quem *começou a rodada agarrado*. Dano *RA+5*, perfuração.',
        'c',
      ],
    ],
    hab: [
      [
        'Quatro Braços',
        'Pode segurar *duas pessoas* ao mesmo tempo. Com as duas presas, não dá pancada.',
        'Passiva',
      ],
      [
        'Costura Aberta',
        'Quando perde *metade do PV*, a costura cede. Ela passa a testar *Luta* com um passo a menos, e quem está preso escapa com um passo a mais.',
        'Passiva',
      ],
    ],
    en: 'As duas metades *não querem a mesma coisa*. Chamar uma delas pelo nome trava a criatura por uma rodada.',
    hist: 'Alguém fez isso com agulha, linha e paciência. As duas cabeças ainda tentam olhar *uma para a outra*, e nunca conseguem.',
    sec: [
      'Pistas',
      '*Medicina 8.* Os pontos são de cirurgia, e a linha está frouxa no meio do peito.\n*Percepção 8.* Cada cabeça olha para um lado. Ela demora a virar.\n\nA criatura é do documento de fãs Vulcan, com ajuda de Mig.riente. As pistas, a história e a costura foram criadas para esta ficha.',
    ],
  }),
  K({
    nome: 'Esqueleto de Lodo',
    img: [ESQUELETO, 785, 1000],
    cat: 'Criatura',
    ele: 'Morte',
    nv: 2,
    resumo: 'Cai, vira poça e levanta de novo.',
    desc: 'Um esqueleto encharcado de lodo preto, que escorre por todo buraco. De dentro do crânio sai uma voz rouca, com palavra que não existe.',
    at: [8, 4, 6],
    per: { acro: 6, luta: 6, intu: 6 },
    pv: 20,
    est: [
      'Vai em *quem feriu ele por último*',
      'Se ninguém estiver perto, começa a *tremer*',
      'Na rodada seguinte, vira esfera e se arremessa',
    ],
    ac: [
      ['Garras', 'luta', 'Dano *RA+1*, corte.', 'c'],
      [
        'Esfera de Lodo',
        'luta',
        'Só se tremeu na rodada anterior. Se arremessa em alguém: dano *RA+3* no alvo e em quem estiver do lado. Depois fica *desprevenido* uma rodada.',
        'd',
      ],
    ],
    hab: [
      [
        'Poça',
        'Com 0 PV, desmancha em lodo e volta em [4] rodadas, com *10 PV*. Se a poça *pegar fogo*, acabou de vez.',
        'Passiva',
      ],
      [
        'Rastro de Lodo',
        '*Uma vez por cena*, um lugar por onde ele passou tem lodo. Quem mexer ali testa *Disciplina* (DT 7). Se falhar, fica preso olhando e *recupera 2 PV por rodada*. Quando alguém o puxar, perde em PD tudo o que recuperou.',
      ],
    ],
    en: '*Fogo*. O lodo queima fácil, e ele recua tremendo de qualquer chama.',
    hist: 'Um corpo que o lodo da Morte comeu por dentro. Não sabe para onde vai. Só sabe *quem bateu nele por último*.',
    sec: [
      'Pistas',
      '*Percepção 8.* Quando todo mundo se afasta, ele treme. Quando alguém chega perto, para.\n*Intuição 8, depois que ele atacar.* Ele sempre olha para quem o feriu por último.\n*Aptidão (Exatas) 10.* Esse líquido pega fogo.\n\nDo documento de fãs Vulcan, feito por Eduvoid14.',
    ],
  }),
  K({
    nome: 'Anárquico',
    img: [ANARQUICO, 526, 1000],
    r: 'curto',
    cat: 'Criatura',
    ele: 'Energia',
    nv: 2,
    resumo: 'Morreu de azar, e agora rouba a sorte dos outros.',
    desc: 'A pele ficou quase transparente, e dá para ver as veias coloridas brilhando por dentro. Os olhos não piscam e trocam de cor.',
    at: [8, 4, 4],
    per: { acro: 8, luta: 6, tec: 8 },
    pv: 20,
    est: [
      'Role [6] e siga o *Corpo Sem Dono*',
      'Role de novo. Ele nunca repete de propósito',
      'Se não der para fazer, fica se contorcendo, *vulnerável*',
    ],
    ac: [['Pancada', 'luta', 'Dano *RA+1*, impacto.', 'c']],
    hab: [
      [
        'Corpo Sem Dono',
        'No começo do turno dele, role [6]:\n- *1 ou 2.* Dispara no mais próximo e *empurra*. Se já estava do lado, *derruba*. Se vencer, causa RB de dano.\n- *3 ou 4.* Solta uma luz em alguém longe. A pessoa testa *Vigor* (DT 7): perde a RA do próprio teste, ou só a RB se passar.\n- *5 ou 6.* Ri sem parar e dá uma *Pancada* no mais próximo. Fica *desprevenido* até o fim da próxima rodada.',
      ],
      [
        'Devorar Sorte',
        '*Uma vez por cena*, quando alguém tira um crítico perto dele, ele *come o crítico*: vira um sucesso comum. Ele soma +[4] nos testes por uma rodada.',
        'Reação',
      ],
    ],
    en: 'Ele não aguenta *ficar parado*. Preso ou amarrado por uma rodada inteira, a energia se solta e ele perde *metade do PV* que tiver.',
    hist: 'Alguém que morreu do jeito mais azarado possível, no lugar errado. *Tudo que era líquido* dentro da pessoa virou outra coisa.',
    sec: [
      'Pistas',
      '*Percepção 6.* Os movimentos não parecem ser dele.\n*Intuição 6.* Ele odeia ficar parado.\n*Ocultismo 6.* Não é que ele tenha sorte. Quem está perto é que fica sem.\n\nDo documento de fãs Vulcan, feito por @cosmicoz. O enigma foi criado para esta ficha.',
    ],
  }),
  K({
    nome: 'Existido',
    img: [EXISTIDO, 421, 1000],
    r: 'curto',
    cat: 'Criatura',
    ele: 'Conhecimento',
    nv: 2,
    resumo: 'Soube de tudo, e esqueceu de si.',
    desc: 'Magro, de pele amarelada, coberto de texto em várias línguas. Os olhos são brancos, e ele repete a mesma palavra, bem baixinho: o próprio nome.',
    at: [4, 8, 6],
    per: { disc: 8, ocul: 12 },
    pv: 20,
    est: [
      'Anda *devagar* até alguém e tenta segurar o rosto da pessoa',
      'Quer só ser *olhado*. Se deixarem, não ataca',
      'Se for empurrado ou ferido, os textos *brilham* e ele fica hostil',
    ],
    ac: [
      ['Soco', 'luta', 'Dano *RA+0*, impacto.', 'c'],
      [
        'Olhe para Mim',
        'ocul',
        'Só depois de hostil. Contra a *Disciplina* de alguém perto. Se vencer, a pessoa perde *RB+2* de PD.',
        'g',
      ],
    ],
    hab: [
      [
        'Verdade Impossível',
        '*Uma vez por cena*, um lugar por onde ele passou fica pior. Escolha dois:\n- *Pavor.* Quem entra testa Disciplina (DT 7) ou ganha um dado de pavor.\n- *Vozes.* Todos perdem 1 PD por rodada.\n- *Força.* As outras criaturas dali sobem um atributo em um passo.',
      ],
      [
        'Mente Cheia Demais',
        'Quem tenta ler a mente dele perde [12][12] PD e fica *cego* até o fim da cena.',
        'Passiva',
      ],
      [
        'Variação',
        'Escolha uma, ou nenhuma:\n- *Flutua.* Arrasta os pés no chão. Acrobacia e Luta viram [6].\n- *Forte.* Físico vira [8].\n- *Cobaia.* Perde 2 PV para somar +[6] em um teste.\n- *Resto de vida.* Às vezes testa Disciplina (DT 10) e, por um instante, a pessoa volta.',
      ],
    ],
    en: 'O que ele repete é *o nome dele*. Dizer o nome em voz alta, olhando para ele, faz o texto apagar.',
    hist: 'Era gente que quis saber tudo, e conseguiu. Sobrou a casca, que precisa ser vista para *continuar existindo*. Por onde passa, o medo fica.',
    sec: [
      'Pistas',
      '*Medicina 6.* O corpo parece ter sido esvaziado.\n*Aptidão (Humanas) 8.* Os textos são histórias de terror, e o que ele fala é um nome.\n*Ocultismo 8, depois de ler os textos.* Alguém escreveu aquilo para ganhar poder à força. Não deu certo.\n\nDo documento de fãs Vulcan, feito por Eduvoid14. O enigma foi criado para esta ficha.',
    ],
  }),
  K({
    nome: 'Skath',
    img: [SKATH, 310, 1000],
    r: 'longo',
    cat: 'Criatura',
    ele: 'Conhecimento',
    nv: 1,
    modo: 'vigilia',
    resumo: 'Implora para você olhar. Não olhe.',
    desc: 'Um vulto escuro que flutua, com a cabeça caída para o lado e o cabelo cobrindo o rosto. Chora sem parar e pede para ser lembrado.',
    at: [4, 8, 4],
    per: { luta: 6, perc: 8 },
    pv: 10,
    est: [
      'Flutua em bando até onde tem *mais gente*',
      'Chama alguém pelo nome',
      'Agarra quem parou de olhar',
    ],
    ac: [
      [
        'Agarrar',
        'luta',
        'Dano *RA+0*. A pessoa fica presa e *tem que encarar* na próxima rodada.',
        'c',
      ],
    ],
    hab: [
      [
        'Olhe para Mim',
        'No começo de cada rodada, cada pessoa escolhe:\n- *Encarar.* Testa Disciplina (DT 7). Se falhar, perde [4][4] PD e a ação. Se passar, fica livre disso pelo resto do dia.\n- *Desviar.* Perde 1 PD, e ataca ele com um passo a menos.',
      ],
      ['Fantasma', 'Arma comum *não causa dano*.', 'Passiva'],
    ],
    en: 'Mostre algo da *vida dele*: o nome, um objeto, um lugar. Ele perde 10 PV na hora e pode ser ferido por uma rodada.',
    hist: 'Alguém que ninguém lembra mais, *nem ele mesmo*. Por isso anda atrás de gente e tem pavor de ficar sozinho.',
    sec: [
      'Pistas',
      '*Intuição ou Aptidão (Folclore) 6.* Ele implora, mas olhar para o rosto dele faz mal.\n*Disciplina 8.* Fugir não resolve. Quem aguenta uma vez se livra.\n*Ocultismo 8.* Ele pede para ser lembrado porque esqueceu quem era.\n\nDo documento de fãs Vulcan, a partir de A Vigília.',
    ],
  }),
];
/** De qual universo é a criatura, pelo elemento. */
export const uniC = (c: { ele: string }): 'o' | 'm' => (UMB.some((q) => q.n === c.ele) ? 'm' : 'o');
export const UNI = [
  ['', 'Todas'],
  ['o', 'Ordem'],
  ['m', 'Mysterium'],
] as const;
/** Exemplos do Mysterium, adaptados das fichas de bestiário do homebrew. */
export const CRM: C[] = [
  K({
    nome: 'Hemóforo',
    img: [HEMOFORO, 497, 960],
    cat: 'Criatura',
    ele: 'Hemogeia',
    gr: 1,
    nv: 1,
    vis: { l: 5 },
    resumo: 'Vai atrás de quem já sangra.',
    desc: 'Corpo retorcido e sem pele, sustentado por veias expostas e coberto de sangue escuro, que se mexe por vontade própria. Não tem rosto nem mente.',
    at: [8, 4, 6],
    per: { atle: 6, luta: 6, furt: 6, perc: 6 },
    pv: 20,
    est: ['Avança em linha reta em quem está *mais ferido*. Se ninguém está, vai no mais próximo.'],
    ac: [['Garra Pulsante', 'luta', 'Dano *RA+2*, corte.', 'c']],
    hab: [
      [
        'Sede',
        'Quando acerta alguém que *já está ferido*, causa *+2* de dano e recupera *2 PV*.',
        'Passiva',
      ],
      [
        'Sangue Ácido',
        'O sangue dele *corrói*. A arma que o fere *de perto* causa 1 a menos de dano até ser limpa, e soco ou chute custa 1 PV. Limpar gasta uma ação.',
        'Reação',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Fogo*. Na rodada em que se queima, ele não recupera PV e perde a ação.',
    hist: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Abissal',
    img: [ABISSAL, 665, 960],
    cat: 'Criatura',
    ele: 'Talasso',
    gr: 1,
    nv: 1,
    resumo: 'Caça em cardume.',
    desc: 'Humanoide corcunda de pele escamosa, com olhos saltados que nunca piscam, guelras no pescoço e mãos de garra. Cheira a peixe podre e maresia.',
    at: [8, 6, 6],
    per: { atle: 6, luta: 8, perc: 6, furt: 6 },
    pv: 20,
    est: ['Cerca *uma pessoa só*, junto com os outros, e puxa ela para a água.'],
    ac: [['Garra Palmada', 'luta', 'Dano *RA+2*, corte.', 'c']],
    hab: [
      ['Cardume', 'Causa *+2* de dano se outro Abissal estiver perto da mesma pessoa.', 'Passiva'],
      [
        'Arrastar',
        'Quando acerta, pode puxar a pessoa até a água, se tiver por perto. Lá dentro, ela testa *Vigor* (DT 7) no fim de cada rodada ou perde [4] PV. Sair gasta uma ação.',
      ],
      [
        'Canto das Profundezas',
        'Gasta uma ação e canta em alcance médio. A pessoa testa *Disciplina* (DT 7). Se falhar, no próximo turno ela *anda até a água* mais perto, ou até ele. Não causa dano.',
        'Ação',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Sal ou terra seca* nas guelras. Ele perde a próxima ação.',
    hist: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Híbrido de Innsmouth',
    img: [HIBRIDO, 681, 1000],
    cat: 'Humano',
    ele: 'Talasso',
    el2: 'Hemogeia',
    gr: 1,
    nv: 1,
    resumo: 'Você percebe o cheiro antes de perceber os olhos.',
    desc: 'Um homem de gola alta, com olhos grandes demais e cheiro de maré. Ele ainda pensa como gente. Mas o mar já pensa através dele.',
    at: [8, 6, 6],
    per: { luta: 6, sobr: 6, enga: 6, perc: 6 },
    pv: 14,
    est: ['Conversa, desconfia e *esconde o que é*. Só luta para proteger a família ou o segredo.'],
    ac: [
      ['Faca de Peixe', 'luta', 'Dano *RA+1*, corte.', 'c'],
      [
        'Mordida Salina',
        'luta',
        'Dano *RA+1*. A pessoa testa *Vigor* (DT 7). Se falhar, o coração descompassa: um passo a menos em testes de Físico por uma rodada.',
        'c',
      ],
    ],
    hab: [
      [
        'Sístole Aquática',
        'Sente o coração dos outros pela umidade do ar. Soma +[4] contra quem está *ferido, com medo ou sem fôlego*.',
        'Passiva',
      ],
      [
        'Segredo sob a Gola',
        'Vestido, passa por gente comum. Quem desconfiar testa *Percepção* (DT 9). Descoberto, ele perde o disfarce e ataca primeiro.',
        'Passiva',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Ainda é gente*. Dá para conversar, ameaçar e convencer. Longe da água por muitas horas, ele tem um passo a menos em Físico.',
    hist: 'A mudança leva meses, décadas ou gerações. Vem de família ligada ao mar, de pacto ou de contato com o Umbral. Muitos *nem percebem* o que estão virando.',
    sec: [
      'Pôr em qualquer pessoa',
      'Para transformar um NPC seu em híbrido, some por cima:\n- *Um passo* em Físico.\n- *Mordida Salina* e *Sístole Aquática*.\n- Uma coisa que ele esconde: as guelras, os dedos, os dentes.\n- Alguém que ele quer proteger.',
    ],
  }),
  K({
    nome: 'Interferente',
    img: [INTERFERENTE, 509, 1000],
    cat: 'Criatura',
    ele: 'Vetor',
    gr: 1,
    nv: 1,
    resumo: 'Ele não decide. Ele executa. Errado.',
    desc: 'Um corpo humano remendado com metal e fio, com luz verde escapando pelas juntas. Antes de cada movimento, ele diz a ordem em voz de máquina.',
    at: [8, 4, 6],
    per: { luta: 6, vig: 6, tec: 8, perc: 6 },
    pv: 20,
    est: ['Segue a *Ordem Corrompida*. Fale a ordem em voz alta: "EXECUTAR: ATACAR."'],
    ac: [
      ['Garra', 'luta', 'Dano *RA+2*, corte.', 'c'],
      [
        'Descarga Vetorial',
        'tec',
        'Em alcance curto, contra a *Acrobacia* da pessoa. Dano *RB+2*, elétrico. *Ignora armadura de metal*.',
        'd',
      ],
    ],
    hab: [
      [
        'Ordem Corrompida',
        'No começo do turno, a *Fonte* é quem tem *mais PD*. Os dedos dela se mexem sozinhos. Role [6]:\n- *1, Atacar.* Garra ou Descarga na Fonte.\n- *2, Proteger.* Leva os golpes no lugar da Fonte até o próximo turno.\n- *3, Limpar.* Empurra todos para longe da Fonte. Quem falha em Atletismo (DT 7) cai.\n- *4, Entregar.* Joga na Fonte o objeto ou a pessoa mais perto. Os dois perdem [4] PV.\n- *5, Consertar.* A Fonte recupera [4] PV e fica presa nos fios até alguém gastar uma ação.\n- *6, Copiar.* Repete na Fonte a última ação de um jogador.\nSe repetir o número da rodada anterior, ele faz *duas vezes*.',
      ],
      [
        'Dominar Aparelho',
        '*Uma vez por rodada*, um aparelho em alcance médio obedece a ele:\n- *Travar.* Porta elétrica, elevador ou carro só funciona com Tecnologia (DT 9).\n- *Gritar.* Celular, rádio ou caixa de som estoura. Quem está perto perde [4] PD.\n- *Cegar.* As luzes piscam. Todos fazem o próximo ataque com um passo a menos.\n- *Avançar.* Drone, carro ou máquina bate em alguém: [6] de dano, ou nada com Acrobacia (DT 7).',
        'Ação livre',
      ],
      [
        'Sinal Morto',
        'Perto dele, celular não tem sinal, e *Tecnologia* tem um passo a menos.',
        'Passiva',
      ],
      [
        'Última Ordem',
        'Com 0 PV, rola e cumpre mais uma ordem. Depois *explode*: quem está perto perde [6][6] PV, ou metade com Acrobacia (DT 7).',
        'Passiva',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Água*. Molhado, ele entra em curto e cumpre a próxima ordem *nele mesmo*.',
    hist: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Cromafago',
    img: [CROMAFAGO, 506, 1000],
    cat: 'Criatura',
    ele: 'Catáclise',
    gr: 1,
    nv: 1,
    resumo: 'As cores não estão erradas. É você que não deveria vê-las.',
    desc: 'Um corpo sem forma fixa, feito de cores que não existem. Pinga para cima, e a luz em volta muda junto com ele.',
    at: [8, 4, 8],
    per: { luta: 6, acro: 6, furt: 6, perc: 6 },
    pv: 20,
    est: ['Troca de cor e vai em quem está *mais perto*. Ele não sabe se está ferindo ou curando.'],
    ac: [['Toque Prismático', 'luta', 'Dano *RA+1*, mais o efeito da cor.', 'c']],
    hab: [
      [
        'Instabilidade Cromática',
        'Troca de cor no começo de cada rodada, e todos veem.\n- *Quente.* O toque causa mais [4] de dano.\n- *Fria.* O toque não causa dano: a pessoa recupera [4] PV e testa *Disciplina* (DT 7). Se falhar, fica *confusa* por uma rodada.',
      ],
      [
        'Reconfigurar',
        '*Uma vez por rodada*, encosta em algo da cena e muda o que aquilo é. Role [4]:\n- *1.* Metal fica mole. A arma ou armadura de alguém perto não serve até o fim da próxima rodada.\n- *2.* Madeira e pano brotam. Quem está perto testa Atletismo (DT 7) ou fica preso.\n- *3.* O chão vira líquido. Quem está perto anda metade.\n- *4.* Todo mundo fica da mesma cor. Quem erra um ataque acerta a pessoa ao lado do alvo.',
        'Ação livre',
      ],
      [
        'Visão Errada',
        'Enxerga calor e movimento. O escuro *não esconde ninguém* dele.',
        'Passiva',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Tinta, farinha ou terra*. Coberto, ele perde as cores, e o toque fica sem efeito extra até o fim da próxima rodada.',
    hist: '',
    sec: ['', ''],
  }),
  K({
    nome: 'Velado',
    img: [VELADO, 645, 1000],
    ver: [VAZIO, 853, 1000],
    cat: 'Criatura',
    ele: 'Abscôndito',
    gr: 1,
    nv: 2,
    resumo: 'Ele não quer seu corpo. Ele quer o que você é.',
    desc: 'Alto e magro, com a cabeça lisa rachada no lugar do rosto. Carrega um cajado, e dele pendem pingentes que tilintam sem vento.',
    at: [6, 8, 8],
    per: { ocul: 8, furt: 8, perc: 6, disc: 6 },
    pv: 20,
    est: [
      'Fica longe e usa o *Olhar* sempre na mesma pessoa, até não sobrar nada dela. Os *Vazios* ficam na frente.',
    ],
    ac: [
      ['Toque Oco', 'luta', 'Dano *RA+0*, e a pessoa perde *2 PD*.', 'c'],
      [
        'Olhar do Esquecimento',
        'ocul',
        'Em alcance médio, contra a *Disciplina* da pessoa. Se vencer, ela perde [6] PD e *um pedaço* dela, que vira um pingente no cajado.\n- *Voz.* Não fala nem conjura.\n- *Nome.* Ninguém consegue ajudar nem curar ela.\n- *Laço.* Uma relação dela some.',
        'g',
      ],
    ],
    hab: [
      [
        'Consumir',
        'Quem perde *os três pedaços* vira um *Vazio Ambulante* no fim da rodada. Se os pingentes forem quebrados até o fim da cena, a pessoa volta com 1 PD.',
        'Passiva',
      ],
      [
        'Apagar da Cena',
        '*Uma vez por cena*, ele faz todos *esquecerem uma coisa do lugar*: a porta, a arma no chão, o carro lá fora. Ela continua ali, mas ninguém percebe. Quem procurar testa *Disciplina* (DT 9) para lembrar.',
        'Ação',
      ],
      [
        'Pingentes',
        'Ficam à vista. Acertar um (DT 9) quebra ele e *devolve o pedaço* ao dono.',
        'Passiva',
      ],
    ],
    enn: 'Ponto fraco',
    en: '*Espelho*. Ele se olha, não vê ninguém e perde a próxima ação.',
    hist: '',
    sec: [
      'Vazio Ambulante',
      'O que sobra de quem o Velado consumiu. O corpo e os gestos da pessoa, tudo na hora errada.\n*Físico* [6], *Mente* [4], *Emoção* [4]. Atletismo [6], Vigor [6]. *10 PV.*\n*Ataque Reflexo.* Luta [4]+[6], dano RA+0. Só em quem atacou ele ou em quem o Velado está olhando.\n*Lacuna.* Quem termina a rodada ao lado dele testa Disciplina (DT 7). Se falhar, esquece *uma habilidade* até o fim da próxima rodada. O mestre escolhe.\n*Era Alguém.* Quem fere ele pela primeira vez testa Disciplina (DT 7) ou perde [4] PD.\n*Ninguém em Casa.* Medo, conversa e dano emocional não funcionam.\n*Ponto fraco: algo da vida dele.* Uma foto, uma música, o próprio nome. Ele para por uma rodada.',
    ],
  }),
  K({
    nome: 'Vazio Ambulante',
    img: [VAZIO, 853, 1000],
    cat: 'Criatura',
    ele: 'Abscôndito',
    gr: 1,
    nv: 1,
    resumo: 'Ele ainda está de pé. Mas não tem mais ninguém lá dentro.',
    desc: 'O que sobra de quem o Velado consumiu. Tem o corpo e os gestos da pessoa, tudo na hora errada.',
    at: [6, 4, 4],
    per: { atle: 6, vig: 6 },
    pv: 10,
    est: ['Anda sem rumo perto do *Velado* e repete gestos de quando era gente.'],
    ac: [
      [
        'Ataque Reflexo',
        'luta',
        'Dano *RA+0*. Só em quem *atacou ele* ou em quem o Velado está olhando.',
        'c',
      ],
    ],
    hab: [
      [
        'Era Alguém',
        'Quem fere ele pela primeira vez testa *Disciplina* (DT 7) ou perde [4] PD.',
        'Passiva',
      ],
      [
        'Lacuna',
        'Quem termina a rodada ao lado dele testa *Disciplina* (DT 7). Se falhar, esquece *uma habilidade* até o fim da próxima rodada. O mestre escolhe.',
        'Passiva',
      ],
      ['Ninguém em Casa', 'Medo, conversa e dano emocional não funcionam nele.', 'Passiva'],
    ],
    enn: 'Ponto fraco',
    en: '*Algo da vida dele*: uma foto, uma música, o próprio nome. Ele para por uma rodada.',
    hist: '',
    sec: ['', ''],
  }),
];
/* ---------- missões ---------- */
type Lc = [
  string,
  string,
  [string, number, string, string?][],
  [string, string][],
  string,
  string?,
];
/** o: objetivo. a: cenas, com o que acontece e como passa para a próxima. v: o que aconteceu de verdade. f: os finais. */
export interface Mis {
  n: string;
  c: string;
  x: string;
  o: string;
  a: [string, string, string, string[]?][];
  l: Lc[];
  v: string;
  cr: string[];
  f: [string, string][];
}
/** Vira ponto de interesse, com tudo escondido. */
export const loDe = (q: Lc, i: number): Lo =>
  novoLo({
    n: q[0],
    x: q[1],
    num: String(i + 1),
    li: q[2].map(([p, dt, x, con]) => novaLi({ p, dt, x, con: con ?? '' })),
    fe: q[3].map(([n, x]) => ({ id: uid(), n, x, e: false })),
    fim: q[4],
    des: q[5] ?? '',
  });
export const MIS: Mis[] = [
  {
    n: 'O Ídolo de Pedra',
    c: '#b83417',
    x: 'Cinco desconhecidos acordam num porão trancado, com o mesmo símbolo marcado no pulso e sem lembrar do último ano. Um deles está acorrentado em cima de um altar.',
    o: 'Achar a senha da porta e sair, antes que a dívida do ídolo seja cobrada.',
    v: 'Seis pessoas com doença sem cura se conheceram num grupo de apoio. Em 16 de março de 2022, Alan juntou todas na casa de Gustavo e fez o ritual do Ídolo de Pedra, que trouxe do Iraque. Elas se curaram, e ficaram com uma dívida: só dois podem continuar vivos. Em outubro, Alan chamou todos de volta para pagar com sangue. Gustavo não aceitou, e Alan o matou com três facadas. Eloísa pôs remédio na água de Edgar e Kênia. Victor só fingiu beber, acertou Alan com a tigela e fez um ritual para apagar a memória dele. O ritual saiu errado e apagou a de todos.',
    a: [
      [
        'Acordar no porão',
        'Alan e Victor estão presos no depósito B, e Eloísa está solta, ao lado do altar. Edgar e Kênia só acordam na 2ª rodada: ele acorrentado, ela no depósito A. Conte as rodadas. Se ninguém olhar o próprio pulso até o fim da 2ª, avise do símbolo.',
        'Quando alguém abrir o armário de metal e o grupo vir o ídolo.',
      ],
      [
        'A dívida precisa ser paga',
        'Todos testam Disciplina (DT 7): quem passa perde 2 PD, e quem falha perde 4 e chora por uma rodada. Recomece a contar as rodadas daqui. O símbolo pulsa nas rodadas 4, 7 e 10, e só alivia quem machucar outro marcado. Se o ídolo quebrar, todos sentem, e cada pulso tira 1 PV e 1 PD a mais. Quem quebrou testa Vigor (DT 7): perde 3 PV e 1 PD, ou 4 PV e 2 PD e uma rodada.',
        'Quando a porta abrir, ou quando só restarem dois vivos.',
      ],
    ],
    l: [
      [
        'Símbolo no pulso',
        'Todos têm a mesma marca, do mesmo tamanho.',
        [
          ['intu', 6, 'Quando alguém encosta na marca, *todos sentem* um calafrio.'],
          ['med', 6, 'É uma cicatriz de *meses*, não de ontem.', 'Ou Sobrevivência'],
          ['perc', 6, 'Parece tatuagem, mas a pele *cresceu assim*.'],
          ['perc', 8, 'O relevo é para dentro, como se um *carimbo* tivesse sido apertado ali.'],
        ],
        [],
        'A marca veio da base do ídolo.',
      ],
      [
        'O que cada um carrega',
        'Bolsos, roupas e mãos.',
        [
          ['intu', 6, 'A roupa de Alan é *grande demais* para ele.'],
          ['perc', 6, 'A nuca de Alan sangra. Alguém bateu nele.'],
          ['perc', 10, 'Na gola do casaco de Alan há um *G* bordado.'],
          ['perc', 8, 'Os dedos de Victor têm *pó de giz*.'],
          [
            'tec',
            6,
            'O fone de Eloísa está ligado a um celular por perto, e tem *mensagem*.',
            'Só com Eloísa',
          ],
          [
            'intu',
            10,
            'As joias da avó não estão com Victor por acaso. Ele as trouxe *para alguma coisa*.',
            'Só Victor',
          ],
        ],
        [],
        'Os papéis de Victor se desfazem ao toque. O celular de Alan mostra 18h30 e uma conversa com Eloísa, e a bateria acaba logo depois.',
      ],
      [
        'Depósitos gradeados',
        'Duas gaiolas para guardar tralha. No A há um painel de luz. No B, cacos de tigela e um urso de pelúcia.',
        [
          ['perc', 6, 'No A há um *molho com três chaves* no chão.'],
          ['pesq', 6, 'As chaves estão longe da grade: alguém *jogou* ali de propósito.'],
          [
            'pesq',
            6,
            'O painel tem dois disjuntores: *Porão*, ligado, e *Segredo*, desligado.',
            'Depois de entender o painel',
          ],
          ['perc', 6, 'O urso tem um *L* bordado.'],
          ['perc', 8, 'A tigela já guardava algo escuro antes de quebrar, e tem *sangue fresco*.'],
          ['perc', 10, 'Foi ela que acertou a cabeça de Alan.'],
          ['pesq', 10, 'O que sobrou do risco de giz *não é* o símbolo do pulso.'],
        ],
        [],
        'As chaves abrem os dois depósitos e o cadeado do Edgar. Desligar o Porão e ligar o Segredo mostra luz saindo por trás da estante.',
      ],
      [
        'Altar',
        'Uma cômoda virada altar, com sangue e correntes. No teto, um símbolo enorme.',
        [
          ['intu', 6, 'Os riscos da madeira lembram *o símbolo do pulso*.'],
          ['perc', 8, 'A cômoda foi *arrastada* para baixo do símbolo.'],
          ['pesq', 6, 'Nas gavetas: toalha com sangue seco, erva moída e um pilão.'],
          [
            'perc',
            8,
            'O símbolo do teto foi feito *duas vezes*. A de cima ainda pinga.',
            'Depois de alcançar o teto',
          ],
          ['perc', 10, 'O traço novo é tremido, feito *com pressa*.', 'Depois de alcançar o teto'],
        ],
        [],
        'O sangue do teto é de Gustavo.',
      ],
      [
        'Armário de metal',
        'Enferrujado, com cadeado sujo de sangue.',
        [
          ['intu', 6, 'Olhar para ele dá *arrepio*. O que está ali dentro é perigoso.'],
          [
            'pesq',
            6,
            'A jaqueta de couro tem o *documento de Gustavo Alves de Campos*, de 7 de junho de 1978.',
            'Aberto',
          ],
          ['pesq', 8, 'A jaqueta tem *três furos* nas costas.', 'Aberto'],
          [
            'pesq',
            6,
            'As anotações falam de uma escavação no *Iraque*.',
            'Aberto. DT 10 se arrombaram',
          ],
          [
            'apt',
            8,
            'O ritual promete *vida longa e renascimento* aos chefes de uma aldeia.',
            'Aberto, Aptidão de humanas',
          ],
          ['perc', 8, 'A letra é *sua*. Você não lembra de ter escrito.', 'Só Alan'],
        ],
        [],
        'Aqui dentro está o ídolo. Passe para a próxima cena. Com 4 ou 5 jogadores, também há uma faca: dano RA+2.',
      ],
      [
        'O ídolo',
        'Trinta centímetros de pedra. Uma criatura amarrada, com dois rostos: um sorri, o outro encara.',
        [
          ['intu', 6, 'Existe uma *dívida*, e ela é de vocês.'],
          ['perc', 6, 'O carimbo da base é *igual ao do pulso*.'],
          ['apt', 8, 'É da *Antiga Mesopotâmia*, e está conservado demais.', 'Aptidão de humanas'],
          ['perc', 8, 'Por dentro há riscos, como uma *contagem*.', 'Se quebrar'],
        ],
        [],
        'Quem encosta nele faz todos sentirem dor no pulso.',
      ],
      [
        'Celular',
        'Na mesa. A tela diz: Olá, Gustavo. A data é 13 de outubro de 2022.',
        [
          ['tec', 4, 'O lembrete de senha diz: *Prata = 25*.'],
          [
            'tec',
            6,
            'Todos vocês estiveram num grupo chamado *Lidando com despedidas*, e saíram.',
            'Desbloqueado',
          ],
          ['tec', 8, 'O e-mail pede confirmação no *computador* dele.', 'Desbloqueado'],
          [
            'tec',
            8,
            'Um aplicativo abre a porta, com uma senha de *seis números*.',
            'Desbloqueado',
          ],
          ['intu', 6, 'A data não está errada. *Vocês* é que perderam meses.'],
        ],
        [],
        'Bodas de prata são 25 anos de casamento.',
      ],
      [
        'Estante de livros',
        'Cinco prateleiras, com quatro pôsteres nas paredes em volta: um jogo de luta, um time de futebol, um filme de explosão e um festival de rock.',
        [
          ['intu', 6, 'Isso não é *só* uma estante.'],
          ['perc', 6, 'Os livros são *de mentira*.'],
          ['perc', 8, 'Há marcas de arrasto no chão, e um bilhete: *lembre de olhar os pôsteres*.'],
          ['maq', 6, 'Tem *trilho* atrás. Um pano preso trava o motor.'],
          ['maq', 8, 'O motor liga nas prateleiras *2, 3, 4 e 5*. Na primeira não há nada.'],
          [
            'apt',
            8,
            'Cada pôster aponta para *um livro*: o jogador, o gol no escuro, o terceiro filme e o guitarrista.',
            'Aptidão de atualidades',
          ],
        ],
        [],
        'Livros certos: 2, o do gol que ninguém viu. 3, Explosivos volume III. 4, o do jogador de videogame. 5, o de guitarra. O duto de ar também leva à sala secreta.',
      ],
      [
        'Computador',
        'Na sala secreta, entre sinuca, churrasqueira e mesa de pôquer. Só liga com o disjuntor Segredo.',
        [
          ['pesq', 8, 'Um exame de abril diz: *sem sinal de doença*.'],
          ['tec', 6, 'O e-mail pede confirmação no *celular* do Gustavo.'],
          ['tec', 6, 'Os e-mails citam *todos vocês*.', 'Com o celular desbloqueado'],
          [
            'tec',
            10,
            'Um e-mail de 12 de março marca o encontro para dali a 4 dias: *16 de março de 2022*.',
            'Com o celular desbloqueado',
          ],
          [
            'perc',
            6,
            'No armário de roupas, a jaqueta suja tem um *molho de chaves* e a identidade de *Alan*.',
          ],
        ],
        [],
        'A senha da porta é 160322. As chaves da jaqueta abrem o armário de metal e o freezer. Sem luz, só dá para ver um ponto por vez, com a lanterna do celular.',
      ],
      [
        'Freezer',
        'Um rastro de sangue vai do altar até ele.',
        [
          ['sobr', 6, 'O sangue é *de hoje*.'],
          ['perc', 6, 'O morto tem uma foto dobrada no bolso e uma *pulseira de prata*.', 'Aberto'],
          ['med', 6, 'Foram *três facadas* nas costas.', 'Aberto'],
          ['intu', 4, 'É *Gustavo*.', 'Aberto. Só Alan e Victor'],
          [
            'pesq',
            6,
            'Na pulseira: *Olívia, 10/08*. Atrás da foto: 02/09/2022.',
            'Com a pulseira e a foto',
          ],
          [
            'pesq',
            10,
            'A vela é um 7, e os balões dizem Laura. Ela nasceu em *02/09/2015*.',
            'Com a foto',
          ],
          [
            'apt',
            10,
            'Prata são 25 anos. Eles se casaram em *10/08/1997*.',
            'Aptidão de atualidades, com a pulseira',
          ],
        ],
        [],
        'Abrir pede Disciplina (DT 10). Quem falha perde 1 PD. Aqui estão as respostas da senha do celular.',
      ],
      [
        'Porta de saída',
        'Metal reforçado, tranca eletrônica e um teclado de seis números.',
        [
          ['pesq', 8, 'A tranca é *nova*.'],
          ['tec', 6, 'Três erros travam o teclado por um tempo.'],
          ['tec', 10, 'Dá para abrir por um *aplicativo de celular*, mas ele também pede a senha.'],
        ],
        [],
        'É a única saída. Ligar e desligar o disjuntor Porão faz a tela piscar DD/MM/AA.',
      ],
    ],
    cr: [],
    f: [
      [
        'Alguém escapa',
        'Dias depois, uma organização aparece, faz perguntas e não acha nada daquilo estranho. A dívida continua.',
      ],
      ['Só restam dois', 'A dívida está paga, e o símbolo se cala.'],
      ['Ninguém escapa', 'O ídolo engole os corpos e fica novo, como no dia em que foi feito.'],
    ],
  },
  {
    n: 'O Ídolo de Pedra, Ato II',
    c: '#3f76c0',
    x: 'Agentes da Ordo Realitas entram no mesmo porão, dias depois, com ferramentas e um compêndio. Precisam dizer o que aconteceu ali.',
    o: 'Descobrir qual manifestação é essa, o que houve no porão e o que fazer com quem sobreviveu.',
    v: 'É a manifestação A do compêndio, a RIT-SMC-0887, vista pela primeira vez em 2008. O ídolo era só uma ferramenta, e virou artefato amaldiçoado de tanto uso. No depósito B houve outro ritual, de Conhecimento, feito por Victor para apagar memória: ele não é a manifestação, mas pode confundir. Tudo o que os jogadores abriram ou quebraram no Ato I continua assim.',
    a: [
      [
        'Descer ao porão',
        'A equipe de varredura já separou o ídolo, a faca e as mochilas. Os agentes investigam com calma e usam as ferramentas. Se quebrarem o ídolo, a maldição do Ato I pega todos eles.',
        'Quando acharem que têm o bastante, ou quando acabarem os recursos.',
      ],
      [
        'Fechar o caso',
        'Na base, embaixo de um barzinho de esquina, eles respondem três perguntas: qual manifestação do compêndio é essa, o que aconteceu no porão e o que fazer com os sobreviventes.',
        'Quando o grupo der as respostas.',
      ],
    ],
    l: [
      [
        'Mochila de Alan',
        'Surrada, com etiqueta de viagem.',
        [
          ['perc', 6, 'Viagem ao *Iraque*, em janeiro de 2022.'],
          [
            'ocul',
            10,
            'Anotações do ritual: *misturar com sangue na tigela*, *apertar contra o pulso*.',
          ],
          ['ocul', 12, 'Ele treinou muito. *Não é um ritual fácil.*'],
        ],
        [],
        'Alan achava que era o único capaz de fazer.',
      ],
      [
        'Bolsa de Eloísa',
        'De academia, vermelha.',
        [
          ['med', 6, 'Remédio para dormir *forte*, tarja preta.'],
          ['pesq', 6, 'Todas as cartelas estão *vazias*.'],
        ],
        [
          [
            'Laboratório portátil',
            'A garrafa tem remédio que derruba um adulto em segundos, e saliva de três pessoas.',
          ],
        ],
        'Ela dopou Edgar e Kênia.',
      ],
      [
        'Mochila de Victor',
        'Cadernos, apostilas, joias antigas e giz.',
        [
          ['pesq', 8, 'Um *caderno preto* não fala de literatura, e sim de ocultismo.'],
          [
            'ocul',
            8,
            'Copiou um ritual de *alívio mental*, sem entender como escolher o alvo.',
            'Com o caderno',
          ],
          [
            'ocul',
            10,
            'É para *apagar memória*. Ele não sabia limitar a uma pessoa.',
            'Com o caderno',
          ],
          [
            'ocul',
            12,
            'Joias com lembrança forte são *componente* desse tipo de ritual.',
            'Com o caderno',
          ],
        ],
        [
          [
            'Lanterna de estouro ultravioleta',
            'As joias e o caderno brilham dourado, e continuam brilhando.',
          ],
        ],
        'Por isso ninguém lembra de nada.',
      ],
      [
        'Faca',
        'De churrasco, com sangue.',
        [],
        [
          ['Laboratório portátil', 'O sangue é de Gustavo.'],
          ['Leitor infravermelho', 'O rastro de facadas, repetido no ar.'],
          ['Termômetro diferencial', 'A lâmina está um pouco mais quente que a sala.'],
        ],
        'Foi ela que riscou o altar e matou Gustavo.',
      ],
      [
        'O ídolo',
        'A criatura amarrada, de dois rostos.',
        [
          ['ocul', 10, 'Serve a rituais desde *2000 antes de Cristo*.'],
          ['ocul', 12, 'Era só um componente. O uso o transformou em *artefato amaldiçoado*.'],
          ['ocul', 10, 'Os riscos de dentro contam *dezenas de dívidas*.', 'Se quebrar'],
        ],
        [
          ['Leitor infravermelho', 'Algo quente se mexe lá dentro, como um coração.'],
          ['Medidor EMF', 'Bip, bip, e três rápidos: 1, 1, 3.'],
          [
            'Lanterna de estouro ultravioleta',
            'A pedra fica transparente por um instante, e o interior aparece.',
          ],
          ['Pó revelador', 'O pó é puxado para dentro.'],
          ['Rádio modificado', 'Gritos que não dá para entender.'],
        ],
        'Os agentes não estão marcados. Podem mexer, desde que não quebrem.',
      ],
      [
        'Altar',
        'A cômoda e o símbolo do teto.',
        [
          ['intu', 6, 'O entalhe, o teto e as marcas são *o mesmo desenho*.'],
          ['perc', 8, 'O móvel foi puxado para baixo do símbolo.'],
          ['perc', 8, 'O desenho do teto foi feito duas vezes.', 'Depois de alcançar o teto'],
        ],
        [
          [
            'Câmera modificada',
            'Três vultos: um ajoelhado com uma tigela, um apoiado no altar e um corpo em cima. Os riscos brilham dourado.',
          ],
          ['Laboratório portátil', 'O sangue seco se mexe e devora a si mesmo.'],
          ['Medidor EMF', 'O mesmo padrão: 1, 1, 3.'],
          [
            'Rádio modificado',
            'Alguém diz a Eloísa para pensar na filha, que os dois só estão se defendendo e que os outros não têm família.',
          ],
        ],
        'Alan convenceu Eloísa a ajudar.',
      ],
      [
        'Depósito B',
        'Cacos de tigela e giz borrado no chão.',
        [
          ['perc', 10, 'As manchas da tigela são de sangue de *épocas diferentes*.'],
          ['ocul', 10, 'Ela já serviu a *outros rituais*.'],
          [
            'ocul',
            12,
            'O giz é um ritual de *Conhecimento*, feito por amador. Não deve ter saído como ele queria.',
            'Com o pó revelador',
          ],
        ],
        [
          ['Câmera modificada', 'Um vulto caído e outro ajoelhado, com as mãos no chão.'],
          ['Pó revelador', 'O pó refaz o desenho apagado.'],
          ['Rádio modificado', 'Uma voz decide fazer o outro esquecer como se faz aquilo.'],
        ],
        'Esse ritual é de Victor. Não é a manifestação que eles procuram.',
      ],
      [
        'Sala secreta',
        'Jogos, churrasqueira, computador e um armário de roupa revirado.',
        [
          ['pesq', 8, 'O exame de abril diz que Gustavo *não tinha mais nada*.'],
          ['tec', 6, 'O encontro do ritual foi em *16 de março*.'],
          ['intu', 6, 'Victor era quem estava *mais perto* de Gustavo.', 'Com os e-mails'],
        ],
        [
          [
            'Rádio modificado',
            'Alan e Gustavo discutem. Alan pede ajuda para salvar os dois, e Gustavo diz que não vai virar assassino.',
          ],
          ['Laboratório portátil', 'O sangue da roupa é de Gustavo.'],
        ],
        'Gustavo morreu porque disse não.',
      ],
      [
        'Freezer',
        'Sujo e gelado, já sem o corpo.',
        [
          ['perc', 4, 'Um corpo esteve aqui.'],
          ['med', 10, 'O sangue está *escuro demais*.'],
          ['sobr', 8, 'O rastro vem do *altar*.'],
        ],
        [
          ['Câmera modificada', 'Um vulto arrasta outro até o freezer.'],
          ['Lanterna de estouro ultravioleta', 'O sangue foge da luz, como empurrado pelo vento.'],
          ['Medidor EMF', 'Outro padrão: 1, 1, 1.'],
          ['Termômetro diferencial', 'Desligado, continua gelado.'],
        ],
        'O corpo de Gustavo foi escondido aqui.',
      ],
    ],
    cr: [],
    f: [
      [
        'Acertam a manifestação',
        'O ídolo é contido como artefato de alto risco e não machuca mais ninguém.',
      ],
      ['Erram', 'O Paranormal vai precisar ser enfrentado de novo.'],
      [
        'Quebram o ídolo e fogem',
        'Ele aparece inteiro no porão outra vez. Agora os agentes é que têm uma dívida.',
      ],
    ],
  },
  {
    n: 'O Aughisk',
    c: '#4a7d6c',
    x: 'Um menino correu para o pântano atrás da mãe que sumiu. O grupo foi buscar ele, e recusou a garupa de um cavalo branco que não devia estar ali.',
    o: 'Sobreviver ao pântano, achar Oisín e acabar com o aughisk.',
    v: 'O monge Broccan ergueu uma pilha de pedras com uma tocha no alto, para guiar quem se perdia no pântano. O bandido Uldan e o bando dele mataram o monge, e passaram a usar a mesma luz para atrair gente para emboscadas. Tudo acabou num massacre por causa de um cavalo. Desse lugar nasceu o aughisk. Áine, a mãe de Oisín, já virou um dos afogados. O menino também.',
    a: [
      [
        'Os afogados',
        'Névoa por todo lado. Cada um descreve o seu personagem e testa Percepção (DT 10). Quem passa ganha uma rodada antes de os mortos chegarem. Quando eles chegam, todos perdem 1d6 PD e testam Disciplina (DT 10), ou ganham um dado de pavor. Vem um afogado por personagem. Um deles é Áine, e ela sussurra para o filho fugir.',
        'Quando o último afogado cair.',
        ['Afogado', 'Afogado', 'Afogado', 'Afogado'],
      ],
      [
        'A enxurrada',
        'O aughisk aparece sem pele e joga uma parede de água no grupo. São 4 rodadas de corrida até a luz: Atletismo (DT 10), e o dado alto vira pontos se passar, o baixo se falhar. A água pega quem tiver menos de 5 pontos no fim da 2ª rodada, 15 no fim da 3ª e 25 no fim da 4ª. Quem é pego sofre 1d6 por rodada até o fim. Dá para se esforçar (um passo a mais, custa 1d4 PV e aumenta a cada vez) ou carregar um amigo (um passo a menos).',
        'No fim da 4ª rodada. Todos param na ilhota, andando ou arrastados.',
      ],
      [
        'A ilhota',
        'O grupo tem 3 rodadas para se recuperar e investigar. Não há saída, mas é aqui que está o que enfraquece a criatura. No fim da 2ª rodada, avise que a silhueta dela já apareceu na névoa. Se o crânio for destruído agora, eles ganham mais uma rodada.',
        'No fim da 3ª rodada.',
      ],
      [
        'O confronto',
        'O aughisk segue um ciclo: ataca o mais forte, faz a investida, prepara a Enxurrada da Morte e solta ela na rodada seguinte. Afogados se erguem nas rodadas 2, 4, 6 e assim por diante, metade do número de personagens por vez. Oisín vem na primeira leva, chamando a mãe. O grupo ainda pode investigar enquanto luta.',
        'Quando o aughisk cair, ou quando não sobrar ninguém.',
        ['Aughisk', 'Afogado', 'Afogado'],
      ],
    ],
    l: [
      [
        'Arbusto',
        'Folhas fechadas feito uma cúpula. Atrás delas há uma balista, uma besta do tamanho de uma mesa.',
        [
          [
            'apt',
            8,
            'Ela ainda funciona. Só falta uma *corda de cânhamo*.',
            'Aptidão de guerra, ou Ofício',
          ],
          [
            'ofic',
            7,
            'Com a corda na mão, dá para *consertar* gastando uma ação.',
            'Se já acharam a corda',
          ],
          [
            'atle',
            7,
            'Com o virote, dá para *carregar* gastando uma ação.',
            'Se já acharam o virote',
          ],
        ],
        [],
        'Disparo da balista: dano RA+10, ignora 5 de redução e deixa o alvo atordoado por 1 rodada.',
      ],
      [
        'Árvore',
        'Seca e torta, com galhos que parecem mãos. Na frente, um buraco coberto de vinhas solta lodo preto.',
        [
          ['perc', 6, 'Tem alguma coisa *ruim* na árvore, ou perto dela.'],
          ['perc', 8, 'A fonte está aqui. *Destruir isso enfraquece o aughisk.*'],
          ['pesq', 6, 'As vinhas tapam um *buraco*. O lodo sai dele.'],
          [
            'pesq',
            8,
            'Tem algo cinza lá dentro, do tamanho de um escudo. Para tirar, *vai ter que encostar no lodo*.',
          ],
        ],
        [],
        'É o crânio do cavalo. Pegar gasta uma ação, sem teste: 1d6 de dano pelo lodo e 1d6 de dano emocional pela visão do massacre. O crânio tem 5 PV e 5 de redução. Destruído, o aughisk perde a redução de dano e fica atordoado por 1 rodada.',
      ],
      [
        'Carroça',
        'Tombada, meio enterrada, com a madeira inchada de água. Era de um mercador que passou por aqui faz pouco.',
        [
          ['perc', 6, 'Tem *mercadoria embaixo* dela.'],
          [
            'atle',
            10,
            'A carroça sobe o bastante para puxar o baú: *corda de cânhamo* e *dois bálsamos* (2d4 PV cada).',
            'Gasta uma ação e 1 PV por tentativa',
          ],
        ],
        [],
        'A corda serve para consertar a balista.',
      ],
      [
        'Pilha de pedras',
        'Sete metros de pedra empilhada à mão. Um esqueleto está pregado na base por um virote de ferro. No alto, uma tocha dourada.',
        [
          ['atle', 6, 'Subir é *possível*. O personagem fica sabendo como funciona a escalada.'],
          ['pesq', 6, 'No mato há um pote com *um bálsamo* (2d4 PV).'],
          [
            'perc',
            6,
            'Alguém riscou na pedra: os mortos vêm aí, e *o fogo mexe com eles*.',
            'Só quem sabe ler, com Aptidão de erudição',
          ],
        ],
        [],
        'Chegar perto do esqueleto causa 1d4 de dano emocional.',
        'Escalar: junte 10 pontos. Subir rápido é DT 8 e soma o dado alto, subir com cuidado é DT 6 e soma o baixo. Quem falha cai e sofre o que já tinha somado.',
      ],
      [
        'Esqueleto',
        'Ossos quase virando pó, em trapos marrons. É o monge Broccan.',
        [
          [
            'apt',
            6,
            'O ferro no peito é *munição de balista*, e sai fácil da pedra.',
            'Aptidão de guerra, ou Pontaria',
          ],
          ['pesq', 8, 'A mão direita guardava um *crucifixo*. Ele cai no chão.'],
        ],
        [],
        'Tirar o virote gasta uma ação, sem teste. Quem pega o crucifixo ganha +1d10 em um teste até o fim da cena.',
      ],
      [
        'Tocha',
        'Um fogo dourado, lento, que parece debochar de quem olha.',
        [
          [
            'perc',
            6,
            'A tocha *faz parte* do que acontece aqui. Ela sai do suporte, mas *ocupa as duas mãos*.',
          ],
          ['perc', 8, 'Ela precisa ser *destruída*, e a madeira não quebra de jeito nenhum.'],
          ['perc', 10, 'Só o paranormal acaba com ela. *Use a tocha contra a criatura.*'],
        ],
        [],
        'Golpe com a tocha, na mão ou amarrada no virote: dano RA+10, ignora 5 de redução, atordoa por 1 rodada. Ela se destrói no golpe.',
      ],
    ],
    cr: ['Aughisk', 'Afogado'],
    f: [
      [
        'O aughisk cai',
        'Todos os afogados desabam e voltam a ser só corpos. O grupo encontra Oisín entre eles.',
      ],
      ['Ninguém sai do pântano', 'A luz continua acesa no alto das pedras, esperando os próximos.'],
    ],
  },
  {
    n: 'As Três Cabeças da Morte',
    c: '#6f8f3c',
    x: 'É Samhain, e a Caverna de Cruachan se abriu. A druidisa de Ballynyr escolheu um grupo para buscar a chama que protege a vila antes que o Ellén Trechend chegue.',
    o: 'Acender a chama no crânio do porco amaldiçoado e levar ele até a vila.',
    v: 'O crânio de Muc Druídech está à vista, em cima do altar. O difícil é acender. Para isso, seis pedras rúnicas entram nos nichos da parede do fundo, nesta ordem: terra, rio, árvore, montanha, nuvem, sol. As crias da floresta só param de vir depois da chama acesa. O Ellén Trechend não pode ser vencido na luta: só dá para correr.',
    a: [
      [
        'Nas profundezas da mata',
        'Cada um ganha uma runa na testa. Apagar ela é ação livre e vale uma vez: 1d10 PV, 1d10 PD ou um dado de esconderijo d10. Depois, cada um rola Furtividade e guarda os dois dados como esconderijo. Eles passam pelo bosque de espinhos (4 avanços), pelo rio de brumas (3) e pela encosta escura (4). A cada rodada, as crias procuram. Quem fica sem dados é visto e sofre 1d6 por rodada.',
        'Quando todos chegarem à gruta. Se a cena ficar longa, pule a encosta.',
      ],
      [
        'Os enigmas druídicos',
        'Oito rodadas para achar as pedras e acender a chama. Na 6ª, vem um cheiro de carniça da entrada. Na 7ª, rosnados. Na 8ª, sombras na parede. O grupo precisa de luz, e há uma tocha velha logo na entrada.',
        'Quando a 9ª rodada começar, com a chama acesa ou não.',
      ],
      [
        'As crianças da floresta',
        'O grupo tem uma rodada para se preparar. Depois vem uma cria por personagem, e a cada poucas rodadas chega outra leva, maior que a anterior. Dois personagens, nem mais nem menos, conseguem fechar a entrada. Se esquecerem da chama, peça Intuição (DT 10): matar não resolve.',
        'Quando a chama estiver acesa, pelo menos duas levas tiverem vindo e as crias que sobraram caírem.',
        ['Cria da Floresta', 'Cria da Floresta', 'Cria da Floresta', 'Cria da Floresta'],
      ],
      [
        'As três cabeças',
        'Na volta, o Ellén Trechend aparece atrás do grupo. São 5 rodadas de corrida, Atletismo (DT 10). No fim da 3ª, ele pega quem tiver menos de 15 pontos. Na 4ª, menos de 20. Na 5ª, menos de 30. Nas duas primeiras vezes, só o último da fila. A cada rodada, uma cabeça causa 1d6 de dano em alguém e outra causa 1d6 de dano emocional em outro. Quem passa dos 15 pontos testa Percepção (DT 10) para não tropeçar numa vala.',
        'No fim da 5ª rodada. Quem fez 30 pontos está na vila.',
      ],
    ],
    l: [
      [
        'Altar das vinhas',
        'Uma mesa de pedra coberta de raiz, com o crânio do porco em cima.',
        [
          ['perc', 6, 'Um *pergaminho* mostra seis desenhos, cada um com uma palavra do lado.'],
          ['perc', 8, 'Atrás do altar há uma *cota de malha* embrulhada.'],
          ['pesq', 10, 'Uma gaveta escondida guarda uma *pedra rúnica*: um traço com três galhos.'],
          [
            'apt',
            10,
            'O pergaminho traduz as seis: *terra, rio, árvore, montanha, nuvem e sol*.',
            'Aptidão de erudição, com o pergaminho',
          ],
          ['ocul', 8, 'O altar é um *círculo de ritual*. As runas certas acendem a chama.'],
        ],
        [],
        'Pedra da árvore. Cota de malha: 2 de armadura, Atletismo e Furtividade descem um passo.',
      ],
      [
        'Buraco das raízes',
        'Um buraco onde só cabe a mão. Na frente: um besouro morto, um galho seco, musgo verde, uma casca de ovo e uma pedra rachada.',
        [
          ['perc', 8, 'Tem uma *frase entalhada* na borda.'],
          ['ocul', 8, 'A frase diz que *a vida abre o caminho*.', 'Se já viram o entalhe'],
        ],
        [],
        'Só o musgo está vivo. Com ele, o buraco cospe a pedra do rio. Qualquer outra coisa solta um vapor: 1d6 de dano.',
      ],
      [
        'Pilha de cinzas',
        'Um X entalhado no chão, com um círculo em cada ponta, e um monte de cinza do lado.',
        [
          [
            'apt',
            6,
            'A tinta quase apagada fala no *caminho do rei dos reis*.',
            'Aptidão de erudição',
          ],
          ['apt', 8, 'O rei dos reis é o *sol*, do nascer até se pôr.', 'Aptidão de erudição'],
          ['pesq', 6, 'O entalhe é fundo. *Dá para encher com a cinza.*'],
          ['sobr', 6, 'As quatro pontas são os *pontos cardeais*.'],
        ],
        [],
        'Encher o entalhe de cinza, começando no leste e seguindo o caminho do sol. O chão abre e mostra a pedra do sol.',
      ],
      [
        'Plataforma elevada',
        'Um bloco de quatro metros. Em cima há um baú romano e um nicho que solta vapor gelado.',
        [
          ['sobr', 8, 'A parede tem *apoios*. O personagem fica sabendo as duas formas de subir.'],
          [
            'ofic',
            8,
            'Um olhar no baú ajuda: *um passo a mais* para arrombar e uma tentativa extra para destrancar.',
            'Ofício de metalurgia',
          ],
          ['intu', 6, 'O nicho é um ótimo *esconderijo*. Só dá para saber enfiando a mão.'],
          ['sobr', 8, 'O vapor *queima de frio*. Cada mão ali dentro custa 1d4 PV.'],
        ],
        [],
        'No baú: um gládio (+1 no ataque, dano RA+4) e um elmo (1 de armadura, Percepção desce um passo). No nicho, um item por vez: a pedra da nuvem, e um corselete (1 de armadura) com 6 flechas de pena de águia. A tenaz da Rhiona evita o frio.',
        'Subir com calma são dois Atletismo DT 7. Subir rápido é um só, DT 10. Baú: arrombar DT 10, 20 pontos.',
      ],
      [
        'Escadaria natural',
        'Degraus molhados levam a um canto alto, com desenhos na parede e dois potes de argila.',
        [
          [
            'acro',
            6,
            'Subir pede *três sucessos* de equilíbrio. A queda dói: 1d4.',
            'Ou Sobrevivência',
          ],
          [
            'apt',
            6,
            'O desenho é de uma mãe com um filho no colo, e *o pai olhando de cima*.',
            'Aptidão de artes ou folclore',
          ],
          [
            'apt',
            10,
            'É um verso popular. *A mãe é a terra e o pai é o sol.*',
            'Aptidão de artes ou folclore',
          ],
          ['perc', 6, 'Os potes podem ter *alguma coisa dentro*.'],
        ],
        [],
        'É a dica da ordem: da terra para o sol, do mais baixo ao mais alto. Os potes têm dois bálsamos (2d4 PV cada).',
      ],
      [
        'Monólito',
        'Um pilar de três metros caído, encostado na parede.',
        [
          ['atle', 6, 'Tirar dali não dá, mas *dá para erguer um pouco*.', 'Ou Sobrevivência'],
          ['perc', 6, 'Atrás dele tem um *nicho*. Um segura, outro entra.'],
        ],
        [],
        'Pedras da terra e da montanha. Pega uma por vez.',
        'Segurar: Atletismo DT 10 e 1 PV por rodada. Entrar: Acrobacia DT 10. Se quem segura falhar, quem está embaixo sofre 2d6.',
      ],
      [
        'Nichos na parede',
        'Seis buracos em fila, do tamanho de um punho fechado.',
        [],
        [],
        'A ordem é terra, rio, árvore, montanha, nuvem e sol. Com as seis no lugar, o crânio pega fogo.',
      ],
    ],
    cr: ['Cria da Floresta'],
    f: [
      [
        'A chama chega à vila',
        'Brenna usa o próprio sangue para fechar o círculo. O Ellén Trechend grita com as três bocas e volta para a mata.',
      ],
      [
        'A chama não chega',
        'A vila some em uma noite, e a história dela deixa a Membrana mais fina.',
      ],
    ],
  },
  {
    n: 'A Noite do Krampus',
    c: '#cf9a26',
    x: 'Véspera de Natal de 2021, em São Nicolau da Serra. Três pessoas morreram este mês, todas castigadas por pecados pequenos. A Missa do Galo é hoje à meia-noite.',
    o: 'Descobrir como o Krampus escolhe as vítimas e acabar com ele na praça.',
    v: 'Os fundadores da cidade anotavam pecados num caderno e castigavam as pessoas na frente do pinheiro. A tradição acabou em 1939, mas o medo ficou, e virou o Krampus. Ele volta a cada 25 anos e faz o último julgamento à meia-noite do Natal, com quem estiver na praça. Samuel não quis se ajoelhar, Marta mentiu, Bruno furtou um fone de ouvido.',
    a: [
      [
        'O salário do pecado',
        'No necrotério do hospital, a Dra. Lara Vogel mostra o corpo de Bruno Kiefer e entrega a pasta dos outros casos. Ela está assustada e responde tudo o que sabe.',
        'Quando o grupo escolher o próximo lugar: o arquivo, a casa dos Metzger ou a igreja.',
      ],
      [
        'Lições para os travessos',
        'Três lugares, uma hora cada. Dá tempo de ir a dois e voltar à van para se equipar com calma. Quem gasta três horas só troca dois itens. O grupo pode se dividir. Também pode tentar esvaziar a praça: teste em grupo, DT 7, meta de 50 pontos, três falhas encerram, e cada perícia só vale uma vez.',
        'À meia-noite, com o grupo pronto ou não.',
      ],
      [
        'Meia-noite na praça',
        'O sino toca e o Krampus desce do pinheiro. É luta direta. Quanto mais gente saiu da praça antes, menos civis ficam no caminho.',
        'Quando o PV desta fase acabar.',
        ['Krampus, o Carrasco'],
      ],
      [
        'Pela chaminé',
        'Ele se espreme entre as casas e caça os moradores. Para achar, sigam os sininhos: teste DT 10, meta de 10 pontos. Cada vez que conseguem, ganham uma rodada de luta antes de ele sumir de novo. Se alguém falha na rodada, todos perdem 1d4 PD.',
        'Quando o PV desta fase acabar.',
      ],
      [
        'O dobre de finados',
        'Ele volta à praça com 3 marcadores de ódio, e nada o fere. O grupo se esconde, com as regras de furtividade. Cada rodada sem ninguém à vista tira um marcador. Sem marcadores, ele volta a sofrer dano, e a luta termina ali.',
        'Quando o Krampus cair, ou o grupo.',
      ],
    ],
    l: [
      [
        'Os braços',
        'Terminam no pulso, em cortes tortos. As mãos estão ao lado do corpo.',
        [
          ['perc', 8, 'As duas mãos saíram na mesma altura, *cortadas por garras*.'],
          ['perc', 10, 'Algo muito forte *agarrou* e segurou por um bom tempo antes de arrancar.'],
          ['med', 8, 'Bruno estava *vivo* quando perdeu as mãos.'],
          ['med', 10, 'O sangue perdido não explica a morte. *A mente dele não aguentou.*'],
          ['pesq', 12, 'Não foi fúria. Foi feito *de propósito*, como castigo.'],
        ],
        [
          ['Leitor infravermelho', 'Aparece a sombra de garras enormes fechadas nas mãos.'],
          ['Pó revelador', 'Nos cortes surgem linhas retas, geométricas.'],
        ],
        'Perder as mãos é a sentença de quem rouba.',
      ],
      [
        'O tronco',
        'Roxos no peito e na barriga. Nas costas, feridas compridas com sangue seco.',
        [
          ['perc', 8, 'As marcas das costas são *finas e longas*, diferentes das dos braços.'],
          ['med', 8, 'São golpes de *vara*.'],
          ['med', 10, 'Ele estava *acordado* durante a surra.'],
          ['pesq', 12, 'Há marcas de elos: ele foi *preso e arrastado por correntes*.'],
        ],
        [['Pó revelador', 'As mesmas linhas retas aparecem nas feridas.']],
        'A criatura usa varas e correntes.',
      ],
      [
        'O rosto',
        'Olhos arregalados e a boca aberta.',
        [
          ['perc', 8, 'Ele morreu em *pânico*.'],
          ['pesq', 10, 'Em volta da boca há cicatrizes *retas demais* para serem de luta.'],
          ['ocul', 12, 'Alguma coisa entrou na mente dele *pelos olhos*.'],
        ],
        [
          ['Câmera modificada', 'Na foto, a íris tem riscos dourados bem finos.'],
          ['Medidor EMF', 'Dois bipes, depois três rápidos. O padrão se repete.'],
          ['Rádio modificado', 'Uma voz torta repete: ladrão.'],
        ],
        'Não olhem nos olhos dela.',
      ],
      [
        'Os pertences',
        'Chaves, celular, carteira e uma caixinha de fones sem fio.',
        [
          ['perc', 8, 'A carteira foi *amassada com força* e tem sangue.'],
          ['perc', 10, 'Escondida nela, uma etiqueta: *A&P-24*.'],
          [
            'tec',
            8,
            'Na noite do dia 23, Bruno pediu ao padre para *se confessar*. Ficou marcado para o dia seguinte.',
          ],
          ['intu', 10, 'Na voz dele tem *culpa*, e muito medo.'],
        ],
        [],
        'A etiqueta é dos achados e perdidos da igreja. O fone era furtado.',
      ],
      [
        'Os registros',
        'A pasta da polícia, com Samuel Brenner, 24 anos, e Marta Hoffman, 52.',
        [
          ['med', 8, 'Samuel teve os *joelhos* esmagados. Marta perdeu a *língua*.'],
          [
            'pesq',
            8,
            'Num vídeo, uma senhora pede que Samuel se ajoelhe para rezar, e *ele não quer parar de filmar*. Em outro, à meia-noite, soam *sininhos* que ninguém vê.',
          ],
          [
            'pesq',
            10,
            'As três vítimas estiveram na *Praça Central à meia-noite*. Junto de Samuel havia couro com a marca da *família Metzger*.',
          ],
          ['pesq', 12, 'Houve um caso igual em *1996*. Os jornais estão no Arquivo Histórico.'],
          [
            'intu',
            10,
            'Marta disse que ia visitar a irmã, e *ficou na cidade*.',
            'Se já pensam em castigo por pecado',
          ],
          [
            'ocul',
            10,
            'Só Bruno levou correntes: *o pecado dele era o mais grave*.',
            'Se já sabem das correntes e dos pecados',
          ],
        ],
        [['Rádio modificado', 'Três vozes gritam entre as palavras ladrão, herege e embusteira.']],
        'Três caminhos: o Arquivo Histórico, a casa dos Metzger e a igreja.',
      ],
      [
        'Arquivo Histórico',
        'Um prédio antigo perto da prefeitura, cheio de jornal e fotografia.',
        [
          ['pesq', 8, 'Mortes iguais em *1946, 1971 e 1996*. Volta a cada 25 anos.'],
          [
            'pesq',
            10,
            'Em 1996, um temporal levou a missa para dentro da igreja, e *morreu menos gente*.',
          ],
          [
            'pesq',
            12,
            'Num conto, o martelo do ferreiro não fez nada, e *o forcado arrancou sangue dourado*. As carabinas da caçada *também não feriram*.',
          ],
          ['pesq', 12, 'Os Metzger guardavam um *caderno de pecados* de toda a cidade.'],
          [
            'apt',
            10,
            'Os colonos castigavam com *mutilação, chicote e corrente*.',
            'Aptidão de humanas',
          ],
        ],
        [
          [
            'Câmera modificada',
            'Na foto da praça em 1996, há um vulto comprido no alto do pinheiro.',
          ],
        ],
        'Perfuração antiga funciona, arma de fogo não. E ele sobe em lugares altos.',
      ],
      [
        'Casa dos Metzger',
        'Um casarão fechado que vai virar museu, com máscaras, varas e correntes de festa antiga. O caseiro deixa entrar.',
        [
          [
            'perc',
            8,
            'As fantasias velhas são *bem mais sinistras*. Há forcados, e eles servem como lança.',
          ],
          ['perc', 10, 'Num armário está o *caderno de pecados*.'],
          [
            'pesq',
            10,
            'Os sinos tocam *onde ele está*. Quem é sentenciado ouve um sininho no ouvido.',
          ],
          ['pesq', 12, 'Alguém já escapou quando uma ponta *rasgou a bolsa* das costas dele.'],
          [
            'pesq',
            10,
            'O último julgamento é na *virada para o dia 25, na praça*. E pólvora não fere.',
            'Com o caderno',
          ],
          [
            'pesq',
            12,
            '*Não olhe nos olhos dele.* Uma viúva escapou porque usava véu.',
            'Com o caderno',
          ],
          [
            'ocul',
            12,
            'Destruir o caderno *na frente dele* o deixa indefeso por 1 rodada.',
            'Com o caderno',
          ],
        ],
        [
          ['Pó revelador', 'Uma frase se repete nas páginas: enfrente os seus pecados de perto.'],
          [
            'Câmera modificada',
            'Aparecem nomes invisíveis, com os três mortos deste mês. A última página só tem a data de hoje.',
          ],
        ],
        'Ficar perto faz o Krampus gastar ações para se afastar. Tampar a vista ajuda contra a sentença.',
      ],
      [
        'Igreja e praça',
        'A igreja de pedra, o pinheiro centenário e o padre Augusto, arrumando a missa ao ar livre.',
        [
          [
            'pers',
            8,
            'Sumiu um *fone caro* dos achados e perdidos, no dia em que Bruno consertou a luz de lá.',
          ],
          [
            'pers',
            10,
            'Antigamente havia um *julgamento na frente do pinheiro*, quando o sino batia meia-noite.',
          ],
          ['perc', 10, 'O tronco tem marcas velhas de *corrente*.'],
          ['perc', 12, 'As cordas da iluminação dão um *jeito rápido de subir* no pinheiro.'],
          [
            'pesq',
            10,
            'Um padre antigo escreveu que o chumbo não fez nada, e que *um virote de besta fez a criatura urrar*.',
          ],
          [
            'apt',
            12,
            'Ele entra por *chaminé e fresta*. O som dos sininhos diz de onde.',
            'Aptidão de humanas',
          ],
        ],
        [
          ['Leitor infravermelho', 'Sombras de gente ajoelhada em volta da árvore.'],
          ['Pó revelador', 'Furos no tronco que nunca fecharam.'],
        ],
        'O padre mostra a torre, o som da missa e os pontos de subida do pinheiro.',
      ],
    ],
    cr: ['Krampus, o Carrasco'],
    f: [
      [
        'O Krampus cai',
        'A bolsa vira fumaça e os sinos caem no chão, mudos. As luzes voltam, e a cidade nunca mais fala disso.',
      ],
      ['Cai, mas morre muita gente', 'O carrasco acabou. Ninguém na cidade comemora.'],
      [
        'O grupo perde ou foge',
        'Os gritos duram até o sol nascer. Em 2046, os sininhos podem tocar de novo.',
      ],
    ],
  },
];
export const ICR = {
  desc: [
    'Alto demais para a porta, entra dobrado',
    'Tem o rosto de quem olha para ele',
    'Pele de papel, cheia de letra',
    'Anda de quatro e de costas',
    'Só os dentes são de verdade',
    'Veste a roupa de uma vítima',
    'Um enxame no formato de gente',
    'Sem olhos, com um relógio em cada mão',
  ],
  est: [
    'Observa e copia',
    'Ataca o mais isolado',
    'Apaga a luz',
    'Foge quando perde metade do PV',
    'Fecha as saídas',
    'Chama ajuda',
    'Finge que morreu',
    'Repete o que ouviu',
    'Ataca quem o feriu',
    'Protege alguma coisa',
  ],
  hab: [
    [
      'Presença Aterradora',
      'Quem o vê pela primeira vez testa *Disciplina* (DT 7) ou perde [6] *PD*.',
    ],
    ['Pele Dura', 'Armas comuns causam só *RB*.'],
    ['Rápido Demais', 'Age *duas vezes* na primeira rodada.'],
    ['Cicatriza', 'Recupera [6] *PV* no fim da rodada, se não levou *fogo*.'],
    ['No Escuro', 'Sem luz, todos os testes dele *sobem um passo*.'],
    ['Eco', 'Repete a última ação de um agente, *contra ele*.'],
    ['Grudento', 'A arma que acerta *fica presa*. Atletismo (DT 10) para soltar.'],
    ['Última Vontade', 'Quando chega a 0 PV, age *mais uma vez*.'],
  ] as [string, string][],
  en: [
    'Só fere quem já *mentiu para ele*.',
    'Some quando *alguém o chama pelo nome antigo*.',
    'Não cruza *uma linha de sal com sangue*.',
    'Para de atacar enquanto *a música toca*.',
    'Precisa ser visto *por todos ao mesmo tempo*.',
    'Devolve quem levou se *receber algo de igual valor*.',
    'Enfraquece quando *a foto dele é queimada*.',
    'Só morre *no lugar onde nasceu*.',
  ],
  n1: [
    'Sussurro',
    'Vigia',
    'Costureira',
    'Hóspede',
    'Colecionador',
    'Penitente',
    'Cão',
    'Noiva',
    'Jardineiro',
    'Mudo',
    'Parteira',
    'Carteiro',
  ],
  n2: [
    'do Poço',
    'de Cera',
    'da Meia-Noite',
    'sem Rosto',
    'do Sótão',
    'de Arame',
    'da Chuva',
    'das Nove',
    'do Fim da Rua',
    'de Sal',
    '',
    '',
  ],
  ac: [
    ['Garras', 'luta', 'Dano *RA+2*.'],
    ['Arma', 'luta', 'Dano *RA+3*.'],
    ['Tiro', 'pont', 'Dano *RA+3*.'],
    ['Mordida', 'luta', 'Dano *RA+3*. Quem levar *sangra* e perde 1 PV por rodada.'],
    ['Cuspe', 'pont', 'Até 10 metros. Dano *RA+1*, e a pessoa fica *cega* até limpar.'],
    ['Agarrar', 'luta', 'Dano *RB*. A pessoa fica *agarrada* até passar em *Atletismo* (DT 10).'],
    ['Voz', 'inti', 'Quem ouvir perde *RB* de PD.'],
    ['Salto', 'acro', 'Cai em cima de alguém. Dano *RA+2*, e a pessoa cai.'],
  ] as [string, string, string][],
};
/** Força de 1 a 5. Os números são sugestão desta ficha. */

/** Sobe ou desce a criatura inteira: um passo em cada dado e um quarto dos PV e PD. */
const ESC: Dd[] = [4, 6, 8, 10, 12, 20],
  anda = (d: Dd, s: number, min = 0) =>
    ESC[Math.max(min, Math.min(ESC.length - 1, ESC.indexOf(d) + s))];
export const forca = (c: C, s: 1 | -1): C => {
  const n = (v: number) =>
      v
        ? Math.max(
            1,
            Math.min(999, s > 0 ? Math.max(v + 1, Math.round(v * 1.25)) : Math.round(v * 0.8)),
          )
        : 0,
    pvM = n(c.pvM),
    pdM = n(c.pdM);
  return {
    ...c,
    at: { f: anda(c.at.f, s), m: anda(c.at.m, s), e: anda(c.at.e, s) },
    per: Object.fromEntries(
      Object.entries(c.per).map(([k, d]) => [k, d > 4 ? anda(d, s, 1) : d]),
    ) as Record<string, Dd>,
    pvM,
    pdM,
    pv: Math.min(pvM, c.pv === c.pvM ? pvM : c.pv),
    pd: Math.min(pdM, c.pd === c.pdM ? pdM : c.pd),
    fas: c.fas.map((q, i) => ({ ...q, pv: i === c.fn ? pvM : n(q.pv) })),
  };
};
