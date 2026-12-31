/* Vocações oficiais de A Vigília: as oito da oneshot e as cinco das fichas de Bran, Mael, Gwayne, Eileen e Zuri. No nível 3 os números são os das fichas prontas; nos outros, seguem a mesma escada. */
import type { Hv, Mv } from './dados-meuvo';
const F = (n: number) => [n, n, n, n];
const H = (n: string, t: string, x: string, ap = '', o: Partial<Hv> = {}): Hv => ({
  n,
  t,
  x,
  pd: F(2),
  d: [4, 6, 8, 10],
  q: [1, 2, 3, 4],
  ps: [],
  ...(ap ? { ap } : {}),
  ...o,
});
const P = 'Passiva',
  R = 'Reação',
  A = 'Ação',
  L = 'Ação livre';
const V = (
  n: string,
  r: string,
  per: string,
  apt: string,
  it: string,
  h: Hv[],
  o: Partial<Mv> = {},
): Mv & { fo: 'w' } => ({
  fo: 'w',
  n,
  r,
  it: it.split(', ').join('\n'),
  per: per.split(' '),
  ...(apt ? { apt } : {}),
  h,
  ...o,
});
const DED = (n: string) =>
  H(
    n,
    P,
    'Você é mestre em *uma perícia* a mais: ela vira [{n}], mesmo acima do limite do seu nível. Suba na aba Perícias.',
    '',
    { q: [8, 10, 12, 12] },
  );
export const VIG: (Mv & { fo: 'w' })[] = [
  V(
    'Talentosa',
    'Guerreira que protege os outros. De Sorcha',
    'luta atle vig perc',
    '',
    'Lança, Escudo, Elmo aberto',
    [
      H(
        'Guardiã',
        R,
        'Você tem *+1 PV por patamar*. Some na aba PV e PD. *Uma vez por rodada*, quando alguém em *alcance curto* é atacado, gaste *2 PD* para *tomar o lugar* dessa pessoa no ataque.',
        'São *+2 PV* por patamar.',
      ),
      H(
        'Instinto de Sobrevivência',
        P,
        'Com *metade dos PV ou menos*, você sobe *um passo* em *todos os testes*.',
      ),
    ],
  ),
  V(
    'Professor',
    'Monge que cura e ensina. De Irmão Cavan',
    'med apt disc intu',
    'Erudição',
    'Porrete, Bolsa de remédios',
    [
      H(
        'Tratar Feridas',
        A,
        'Gaste *uma ação e {pd} PD* e teste *Medicina* (DT 7). Se passar, a pessoa recupera PV igual à sua *RA*. Só *uma vez por cena* em cada um.',
        'Cura *RA+2*.',
        { ps: ['med'] },
      ),
      H(
        'Mentoria',
        P,
        'Quando *ajuda* alguém, faça um teste da mesma perícia (DT 7). Se passar, a pessoa pode trocar *um dado* dela pela sua *RA*.',
      ),
    ],
  ),
  V(
    'Adestrador',
    'Caça ao lado de um lobo. De Rowan',
    'anim sobr acro pont',
    '',
    'Arco curto, Flechas, Comida do lobo',
    [
      H(
        'Espectro, o Lobo',
        P,
        'Um *lobo* luta do seu lado e soma +{dado} nos seus *ataques corpo a corpo*. Se o dado dele cair em *1*, ele se *machuca* e não ajuda mais até o fim da *cena*.',
        'Ele só se machuca no *segundo* 1 da cena.',
        { ps: ['luta'] },
      ),
      H(
        'Esquiva',
        L,
        '*Uma vez por rodada*, quando você é atacado, teste *Acrobacia* contra o ataque. Se vencer, *escapa* do golpe.',
        '',
        { ps: ['acro'] },
      ),
    ],
  ),
  V(
    'Herborista',
    'Remédio, tônico e veneno do bosque. De Muirenn',
    'med sobr apt',
    'Folclore',
    'Faca ritualística, Maleta de medicamentos',
    [
      H(
        'Arsenal de Herborista',
        A,
        'Você começa com três preparados. Cada um gasta *uma ação* e serve *uma vez*.\n- *Tônico de urtiga-feroz.* Sobe o *Físico* de quem bebe em um passo até o fim da cena.\n- *Bálsamo de confrei.* Recupera [4][4] *PV*.\n- *Pote de vespas.* Ataque à distância com *Sobrevivência*, dano *RA+1*. Quem continuar de pé *perde a próxima ação*.',
        '*Duas doses* de cada.',
      ),
    ],
  ),
  V(
    'Explorador',
    'Viajante que já entra em cena aceso. De Malik',
    'sobr pont perc atle',
    '',
    'Arco composto, Diário de viagem',
    [
      H(
        'Ímpeto Fervilhante',
        P,
        'No *começo de cada cena*, você enche *um espaço* da sua barra de ímpeto. Só para quem é *Executor*.',
        'Enche *dois*.',
      ),
    ],
  ),
  V(
    'Viking',
    'Bate antes, ou pelas costas. De Sira',
    'luta crime furt atle',
    '',
    'Machado de batalha',
    [
      H(
        'Antecipação Tática',
        '',
        'No *começo de um combate*, gaste *{pd} PD* para ganhar *uma rodada* em que só você age, *antes de todo mundo*.',
      ),
      H(
        'Sorrateiro',
        '',
        'Em testes de *Crime ou Furtividade*, gaste *{pd} PD* para somar +{dado}.',
        '',
        { pd: [2, 3, 4, 5], d: [6, 8, 10, 12], ps: ['crime', 'furt'] },
      ),
    ],
  ),
  V(
    'Aristocrata',
    'Nome, dinheiro e estratégia. De Cormac',
    'apt luta pers',
    'Guerra',
    'Espada, Roupa nobre',
    [
      H(
        'Plano Estratégico',
        A,
        'Gaste *uma ação e {pd} PD* para montar um plano e teste *Aptidão (Guerra)*, DT 7. Se passar, você e seus aliados ganham {dado}, e +{dado} a cada *3 pontos* acima da dificuldade. Usem em *qualquer teste* até o fim da cena.',
        '',
        { pd: [2, 3, 4, 5], ps: ['apt'] },
      ),
      H(
        'Herança',
        P,
        'Sua *categoria de riqueza* é *uma acima* da normal. Você começa com *itens melhores*.',
      ),
    ],
  ),
  V(
    'Ferreira',
    'Conhece o metal por dentro. De Rhiona',
    'luta ofic vig',
    '',
    'Martelo de forja, Pinças de ferreiro',
    [
      H(
        'Segredo do Aço',
        P,
        'Você sabe usar *armas e armaduras de guerra*. A armadura que veste dá *+1 ponto de armadura*.',
        'O bônus vira *+2*.',
      ),
    ],
  ),
  V(
    'Inquebrável',
    'Aguenta o que derruba os outros. De Bran',
    'vig luta disc',
    '',
    'Arma pesada, Manto de pele',
    [
      H('Casca Grossa', R, 'Quando leva *dano físico*, gaste *3 PD* para tirar *{n}* dele.', '', {
        q: [4, 5, 7, 9],
        pd: F(3),
      }),
      H('Inquebrável', P, 'Você soma +{dado} em *testes de lesão e de trauma*.', '', {
        d: [6, 8, 10, 12],
      }),
    ],
  ),
  V(
    'Resoluto da Vigília',
    'Firme no propósito, e ouve algo chamar. De Mael',
    'disc intu ocul',
    '',
    'Amuleto, Manto de viagem',
    [
      H(
        'Chamado',
        '',
        '*Uma vez por cena*, gaste *2 PD* e sinta um *chamado misterioso*. O mestre diz de onde vem.',
      ),
      H('Resoluto', P, 'Você tem *+{n} PD*. Já está somado na ficha.', '', { q: [3, 6, 9, 12] }),
    ],
    { pd: [3, 6, 9, 12] },
  ),
  V(
    'Dedicado',
    'Arqueiro das flechas de fogo. De Gwayne',
    'pont acro furt',
    '',
    'Arco longo, Flechas, Óleo',
    [
      H(
        'Flechas Flamejantes',
        '',
        'Gaste *2 PD* para pôr *fogo* nas suas flechas. O dano delas passa a ser de fogo.',
        '',
        { ps: ['pont'] },
      ),
      DED('Dedicado'),
    ],
  ),
  V(
    'Dedicada',
    'Boa de mira, e amiga das abelhas. De Eileen',
    'pont anim sobr',
    '',
    'Arco curto, Flechas, Jarro de abelhas',
    [
      H(
        'Arremessar Abelhas',
        A,
        'Jogue um *jarro de abelhas* em alguém. A pessoa leva dano das picadas e pode *perder a próxima ação* tentando se livrar delas. O dano, o mestre decide.',
      ),
      DED('Dedicada'),
    ],
  ),
  V(
    'Apotecária',
    'Fabrica remédio, e cura melhor. É a Curandeira da ficha da Zuri',
    'med sobr apt intu',
    'Medicina antiga',
    'Pilão, Ervas secas, Mel',
    [
      H(
        'Herbalista',
        A,
        'Se tiver os *ingredientes*, gaste *uma ação* para fabricar:\n- *Pomada de mel.* Recupera *PV*.\n- *Elixir calmante.* Recupera *PD*.\n- *Tônico fortificante.* Um atributo sobe *um passo* até o fim da cena.\nO quanto recupera, o mestre decide.',
      ),
      H('Apotecária', P, 'Toda cura de *PV ou PD* que você faz recupera *+{n}*.', '', {
        q: [2, 3, 4, 5],
      }),
    ],
  ),
];
